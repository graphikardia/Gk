"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { scenes } from "@/data/content";
import { ThemeToggle } from "./ThemeToggle";

gsap.registerPlugin(ScrollTrigger);

export const live = { progress: 0, velocity: 0, mx: 0, my: 0, ready: false };
export const FPS = 24;
export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

/** Page progress → film timecode. The whole page is a 4-minute cut. */
export function timecode(p: number, total = 240) {
  const s = Math.max(0, p) * total;
  const hh = 0;
  const mm = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  const ff = Math.floor((s % 1) * FPS);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${z(hh)}:${z(mm)}:${z(ss)}:${z(ff)}`;
}

export function SmoothScroll() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      live.mx = (e.clientX / innerWidth) * 2 - 1;
      live.my = -((e.clientY / innerHeight) * 2 - 1);
    };
    addEventListener("pointermove", onMove, { passive: true });
    if (reduced()) return () => removeEventListener("pointermove", onMove);
    const lenis = new Lenis({ lerp: 0.09 });
    window.__lenis = lenis;
    lenis.on("scroll", (l: Lenis) => {
      live.progress = l.progress;
      live.velocity = l.velocity;
      ScrollTrigger.update();
    });
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a || a.getAttribute("href")!.length < 2) return;
      e.preventDefault();
      lenis.scrollTo(a.getAttribute("href")!, { duration: 1.8 });
    };
    document.addEventListener("click", onClick);
    return () => {
      gsap.ticker.remove(tick);
      document.removeEventListener("click", onClick);
      removeEventListener("pointermove", onMove);
      lenis.destroy();
    };
  }, []);
  return null;
}

/** A viewfinder cursor: four focus brackets that lock onto interactive things. */
export function Cursor() {
  const el = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches) return;
    document.documentElement.classList.add("has-cursor");
    const x = gsap.quickTo(el.current, "x", { duration: 0.35, ease: "power3" });
    const y = gsap.quickTo(el.current, "y", { duration: 0.35, ease: "power3" });
    const move = (e: PointerEvent) => { x(e.clientX); y(e.clientY); };
    const over = (e: PointerEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor], a, button");
      el.current?.classList.toggle("lock", !!t);
      setLabel(t?.dataset.cursor ?? "");
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerover", over, { passive: true });
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerover", over);
    };
  }, []);
  return (
    <div ref={el} className="vf" aria-hidden>
      <i /><i /><i /><i />
      <b />
      {label && <span>{label}</span>}
    </div>
  );
}

/** Film-leader countdown: 3, 2, 1 with a sweeping hand, then a hard cut to picture. */
export function Leader() {
  const root = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(3);
  useEffect(() => {
    document.documentElement.classList.add("is-loading");
    // Returning visitors and deep links skip the countdown: content first.
    const seen = sessionStorage.getItem("gk_seen") === "1" || location.hash.length > 1;
    sessionStorage.setItem("gk_seen", "1");
    const r = reduced() || seen;
    const sweep = root.current!.querySelector(".ld-sweep") as HTMLElement;
    const tl = gsap.timeline({
      onComplete: () => {
        live.ready = true;
        document.documentElement.classList.remove("is-loading");
        window.dispatchEvent(new Event("gk:reveal"));
        root.current?.remove();
      },
    });
    const each = r ? 0.05 : 0.62;
    [3, 2, 1].forEach((v, i) => {
      tl.call(() => setN(v), [], i * each);
      tl.fromTo(sweep, { rotate: 0 }, { rotate: 360, duration: each, ease: "none" }, i * each);
    });
    tl.to(".ld-flash", { opacity: 1, duration: 0.05 }, 3 * each)
      .to(".ld-flash", { opacity: 0, duration: 0.25 }, ">")
      .to(root.current, { clipPath: "inset(50% 0% 50% 0%)", duration: r ? 0.1 : 0.7, ease: "expo.inOut" }, "<");
    return () => { tl.kill(); };
  }, []);
  return (
    <div ref={root} className="leader" aria-hidden>
      <div className="ld-cross" />
      <div className="ld-ring" />
      <div className="ld-sweep" />
      <span className="ld-n">{n}</span>
      <span className="ld-tc mono">GK · DIRECTOR&apos;S CUT · REEL 01</span>
      <div className="ld-flash" />
    </div>
  );
}

/** The editing-suite timeline docked at the bottom of the screen. */
export function Timeline() {
  const head = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const [spans, setSpans] = useState<{ id: string; label: string; color: string; w: number }[]>([]);
  const [active, setActive] = useState("open");
  useEffect(() => {
    const measure = () => {
      const total = document.documentElement.scrollHeight;
      setSpans(
        scenes.map((s) => {
          const el = document.getElementById(s.id);
          const box = el?.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
          return { ...s, w: box ? (box.offsetHeight / total) * 100 : 0 };
        })
      );
    };
    measure();
    const late = setTimeout(measure, 1500);
    ScrollTrigger.addEventListener("refresh", measure);
    const tick = () => {
      const p = live.progress || scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (head.current) head.current.style.left = `${p * 100}%`;
      if (tc.current) tc.current.textContent = timecode(p);
    };
    gsap.ticker.add(tick);
    const triggers = scenes.map((s) =>
      ScrollTrigger.create({ trigger: `#${s.id}`, start: "top 50%", end: "bottom 50%", onToggle: (st) => st.isActive && setActive(s.id) })
    );
    return () => {
      clearTimeout(late);
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener("refresh", measure);
      triggers.forEach((t) => t.kill());
    };
  }, []);
  return (
    <div className="tl" role="navigation" aria-label="Scenes">
      <a href="#open" className="tl-mark" aria-label="GK — back to the start"><img src="/brand/gk-mark-light.svg" alt="" width={24} height={24} /></a>
      <span className="tl-rec mono"><i /> REC</span>
      <span ref={tc} className="tl-tc mono">00:00:00:00</span>
      <div className="tl-track">
        {spans.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`tl-clip ${active === s.id ? "on" : ""}`}
            style={{ width: `${s.w}%`, ["--c" as string]: s.color }}
            data-cursor={s.label.toUpperCase()}
          >
            <span>{s.label}</span>
          </a>
        ))}
        <div ref={head} className="tl-head" />
      </div>
      <span className="tl-scene mono">{scenes.find((s) => s.id === active)?.label}</span>
      <ThemeToggle />
    </div>
  );
}

export function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <span className="w"><span className="wi">{w}</span></span>{" "}
        </span>
      ))}
    </>
  );
}
