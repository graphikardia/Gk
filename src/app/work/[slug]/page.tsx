import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { defaults } from "@/data/content";
import { getContent } from "@/lib/store";
import { SITE_URL } from "@/lib/seo";
import { Ld, PageShell } from "@/components/Page";

export const dynamic = "force-dynamic";
const find = (slug: string) => getContent("gk", defaults).caseStudies.find((c) => c.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = find((await params).slug);
  if (!c) return {};
  return { title: `${c.title}: case study`, description: c.summary, alternates: { canonical: `/work/${c.slug}` } };
}

export default async function CasePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = find((await params).slug);
  if (!c) notFound();
  const others = getContent("gk", defaults).caseStudies.filter((x) => x.slug !== c.slug);
  return (
    <PageShell crumb={`Case study · ${c.title}`}>
      <Ld data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "Article", headline: `${c.title}: case study`, description: c.summary, author: { "@id": `${SITE_URL}/#person` }, mainEntityOfPage: `${SITE_URL}/work/${c.slug}`, about: { "@type": "Organization", name: c.title } },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "GK", item: SITE_URL }, { "@type": "ListItem", position: 2, name: c.title, item: `${SITE_URL}/work/${c.slug}` }] },
      ] }} />
      <p className="slate mono"><b>CASE</b> {c.org}</p>
      <h1 className="sp-title">{c.title}</h1>
      <p className="sp-lede">{c.summary}</p>
      {c.results.length > 0 && (
        <dl className="ll-stats sp-stats">{c.results.map((r) => <div key={r.label}><dt className="mono">{r.label}</dt><dd>{r.value}</dd></div>)}</dl>
      )}
      <section className="sp-grid">
        <div><h2 className="mono">The brief</h2><p>{c.challenge}</p></div>
        <div><h2 className="mono">The cut</h2><ol>{c.approach.map((a) => <li key={a}>{a}</li>)}</ol></div>
      </section>
      {others.length > 0 && (
        <p className="sp-more mono">Next: {others.map((o) => <a key={o.slug} href={`/work/${o.slug}`}>{o.title} →</a>)}</p>
      )}
    </PageShell>
  );
}
