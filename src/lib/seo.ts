import type { GkContent } from "@/data/content";

export const SITE_URL = process.env.SITE_URL || "https://gokula.graphikardia.com";

/** Person ↔ Organization ↔ WebSite ↔ ProfilePage ↔ FAQ, one connected entity graph for search and AI engines. */
export function personGraph(c: GkContent, reels: { title: string; poster: string; src: string }[]) {
  const person = `${SITE_URL}/#person`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": person,
        name: "Geetha Gokula P",
        alternateName: ["GK", "Gokula", "mr.gk_gokula"],
        jobTitle: "Creative Lead & Digital Storyteller",
        description: c.seo.description,
        image: `${SITE_URL}/portrait.jpg`,
        url: SITE_URL,
        email: c.gk.email,
        worksFor: { "@type": "Organization", "@id": "https://graphikardia.com/#org", name: "Graphikardia", url: c.gk.studio },
        address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressRegion: "Karnataka", addressCountry: "IN" },
        knowsLanguage: c.gk.languages,
        knowsAbout: ["Video production", "Reels editing", "Social media marketing", "Meta Ads", "Google Ads", "Brand identity", "Creative direction", "Healthcare marketing"],
        sameAs: [c.gk.linkedin, c.gk.instagram, c.gk.studio],
      },
      { "@type": "ProfilePage", "@id": `${SITE_URL}/#profile`, url: SITE_URL, name: c.seo.title, mainEntity: { "@id": person }, inLanguage: "en-IN" },
      { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: "GK — The Director's Cut", publisher: { "@id": person } },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      ...reels.slice(0, 12).map((r) => ({
        "@type": "VideoObject",
        name: r.title,
        description: `${r.title}: a short-form video directed and edited by Geetha Gokula P (GK).`,
        thumbnailUrl: r.poster.startsWith("http") ? r.poster : `${SITE_URL}${r.poster}`,
        contentUrl: r.src.startsWith("http") ? r.src : `${SITE_URL}${r.src}`,
        uploadDate: "2025-01-01",
        creator: { "@id": person },
      })),
    ],
  };
}
