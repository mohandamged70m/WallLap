import Link from "next/link";
import type { ReactNode } from "react";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="masthead">
        <Link className="masthead-label" href="/">
          Lap comparison
        </Link>
        <p className="project-status">Unofficial project</p>
      </header>

      <main id="main">{children}</main>

      <footer className="site-footer">
        <p>This is an unofficial project, not affiliated with Formula 1.</p>
      </footer>
    </div>
  );
}
