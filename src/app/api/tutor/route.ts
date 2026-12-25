import { getTutorProvider } from "@/lib/tutor/provider";
import { allowRequest } from "@/lib/tutor/rateLimit";
import { readLimited } from "@/lib/http";
import type { TutorEvent } from "@/lib/tutor/types";
import { parseTutorRequest } from "@/lib/tutor/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY = 100_000;
const fail = (message: string, status: number) => Response.json({ error: message }, { status });

export function GET() {
  return Response.json({ mode: getTutorProvider().mode }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  // Other websites must not be able to spend this server's API quota through visitors' browsers.
  if (request.headers.get("sec-fetch-site") === "cross-site") return fail("Not allowed.", 403);
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return fail("Send JSON.", 415);
  const raw = await readLimited(request.body, MAX_BODY);
  if (raw === null) return fail("That conversation is too long. Start a new one.", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Invalid request.", 400);
  }
  const parsed = parseTutorRequest(body);
  if (typeof parsed === "string") return fail(parsed, 400);

  const provider = getTutorProvider();
  if (provider.mode === "live") {
    // Best effort only: the global cap is what bounds cost.
    const client =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      "unknown";
    const limits = {
      perClient: Number(process.env.TUTOR_LIMIT_PER_CLIENT) || 60,
      global: Number(process.env.TUTOR_LIMIT_GLOBAL) || 300,
    };
    if (!allowRequest(client, limits)) return fail("The tutor has reached its hourly limit. Try again later.", 429);
  }

  const encoder = new TextEncoder();
  const abort = new AbortController();
  request.signal.addEventListener("abort", () => abort.abort());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: TutorEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        for await (const text of provider.stream(parsed, abort.signal)) send({ type: "text", text });
        send({ type: "done" });
      } catch (error) {
        if (abort.signal.aborted) return;
        // Log details on the server only; never send provider errors to the browser.
        console.error("Tutor provider failed:", error instanceof Error ? error.message : error);
        send({ type: "error", message: "The tutor couldn't reply just now. Please try again." });
      } finally {
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Tutor-Mode": provider.mode,
    },
  });
}
