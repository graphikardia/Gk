import { Cursor, Leader, SmoothScroll, Timeline } from "@/components/Shell";
import { ColdOpen, Commentary, Craft, Credits, Logline, PostCredits, Showreel, TheEdit } from "@/components/Scenes";
import { SiteData } from "@/components/SiteData";
import { loadSite } from "@/lib/site";
import { personGraph } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function Home() {
  const data = loadSite();
  return (
    <SiteData value={data}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personGraph(data.content, data.reels)).replace(/</g, "\\u003c") }} />
      <Leader />
      <SmoothScroll />
      <Cursor />
      <div className="grain" aria-hidden />
      <div className="letterbox" aria-hidden />
      <main>
        <ColdOpen />
        <Logline />
        <TheEdit />
        <Showreel />
        <Craft />
        <Credits />
        <Commentary />
        <PostCredits />
      </main>
      <Timeline />
    </SiteData>
  );
}
