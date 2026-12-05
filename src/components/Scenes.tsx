"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSite, type ReelItem } from "./SiteData";
import ContactForm from "./ContactForm";
import { live, timecode, Words } from "./Shell";

gsap.registerPlugin(ScrollTrigger);
const FilmScene = dynamic(() => import("./FilmScene"), { ssr: false });

const onReveal = (fn: () => void) => {
  if (live.ready) fn();
  else window.addEventListener("gk:reveal", fn, { once: true });
};

/* ───────────────────────── 01 · Cold open ───────────────────────── */
export function ColdOpen() {
  const { content, reels } = useSite();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".co .wi", { yPercent: 110 });
      gsap.set(".co-fade", { opacity: 0 });
      onReveal(() => {
        gsap.to(".co .wi", { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.05 });
        gsap.to(".co-fade", { opacity: 1, duration: 1, stagger: 0.1, delay: 0.6 });
      });
      gsap.to(".co-name", {
        yPercent: -35, ease: "none",
        scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom top", scrub: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={ref} className="co" id="open">
      <div className="co-canvas"><FilmScene posters={reels.slice(0, 12).map((r) => r.poster).filter(Boolean)} /></div>
      <div className="co-top mono co-fade">
        <span>A film by</span>
        <span>Bengaluru · {new Date().getFullYear()}</span>
        <span>Runtime 04:00</span>
      </div>
      <h1 className="co-name">
        <span className="row"><Words text="Geetha" /></span>
        <span className="row"><Words text="Gokula P." /></span>
      </h1>
      <div className="co-bottom">
        <p className="co-role co-fade">
          <em>{content.hero.tagline}</em> {content.hero.intro}
        </p>
        <a href="#logline" className="co-cue mono co-fade" data-cursor="ROLL">
          ▶ Press play — scroll
        </a>
      </div>
    </section>
  );
}

/* ───────────────────────── 02 · Logline ───────────────────────── */
export function Logline() {
  const { content } = useSite();
  const ref = useRef<HTMLElement>(null);
  const [tc, setTc] = useState("00:00:00:00");
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".ll-text .wi", { opacity: 0.1 }, {
        opacity: 1, stagger: 0.04, ease: "none",
        scrollTrigger: { trigger: ".ll-text", start: "top 75%", end: "bottom 50%", scrub: 0.4 },
      });
      gsap.fromTo(".ll-frame", { clipPath: "inset(12% 30% 12% 30%)" }, {
        clipPath: "inset(0% 0% 0% 0%)", ease: "none",
        scrollTrigger: { trigger: ".ll-frame", start: "top 90%", end: "top 30%", scrub: true },
      });
      gsap.fromTo(".ll-frame .ll-media", { scale: 1.3 }, {
        scale: 1, ease: "none",
        scrollTrigger: { trigger: ".ll-frame", start: "top bottom", end: "bottom top", scrub: true },
      });
    }, ref);
    const id = setInterval(() => setTc(timecode((performance.now() / 1000 / 240) % 1)), 1000 / 24);
    return () => { ctx.revert(); clearInterval(id); };
  }, []);
  const text = content.logline;
  return (
    <section ref={ref} className="ll" id="logline">
      <div className="ll-grid">
        <div>
          <p className="slate mono"><b>SC 02</b> Logline <span>INT. EDIT SUITE — NIGHT</span></p>
          <p className="ll-text">
            {text.split(" ").map((w, i) => (
              <span key={i}><span className={`w ${/^(stories|watching\.|cut)/.test(w) ? "hl" : ""}`}><span className="wi">{w}</span></span>{" "}</span>
            ))}
          </p>
        </div>
        <figure className="ll-frame" data-cursor="REC">
          {content.hero.aboutVideo ? (
            <video className="ll-media" src={content.hero.aboutVideo} poster={content.hero.portrait || undefined} controls playsInline preload="metadata" aria-label="GK introduces their work" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ll-media" src={content.hero.portrait || "/portrait.jpg"} alt="Geetha Gokula P" />
          )}
          <figcaption className="mono">
            <span className="rec"><i /> REC</span>
            <span>{tc}</span>
            <span>ISO 800 · 24 FPS · 180°</span>
          </figcaption>
          <span className="bracket tl" /><span className="bracket tr" /><span className="bracket bl" /><span className="bracket br" />
        </figure>
      </div>
      <dl className="ll-stats">
        {content.stats.map((st) => <div key={st.label}><dt className="mono">{st.label}</dt><dd>{st.value}</dd></div>)}
      </dl>
    </section>
  );
}

/* ───────────────────────── 03 · The edit (career timeline) ───────────────────────── */
export function TheEdit() {
  const { clips } = useSite().content;
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const el = track.current!;
      const items = gsap.utils.toArray<HTMLElement>(".clip");
      const first = items[0], last = items[items.length - 1];
      const x0 = () => innerWidth / 2 - (first.offsetLeft + first.offsetWidth / 2);
      const x1 = () => innerWidth / 2 - (last.offsetLeft + last.offsetWidth / 2);
      gsap.fromTo(el, { x: x0 }, {
        x: x1,
        ease: "none",
        scrollTrigger: {
          trigger: ref.current, start: "top top", end: () => `+=${x0() - x1()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true,
          onUpdate: () => {
            const mid = innerWidth / 2;
            let best = 0, bd = Infinity;
            items.forEach((it, i) => {
              const r = it.getBoundingClientRect();
              const d = Math.abs(r.left + r.width / 2 - mid);
              if (d < bd) { bd = d; best = i; }
            });
            setActive(best);
          },
        },
      });
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={ref} className="edit" id="edit">
      <header className="edit-head">
        <p className="slate mono"><b>SC 03</b> The edit <span>{clips.length} clips · 2018 → now</span></p>
        <h2 className="h2">Every role was a <em>cut</em> that made the next one sharper.</h2>
      </header>
      <div className="edit-ruler" aria-hidden>
        {Array.from({ length: 80 }).map((_, i) => <i key={i} className={i % 5 === 0 ? "big" : ""} />)}
      </div>
      <div className="edit-playhead" aria-hidden><span className="mono">PLAYHEAD</span></div>
      <div ref={track} className="edit-track">
        {clips.map((c, i) => (
          <article key={c.org + c.inTC} className={`clip ${i === active ? "on" : ""}`}>
            <div className="clip-bar mono">
              <span>V1 · CLIP {String(i + 1).padStart(2, "0")}</span>
              <span>{c.outTC ? `${c.inTC} → ${c.outTC}` : c.inTC}</span>
            </div>
            <div className="clip-wave" aria-hidden>
              {Array.from({ length: 48 }).map((_, k) => (
                <i key={k} style={{ height: `${18 + Math.abs(Math.sin(k * 0.7 + i) * 62) + (k % 7) * 3}%` }} />
              ))}
            </div>
            <p className="clip-org mono">{c.org} · {c.where}</p>
            <h3>{c.role}</h3>
            <p className="clip-cut">{c.cut}</p>
            <ul className="clip-markers">
              {c.markers.map((m) => <li key={m} className="mono">◆ {m}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── 04 · Showreel ───────────────────────── */
function ReelFrame({ src, poster, title, tag }: Pick<ReelItem, "src" | "poster" | "title" | "tag">) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.current?.play().catch(() => {}) : v.current?.pause()), { rootMargin: "80px" });
    io.observe(v.current!);
    return () => io.disconnect();
  }, []);
  return (
    <figure className="sr-frame" data-cursor="PLAYING">
      <video ref={v} src={src} poster={poster || undefined} muted loop playsInline preload="none" aria-label={title} />
      <figcaption><span className="mono">{tag}</span><strong>{title}</strong></figcaption>
    </figure>
  );
}

export function Showreel() {
  const { reels } = useSite();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".sr-strip.a", { xPercent: 0 }, { xPercent: -38, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.fromTo(".sr-strip.b", { xPercent: -38 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
      const skew = gsap.quickTo(".sr-strip", "skewX", { duration: 0.5, ease: "power3" });
      const tick = () => { skew(Math.max(-8, Math.min(8, -live.velocity * 0.25))); };
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    });
    return () => mm.revert();
  }, []);
  const half = Math.ceil(reels.length / 2);
  const a = reels.slice(0, half), b = reels.slice(half).length ? reels.slice(half) : a;
  return (
    <section ref={ref} className="sr" id="reel">
      <header className="sr-head">
        <p className="slate mono"><b>SC 04</b> Showreel <span>Doctors · hospitals · brands</span></p>
        <h2 className="h2">Three seconds to <em>earn</em> the next thirty.</h2>
        <p className="sr-lede">Scripted, shot-directed and cut for healthcare and lifestyle brands. Explainers that earn trust; hooks that earn the next swipe.</p>
      </header>
      <div className="sr-strip a">{[...a, ...a].map((r, i) => <ReelFrame key={`${r.id}-${i}`} {...r} />)}</div>
      <div className="sr-strip b">{[...b, ...b].map((r, i) => <ReelFrame key={`${r.id}-${i}`} {...r} />)}</div>
    </section>
  );
}

/* ───────────────────────── 05 · Craft ───────────────────────── */
export function Craft() {
  const { craft } = useSite().content;
  const ref = useRef<HTMLElement>(null);
  const prev = useRef<HTMLDivElement>(null);
  const [fx, setFx] = useState<string | null>(null);
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches) return;
    const x = gsap.quickTo(prev.current, "x", { duration: 0.6, ease: "power3" });
    const y = gsap.quickTo(prev.current, "y", { duration: 0.6, ease: "power3" });
    const r = gsap.quickTo(prev.current, "rotate", { duration: 0.8, ease: "power3" });
    let lx = 0;
    const move = (e: PointerEvent) => { x(e.clientX); y(e.clientY); r((e.clientX - lx) * 0.4); lx = e.clientX; };
    const el = ref.current!;
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".cr-row").forEach((row) => {
        gsap.fromTo(row, { clipPath: "inset(0 100% 0 0)" }, {
          clipPath: "inset(0 0% 0 0)", duration: 1.2, ease: "expo.out",
          scrollTrigger: { trigger: row, start: "top 88%" },
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={ref} className="cr" id="craft" onPointerLeave={() => setFx(null)}>
      <p className="slate mono"><b>SC 05</b> Craft <span>What I&apos;m hired for</span></p>
      <ol className="cr-list">
        {craft.map((c) => (
          <li key={c.n} className="cr-row" onPointerEnter={() => setFx(c.fx)} data-cursor="PREVIEW">
            <span className="mono cr-n">{c.n}</span>
            <h3>{c.t}</h3>
            <p>{c.d}</p>
          </li>
        ))}
      </ol>
      <div ref={prev} className={`cr-preview ${fx ? "show" : ""}`} data-fx={fx ?? ""} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/reels/reel-12.jpg" alt="" />
        {fx === "play" && <video src="/reels/reel-15.mp4" autoPlay muted loop playsInline />}
        {fx === "grid" && <div className="fx-grid">{Array.from({ length: 9 }).map((_, i) => <img key={i} src={`/reels/reel-${String(i + 2).padStart(2, "0")}.jpg`} alt="" />)}</div>}
        {fx === "target" && <div className="fx-target"><span className="mono">25–40 · Bengaluru · Interest: health</span></div>}
        {fx === "data" && <div className="fx-data">{[34, 52, 41, 68, 59, 83, 96].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>}
        <span className="cr-fxname mono">FX · {fx}</span>
      </div>
    </section>
  );
}

/* ───────────────────────── 06 · Credits ───────────────────────── */
export function Credits() {
  const { credits } = useSite().content;
  const ref = useRef<HTMLElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 700px) and (prefers-reduced-motion: no-preference)", () => {
      const r = roll.current!;
      gsap.fromTo(r, { y: () => innerHeight * 0.55 }, {
        y: () => -(r.offsetHeight - innerHeight * 0.35), ease: "none",
        scrollTrigger: { trigger: ref.current, start: "top top", end: () => `+=${r.offsetHeight}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
      });
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={ref} className="credits" id="credits">
      <p className="slate mono credits-slate"><b>SC 06</b> Credits</p>
      <div ref={roll} className="credits-roll">
        {credits.map(({ role, names }) => (
          <div key={role} className="cr-block">
            <p className="mono">{role}</p>
            {names.map((n) => <p key={n} className="cr-name">{n}</p>)}
          </div>
        ))}
        <p className="credits-end">No brands were bored in the making of this work.</p>
      </div>
    </section>
  );
}

/* ───────────────────────── 07 · Post-credits ───────────────────────── */
export function PostCredits() {
  const { content, resume } = useSite();
  const { gk, contact } = content;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".pc-title .wi", { yPercent: 110 }, {
        yPercent: 0, stagger: 0.06, duration: 1.3, ease: "expo.out",
        scrollTrigger: { trigger: ".pc-title", start: "top 80%" },
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={ref} className="pc" id="post">
      <p className="slate mono"><b>SC 08</b> Post-credits scene</p>
      <h2 className="pc-title"><Words text="Let's make something" /> <span className="w"><span className="wi"><em>worth</em></span></span> <span className="w"><span className="wi"><em>rewatching.</em></span></span></h2>
      <div className="pc-grid">
        <a className="pc-mail" href={`mailto:${gk.email}?subject=Let%27s%20make%20something`} data-cursor="WRITE">{gk.email}</a>
        <ul className="pc-links mono">
          <li><a href={gk.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></li>
          <li><a href={gk.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a></li>
          <li><a href={gk.studio} target="_blank" rel="noopener noreferrer">Graphikardia studio ↗</a></li>
          {content.caseStudies.map((c) => <li key={c.slug}><a href={`/work/${c.slug}`}>Case: {c.title} →</a></li>)}
          {resume && <li><a href={resume.path} download={resume.name} data-cursor="DOWNLOAD">Résumé (PDF) ↓</a></li>}
        </ul>
      </div>
      <div className="pc-form">
        <p className="mono pc-form-k">Or send the brief here</p>
        <ContactForm topics={contact.topics} cta="Send it to GK" orgLabel="Brand / organisation" />
      </div>
      <footer className="pc-foot mono">
        <span className="pc-mark"><img src="/brand/gk-mark.svg" alt="" width={22} height={22} /> © {new Date().getFullYear()} Geetha Gokula P</span>
        <span>Cut in Bengaluru · 24 fps · <a href="/privacy">Privacy</a></span>
        <a href="#open">Rewind ⟲</a>
      </footer>
    </section>
  );
}

/* ───────────────────────── 07 · Director's commentary (FAQ) ───────────────────────── */
export function Commentary() {
  const { faq, testimonials } = useSite().content;
  const quotes = testimonials.filter((t) => t.consent && t.quote.trim());
  return (
    <section className="qa" id="qa">
      {quotes.length > 0 && (
        <div className="qa-quotes">
          {quotes.map((t) => (
            <figure key={t.name + t.quote.slice(0, 20)}>
              <blockquote>“{t.quote}”</blockquote>
              <figcaption className="mono">{t.name}{t.role && ` · ${t.role}`}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <p className="slate mono"><b>SC 07</b> Director&apos;s commentary <span>Questions people ask</span></p>
      <h2 className="h2">The <em>commentary</em> track.</h2>
      <div className="qa-list">
        {faq.map((f, i) => (
          <details key={f.q} className="qa-item" open={i === 0}>
            <summary><span className="mono">Q{String(i + 1).padStart(2, "0")}</span><h3>{f.q}</h3><i aria-hidden /></summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
