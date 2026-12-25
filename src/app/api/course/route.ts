import Anthropic from "@anthropic-ai/sdk";
import { buildPrompt, demoOutline, demoUnit, parseOutline, parseRequest, parseUnit, unitKeys } from "@/lib/course";
import { isSameOrigin, readLimited } from "@/lib/http";
import { allowRequest, configuredRequestLimits } from "@/lib/tutor/rateLimit";
import { isAiEnabled } from "@/lib/tutor/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Not allowed.", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return fail("Send JSON.", 415);
  const raw = await readLimited(request.body, 20_000);
  if (raw === null) return fail("That request is too long.", 413);
  let body: { request?: unknown; outline?: unknown; key?: unknown };
  try { body = JSON.parse(raw) ?? {}; } catch { return fail("Invalid request.", 400); }

  const brief = parseRequest(body.request);
  if (!brief) return fail("Enter a topic and a language.", 400);
  const outline = body.outline ? parseOutline(body.outline) : undefined;
  const key = typeof body.key === "string" ? body.key : undefined;
  if (body.outline && (!outline || !key || !unitKeys(outline).includes(key))) return fail("Unknown lesson.", 400);

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!isAiEnabled() || !apiKey || process.env.TUTOR_PROVIDER === "demo")
    return Response.json({ demo: true, data: outline ? demoUnit : demoOutline }, { headers: { "Cache-Control": "no-store" } });

  const client = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (!allowRequest(client, configuredRequestLimits()))
    return fail("Hourly limit reached. Try again later.", 429);

  try {
    const message = await new Anthropic({ apiKey, timeout: 120_000, maxRetries: 1 }).messages.create(
      { model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-6", max_tokens: 8000,
        messages: [{ role: "user", content: buildPrompt(brief, outline ?? undefined, key) }] },
      { signal: request.signal },
    );
    const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const json: unknown = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const data = outline ? parseUnit(json) : parseOutline(json);
    return data ? Response.json({ demo: false, data }, { headers: { "Cache-Control": "no-store" } }) : fail("The course came back incomplete. Try again.", 502);
  } catch (error) {
    console.error("Course generation failed:", error instanceof Error ? error.message : error);
    return fail("Generation failed. Your saved lessons are safe. Try again.", 502);
  }
}
