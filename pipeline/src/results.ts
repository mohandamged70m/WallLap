import { z } from "zod";
import { getCachedJson } from "./source.js";

/**
 * Race classification facts from the Jolpica Ergast-compatible API.
 *
 * TracingInsights publishes laps and telemetry but no classification, so the
 * pipeline reads positions/grid/status/points from Jolpica (free, no key),
 * caches the raw responses like any other source, and normalizes them into
 * the strict project-owned result contract.
 */

const numericString = z.string().regex(/^\d+(?:\.\d+)?$/);

const seasonRaceSchema = z.object({
  round: numericString,
  raceName: z.string().min(1),
  date: z.string().min(1),
  Circuit: z.object({ circuitName: z.string().min(1) }),
});

const seasonSchema = z.object({
  MRData: z.object({
    RaceTable: z.object({ Races: z.array(seasonRaceSchema).min(1) }),
  }),
});

const sourceResultSchema = z.object({
  position: numericString,
  points: numericString,
  grid: numericString,
  laps: numericString,
  status: z.string().min(1),
  Driver: z.object({
    code: z.string().min(2),
    givenName: z.string().min(1),
    familyName: z.string().min(1),
  }),
  Constructor: z.object({ name: z.string().min(1) }),
  Time: z.object({ time: z.string().min(1) }).optional(),
  FastestLap: z
    .object({
      rank: numericString,
      lap: numericString,
      Time: z.object({ time: z.string().min(1) }),
    })
    .optional(),
});

const resultsSchema = z.object({
  MRData: z.object({
    RaceTable: z.object({
      Races: z
        .array(
          z.object({
            round: numericString,
            raceName: z.string().min(1),
            date: z.string().min(1),
            Circuit: z.object({ circuitName: z.string().min(1) }),
            Results: z.array(sourceResultSchema).min(2),
          }),
        )
        .min(1),
    }),
  }),
});

export type RaceResultEntry = {
  position: number;
  code: string;
  driverName: string;
  constructorName: string;
  grid: number;
  laps: number;
  status: string;
  points: number;
  timeText: string | null;
  gapSeconds: number | null;
  fastestLap: { time: string; lap: number; rank: number } | null;
};

export type RaceResults = {
  year: number;
  round: number;
  eventName: string;
  circuitName: string;
  date: string;
  results: RaceResultEntry[];
};

/**
 * Parse an Ergast gap such as "+7.152" or "+1:00.241" into seconds. Returns
 * null for the winner's total time (no leading "+") and for anything that is
 * not a plain gap, so callers never guess at unverified values.
 */
export function parseGapSeconds(timeText: string | null): number | null {
  if (timeText === null || !timeText.startsWith("+")) {
    return null;
  }

  const parts = timeText.slice(1).split(":");

  if (parts.some((part) => !/^\d+(?:\.\d+)?$/.test(part))) {
    return null;
  }

  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

type SourceResult = z.infer<typeof sourceResultSchema>;

function normalizeEntry(entry: SourceResult): RaceResultEntry {
  const finished = entry.status === "Finished";

  return {
    position: Number(entry.position),
    code: entry.Driver.code,
    driverName: `${entry.Driver.givenName} ${entry.Driver.familyName}`,
    constructorName: entry.Constructor.name,
    grid: Number(entry.grid),
    laps: Number(entry.laps),
    status: entry.status,
    points: Number(entry.points),
    timeText: entry.Time?.time ?? null,
    gapSeconds: finished ? parseGapSeconds(entry.Time?.time ?? null) : null,
    fastestLap: entry.FastestLap
      ? {
          time: entry.FastestLap.Time.time,
          lap: Number(entry.FastestLap.lap),
          rank: Number(entry.FastestLap.rank),
        }
      : null,
  };
}

/** Validate and normalize one race's results payload into sorted facts. */
export function normalizeRaceResults(
  payload: unknown,
  meta: Pick<RaceResults, "year" | "round" | "eventName" | "circuitName" | "date">,
): RaceResults {
  const parsed = resultsSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(
      `Invalid Jolpica results payload for ${meta.eventName}: ${parsed.error.message}`,
    );
  }

  const race = parsed.data.MRData.RaceTable.Races[0];
  const results = race.Results.map(normalizeEntry).sort(
    (left, right) => left.position - right.position,
  );

  const codes = new Set<string>();

  for (const [index, entry] of results.entries()) {
    if (entry.position !== index + 1) {
      throw new Error(
        `Classification positions must run 1..${results.length} without gaps; ` +
          `expected position ${index + 1} but received ${entry.position}.`,
      );
    }

    if (codes.has(entry.code)) {
      throw new Error(`Duplicate driver code ${entry.code} in classification.`);
    }

    codes.add(entry.code);
  }

  return {
    year: meta.year,
    round: meta.round,
    eventName: meta.eventName,
    circuitName: race.Circuit.circuitName,
    date: race.date,
    results,
  };
}

export async function fetchRaceResults(
  year: number,
  eventName: string,
): Promise<RaceResults> {
  const season = await getCachedJson(
    `https://api.jolpi.ca/ergast/f1/${year}.json`,
    seasonSchema,
    `Jolpica season ${year}`,
  );
  const race = season.MRData.RaceTable.Races.find(
    (candidate) => candidate.raceName === eventName,
  );

  if (race === undefined) {
    throw new Error(
      `No race named "${eventName}" exists in the Jolpica ${year} season.`,
    );
  }

  const payload = await getCachedJson(
    `https://api.jolpi.ca/ergast/f1/${year}/${race.round}/results.json`,
    resultsSchema,
    `Jolpica ${year} round ${race.round} results`,
  );

  return normalizeRaceResults(payload, {
    year,
    round: Number(race.round),
    eventName: race.raceName,
    circuitName: race.Circuit.circuitName,
    date: race.date,
  });
}
