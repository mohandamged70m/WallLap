import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comparison } from "../../../components/comparison";
import { DataErrorState } from "../../../components/data-error-state";
import { PageShell } from "../../../components/page-shell";
import { SessionNav } from "../../../components/session-nav";
import type { Duel, SessionIndex } from "../../../lib/contract";
import { formatLapTime } from "../../../lib/chart";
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

    const duel = await loadDuel(entry);
    const { A, B } = duel.drivers;
    const faster = A.lapTime <= B.lapTime ? A : B;
    const gap = Math.abs(A.lapTime - B.lapTime).toFixed(3);

    return {
      title: `${A.code} vs ${B.code} — ${entry.year} ${entry.eventName} ${entry.sessionName}`,
      description:
        `Fastest valid lap comparison: ${A.code} ${formatLapTime(A.lapTime)} ` +
        `vs ${B.code} ${formatLapTime(B.lapTime)}. ${faster.code} is ${gap} s ` +
        `faster on the official lap time.`,
    };
  } catch {
    return {};
  }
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
