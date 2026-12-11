import Link from "next/link";
import { notFound } from "next/navigation";
import { Comparison } from "../../../components/comparison";
import { DataErrorState } from "../../../components/data-error-state";
import { PageShell } from "../../../components/page-shell";
import { SessionNav } from "../../../components/session-nav";
import type { Duel, SessionIndex } from "../../../lib/contract";
import {
  DataError,
  findSession,
  loadDuel,
  loadSessionIndex,
  sessionSlug,
} from "../../../lib/data";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  try {
    const index = await loadSessionIndex();

    return index.sessions.map((entry) => ({ slug: sessionSlug(entry) }));
  } catch {
    return [];
  }
}

function describeDataError(error: unknown, fallback: string): string {
  return error instanceof DataError ? error.message : fallback;
}

export default async function DuelPage({ params }: PageProps) {
  const { slug } = await params;

  let index: SessionIndex;

  try {
    index = await loadSessionIndex();
  } catch (error) {
    return (
      <PageShell>
        <DataErrorState
          headingLevel="h1"
          message={describeDataError(
            error,
            "An unexpected error stopped the prepared data from loading.",
          )}
        />
      </PageShell>
    );
  }

  const entry = findSession(index, slug);

  if (entry === null) {
    notFound();
  }

  let duel: Duel | null = null;
  let loadError: string | null = null;

  try {
    duel = await loadDuel(entry);
  } catch (error) {
    loadError = describeDataError(
      error,
      "An unexpected error stopped the prepared duel from loading.",
    );
  }

  return (
    <PageShell>
      <SessionNav index={index} currentSlug={slug} />
      {duel !== null ? (
        <>
          <Comparison
            duel={duel}
            drivers={entry.drivers}
            sessionLabel={`${entry.year} ${entry.eventName} · ${entry.sessionName}`}
          />
          <p className="race-link">
            <Link href={`/race/${slug}`}>
              See the {entry.eventName} race result and Arabic recap
              <span aria-hidden="true"> →</span>
            </Link>
          </p>
        </>
      ) : (
        <DataErrorState
          headingLevel="h1"
          message={loadError ?? "The prepared duel could not be loaded."}
        />
      )}
    </PageShell>
  );
}
