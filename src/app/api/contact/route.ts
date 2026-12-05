import { NextResponse } from "next/server";
import { addMessage, allow, hashIp, READONLY, type Site } from "@/lib/store";
import { clientIp, sameOrigin } from "@/lib/http";
import { notify } from "@/lib/notify";
import { inboxAdd } from "@/lib/github";

export const runtime = "nodejs";
const SITE: Site = (process.env.SITE_ID as Site) || "graphikardia";
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max) : "");

export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ ok: false, error: "Bad origin" }, { status: 403 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  // Bots fill the hidden field or submit faster than a human can type.
  const elapsed = Date.now() - Number(body.t || 0);
  if (clean(body.website, 200) || !(elapsed > 2500 && elapsed < 1000 * 60 * 60 * 6)) return NextResponse.json({ ok: true });

  const ipHash = hashIp(await clientIp());
  if (!allow(`contact:${ipHash}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Too many messages. Please try again later or email hello@graphikardia.com." }, { status: 429 });
  }
  const m = {
    site: SITE,
    name: clean(body.name, 120),
    email: clean(body.email, 200),
    org: clean(body.org, 160),
    topic: clean(body.topic, 80),
    message: clean(body.message, 5000),
    page: clean(body.page, 200),
    ip_hash: ipHash,
  };
  if (m.name.length < 2 || !EMAIL.test(m.email) || m.message.length < 10) {
    return NextResponse.json({ ok: false, error: "Please add your name, a valid email and a short message." }, { status: 422 });
  }
  if (READONLY && process.env.GITHUB_TOKEN) {
    // On Vercel with GitHub connected: save to the private inbox repo, then email if set up.
    try {
      const { ip_hash: _ip, ...rest } = m;
      void _ip;
      await inboxAdd(rest);
      void notify(`New enquiry (${SITE === "gk" ? "GK site" : "graphikardia.com"}) from ${m.name}`, `${m.name} <${m.email}>\n${m.org}\nTopic: ${m.topic}\n\n${m.message}`);
      return NextResponse.json({ ok: true });
    } catch (e) {
      console.error("inbox save failed", e);
    }
  }
  if (READONLY) {
    // No permanent storage on this host: deliver by email, or ask the visitor to email directly.
    const sent = await notify(`New enquiry (${SITE === "gk" ? "GK site" : "graphikardia.com"}) from ${m.name}`, `${m.name} <${m.email}>\n${m.org}\nTopic: ${m.topic}\n\n${m.message}`);
    if (sent) return NextResponse.json({ ok: true });
    return NextResponse.json({ ok: false, error: "The form is taking a short break. Please email hello@graphikardia.com and we'll reply within a working day." }, { status: 503 });
  }
  addMessage(m);
  void notify(`New enquiry (${SITE === "gk" ? "gokula.graphikardia.com" : "graphikardia.com"}) from ${m.name}`, `${m.name} <${m.email}>\n${m.org}\nTopic: ${m.topic}\n\n${m.message}`);
  return NextResponse.json({ ok: true });
}
