import Link from "next/link";
import type { SessionIndex } from "../lib/contract";
import { sessionSlug } from "../lib/data";

export function SessionList({ index }: { index: SessionIndex }) {
  if (index.sessions.length === 0) {
    return (
      <section className="state-panel" aria-labelledby="empty-title">
        <p className="section-kicker">Prepared data</p>
        <h2 id="empty-title">No sessions yet</h2>
        <p>
          Run <code>npm run process</code> in the pipeline to prepare a
          comparison, then reload this page.
        </p>
      </section>
    );
  }

  return (
    <ul className="session-list">
      {index.sessions.map((entry) => {
        const slug = sessionSlug(entry);

        return (
          <li className="session-card" key={slug}>
            <p className="session-meta">
              {entry.year} · {entry.sessionName}
            </p>
            <h3>{entry.eventName}</h3>
            <p className="session-drivers">{entry.drivers.join(" vs ")}</p>
            <Link className="session-link" href={`/duel/${slug}`}>
              Open comparison
              <span aria-hidden="true"> →</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
