import { getDb, READONLY } from "@/lib/store";

export const dynamic = "force-dynamic";

/** For uptime monitors: 200 when the app and database answer. */
export function GET() {
  try {
    getDb().prepare("SELECT 1").get();
    return Response.json({ ok: true, mode: READONLY ? "read-only" : "full", at: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
