import type { Metadata } from "next";
import { defaults } from "@/data/content";
import { getContent } from "@/lib/store";
import { PageShell } from "@/components/Page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Privacy", description: "What the GK site collects through its contact form, and your rights.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  const d = getContent("gk", defaults).privacy;
  return (
    <PageShell crumb="Privacy">
      <p className="slate mono"><b>LEGAL</b> Last updated {d.updated}</p>
      <h1 className="sp-title">{d.title}</h1>
      <div className="sp-legal">
        {d.sections.map((s) => <section key={s.h}><h2>{s.h}</h2><p>{s.p}</p></section>)}
      </div>
    </PageShell>
  );
}
