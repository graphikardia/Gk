"use client";

import { useRef, useState } from "react";

/** Contact form shared by both sites. Messages go to /api/contact and appear in the admin inbox. */
export default function ContactForm({ topics, cta = "Send message", orgLabel = "Organisation" }: { topics: string[]; cta?: string; orgLabel?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const started = useRef(Date.now());

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(f), t: started.current, page: location.pathname }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(j.error || "Something went wrong.");
      setState("sent");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (state === "sent") {
    return (
      <div className="cf cf-done" role="status">
        <p className="cf-done-title">Message received.</p>
        <p>Thank you. You&apos;ll hear back from hello@graphikardia.com within one working day.</p>
      </div>
    );
  }

  return (
    <form className="cf" onSubmit={onSubmit} noValidate={false}>
      <div className="cf-row">
        <label>
          <span className="mono">Your name</span>
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" />
        </label>
        <label>
          <span className="mono">Email</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" />
        </label>
      </div>
      <div className="cf-row">
        <label>
          <span className="mono">{orgLabel} (optional)</span>
          <input name="org" maxLength={160} autoComplete="organization" />
        </label>
        <label>
          <span className="mono">What is it about?</span>
          <select name="topic" defaultValue={topics[0]}>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span className="mono">Message</span>
        <textarea name="message" required minLength={10} maxLength={5000} rows={5} />
      </label>
      {/* honeypot: hidden from people, irresistible to bots */}
      <label className="cf-hp" aria-hidden>
        Website <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="cf-foot">
        <p className="cf-note">
          Your details are used only to reply to you. Never shared, never used for ads. <a href="/privacy">Privacy</a>
        </p>
        <button type="submit" disabled={state === "sending"} data-cursor="SEND">
          {state === "sending" ? "Sending…" : cta} →
        </button>
      </div>
      {state === "error" && (
        <p className="cf-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
