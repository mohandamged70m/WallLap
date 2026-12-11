import Link from "next/link";
import type { SessionIndex } from "../lib/contract";
import { sessionSlug } from "../lib/data";

export function SessionNav({
  index,
  currentSlug,
}: {
  index: SessionIndex;
  currentSlug: string;
}) {
  return (
    <nav className="session-nav" aria-label="Prepared sessions">
      <span className="session-nav-label">Sessions</span>
      <ul>
        {index.sessions.map((entry) => {
          const slug = sessionSlug(entry);
          const current = slug === currentSlug;

          return (
            <li key={slug}>
              <Link
                href={`/duel/${slug}`}
                aria-current={current ? "page" : undefined}
              >
                {entry.eventName} {entry.sessionName}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
