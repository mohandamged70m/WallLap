import type { Metadata } from "next";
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

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const index = await loadSessionIndex();
    const entry = findSession(index, slug);

    if (entry === null) {
      return {};
    }

    const result = await loadRaceResult(entry);
    const winner = result.results[0];
    const second = result.results[1];

    return {
      title: `${result.eventName} ${result.year} race result`,
      description:
        `${winner.driverName} (${winner.code}) won at ${result.circuitName}` +
        (second?.gapSeconds !== null && second?.gapSeconds !== undefined
          ? `, ${second.gapSeconds.toFixed(3)} s ahead of ${second.driverName} (${second.code})`
          : "") +
        `. Full ${result.results.length}-driver classification and the Arabic race recap.`,
      openGraph: {
        title: `${result.eventName} ${result.year} race result`,
        description: `Winner: ${winner.driverName} (${winner.code}). Full classification and Arabic recap.`,
        siteName: "F1 Lap Duel",
        type: "article",
      },
    };
  } catch {
    return {};
  }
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
