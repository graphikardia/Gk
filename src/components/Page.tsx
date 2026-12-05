import { ThemeToggle } from "./ThemeToggle";

/** Frame for GK's inner pages (case studies, privacy): same cream/ink film look, no heavy motion. */
export function PageShell({ crumb, children }: { crumb: string; children: React.ReactNode }) {
  return (
    <main className="sp">
      <header className="sp-nav mono">
        <a href="/" className="sp-mark" aria-label="GK home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/gk-mark.svg" alt="" width={34} height={34} /> Geetha Gokula P
        </a>
        <span>{crumb}</span>
        <span className="sp-right"><ThemeToggle /><a href="/#post" className="sp-cta">Work with GK →</a></span>
      </header>
      {children}
      <footer className="sp-foot mono">
        <span>© {new Date().getFullYear()} Geetha Gokula P · Bengaluru</span>
        <a href="/">The Director&apos;s Cut</a>
        <a href="/privacy">Privacy</a>
        <a href="https://graphikardia.com">Graphikardia ↗</a>
      </footer>
    </main>
  );
}

export const Ld = ({ data }: { data: unknown }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
);
