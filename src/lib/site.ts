import "server-only";
import { defaults, seedShowreel, type GkContent } from "@/data/content";
import { ensureContent, getContent, getFile, listVideos, seedVideos } from "./store";

export function loadSite(): { content: GkContent; reels: { id: number; src: string; poster: string; title: string; tag: string }[]; resume: { path: string; name: string } | null } {
  seedVideos("gk", seedShowreel.map((r) => ({ title: r.t, tag: r.k, src: `/reels/${r.src}.mp4`, poster: `/reels/${r.src}.jpg` })));
  ensureContent("gk", defaults);
  const content = getContent("gk", defaults);
  const reels = listVideos("gk").map(({ id, src, poster, title, tag }) => ({ id, src, poster, title, tag }));
  const f = getFile("resume");
  return { content, reels, resume: f ? { path: f.path, name: f.name } : null };
}
