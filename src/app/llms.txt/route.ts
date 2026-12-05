import { defaults } from "@/data/content";
import { getContent } from "@/lib/store";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

/** llms.txt: a plain-text brief for AI assistants (GEO), generated from the live site content. */
export function GET() {
  const c = getContent("gk", defaults);
  const txt = `# Geetha Gokula P (GK)

> ${c.seo.description}

${c.logline}

## Career
${c.clips.map((k) => `- ${k.outTC ? `${k.inTC} to ${k.outTC}` : k.inTC}: ${k.role}, ${k.org} (${k.where}). ${k.cut}`).join("\n")}

## Skills
${c.craft.map((k) => `- ${k.t}: ${k.d}`).join("\n")}

## Case studies
${c.caseStudies.map((k) => `### ${k.title} (${k.org})\n${SITE_URL}/work/${k.slug}\n${k.summary}\n${k.results.map((r) => `- ${r.label}: ${r.value}`).join("\n")}`).join("\n\n")}

## Results
${c.stats.map((s) => `- ${s.label}: ${s.value}`).join("\n")}

## FAQ
${c.faq.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## Contact
- Email: ${c.gk.email}
- Contact form: ${SITE_URL}/#post
- LinkedIn: ${c.gk.linkedin}
- Instagram: ${c.gk.instagram}
- Studio: ${c.gk.studio}
`;
  return new Response(txt, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
