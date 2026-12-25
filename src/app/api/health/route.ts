import { checkDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    checkDatabase();
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Health check failed:", error instanceof Error ? error.message : error);
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
