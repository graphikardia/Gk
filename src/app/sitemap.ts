import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { defaults } from "@/data/content";
import { getContent } from "@/lib/store";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    ...getContent("gk", defaults).caseStudies.map((c) => ({ url: `${SITE_URL}/work/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly" as const, priority: 0.2 },
    { url: `${SITE_URL}/llms.txt`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
