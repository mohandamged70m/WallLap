import { notFound } from "next/navigation";
import { DataErrorState } from "../../../components/data-error-state";
import { PageShell } from "../../../components/page-shell";
import { RaceResult } from "../../../components/race-result";
import { SessionNav } from "../../../components/session-nav";
import type { RaceResultFile, RecapFile, SessionIndex } from "../../../lib/contract";
import {
  DataError,
  findSession,
  loadRaceResult,
  loadRecap,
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

export default async function RacePage({ params }: PageProps) {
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

  let result: RaceResultFile | null = null;
  let recap: RecapFile | null = null;
  let loadError: string | null = null;

  try {
    result = await loadRaceResult(entry);
    recap = await loadRecap(entry);
  } catch (error) {
    loadError = describeDataError(
      error,
      "An unexpected error stopped the prepared race result from loading.",
    );
  }

  return (
    <PageShell>
      <SessionNav index={index} currentSlug={slug} />
      {result !== null && recap !== null ? (
        <RaceResult result={result} recap={recap} />
      ) : (
        <DataErrorState
          headingLevel="h1"
          message={loadError ?? "The prepared race result could not be loaded."}
        />
      )}
    </PageShell>
  );
}
