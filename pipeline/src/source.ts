import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { sourceBaseUrl } from "./config.js";
import { writeJsonAtomically } from "./storage.js";

const missingValueSchema = z.union([z.null(), z.literal("None")]);
const qualifyingSegmentSchema = z.union([
  z.enum(["Q1", "Q2", "Q3"]),
  missingValueSchema,
]);

const lapArrayKeys = [
  "time",
  "lap",
  "compound",
  "s1",
  "s2",
  "s3",
  "del",
  "pin",
  "pout",
  "iacc",
  "qs",
  "team",
] as const;

export const lapTimesSchema = z
  .object({
    time: z.array(z.union([z.number().positive(), missingValueSchema])),
    lap: z.array(z.union([z.number().int().positive(), missingValueSchema])),
    compound: z.array(z.union([z.string(), z.null()])),
    s1: z.array(z.union([z.number().positive(), missingValueSchema])),
    s2: z.array(z.union([z.number().positive(), missingValueSchema])),
    s3: z.array(z.union([z.number().positive(), missingValueSchema])),
    del: z.array(z.union([z.boolean(), missingValueSchema])),
    pin: z.array(z.union([z.number().nonnegative(), missingValueSchema])),
    pout: z.array(z.union([z.number().nonnegative(), missingValueSchema])),
    iacc: z.array(z.union([z.boolean(), missingValueSchema])),
    qs: z.array(qualifyingSegmentSchema),
    team: z.array(z.union([z.string(), z.null()])),
  })
  .superRefine((laps, context) => {
    const expectedLength = laps.time.length;

    for (const key of lapArrayKeys) {
      if (laps[key].length !== expectedLength) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: `Expected ${expectedLength} values to match time, received ${laps[key].length}.`,
        });
      }
    }
  });

const telemetryChannels = [
  "time",
  "speed",
  "throttle",
  "brake",
  "gear",
  "distance",
  "x",
  "y",
] as const;
const numericChannelSchema = z.array(z.number()).min(2);

export const telemetrySchema = z
  .object({
    tel: z
      .object({
        time: numericChannelSchema,
        speed: numericChannelSchema,
        throttle: numericChannelSchema,
        brake: numericChannelSchema,
        gear: z.array(z.number().int()).min(2),
        distance: numericChannelSchema,
        x: numericChannelSchema,
        y: numericChannelSchema,
      })
      .superRefine((telemetry, context) => {
        const expectedLength = telemetry.distance.length;

        for (const channel of telemetryChannels) {
          if (telemetry[channel].length !== expectedLength) {
            context.addIssue({
              code: "custom",
              path: [channel],
              message: `Expected ${expectedLength} samples to match distance, received ${telemetry[channel].length}.`,
            });
          }
        }

        for (let index = 1; index < telemetry.distance.length; index += 1) {
          if (telemetry.distance[index] <= telemetry.distance[index - 1]) {
            context.addIssue({
              code: "custom",
              path: ["distance", index],
              message: "Distance values must be strictly increasing.",
            });
            break;
          }
        }
      }),
  });

export type LapTimes = z.infer<typeof lapTimesSchema>;
export type Telemetry = z.infer<typeof telemetrySchema>["tel"];
export type QualifyingSegment = "Q1" | "Q2" | "Q3";
export type BestLap = {
  time: number;
  lap: number;
  qualifyingSegment: QualifyingSegment;
  compound: string | null;
  team: string | null;
  sectors: [number, number, number];
};

const cacheDirectory = fileURLToPath(new URL("../.cache/", import.meta.url));

function isMissingValue(value: unknown): boolean {
  return value === null || value === "None";
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function parsePayload<T>(
  payload: unknown,
  path: string,
  schema: z.ZodType<T>,
): T {
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(`Invalid JSON for ${path}: ${parsed.error.message}`);
  }

  return parsed.data;
}

async function readCachedJson<T>(
  cachePath: string,
  sourcePath: string,
  schema: z.ZodType<T>,
): Promise<{ hit: true; value: T } | { hit: false }> {
  let contents: string;

  try {
    contents = await readFile(cachePath, "utf8");
  } catch (error) {
    if (isMissingFileError(error)) {
      return { hit: false };
    }

    throw error;
  }

  let payload: unknown;

  try {
    payload = JSON.parse(contents);
  } catch (error) {
    throw new Error(`Cached JSON is invalid for ${sourcePath}.`, {
      cause: error,
    });
  }

  return {
    hit: true,
    value: parsePayload(payload, `cached ${sourcePath}`, schema),
  };
}

type BestLapCandidate = Omit<BestLap, "team" | "sectors"> & { index: number };

export function selectBestLap(laps: LapTimes): BestLap | null {
  let best: BestLapCandidate | null = null;

  for (let index = 0; index < laps.time.length; index += 1) {
    const time = laps.time[index];
    const lap = laps.lap[index];
    const qualifyingSegment = laps.qs[index];

    if (
      typeof time !== "number" ||
      laps.del[index] !== false ||
      !isMissingValue(laps.pin[index]) ||
      !isMissingValue(laps.pout[index]) ||
      laps.iacc[index] !== true ||
      (qualifyingSegment !== "Q1" &&
        qualifyingSegment !== "Q2" &&
        qualifyingSegment !== "Q3")
    ) {
      continue;
    }

    if (typeof lap !== "number") {
      throw new Error(
        `Missing lap number for a valid numeric lap time at index ${index}.`,
      );
    }

    if (best === null || time < best.time) {
      best = {
        index,
        time,
        lap,
        qualifyingSegment,
        compound: laps.compound[index],
      };
    }
  }

  if (best === null) {
    return null;
  }

  const [s1, s2, s3] = [
    laps.s1[best.index],
    laps.s2[best.index],
    laps.s3[best.index],
  ];

  if (typeof s1 !== "number" || typeof s2 !== "number" || typeof s3 !== "number") {
    throw new Error(
      `Missing official sector times for ${best.lap} (${best.qualifyingSegment}).`,
    );
  }

  const team = laps.team[best.index];

  return {
    time: best.time,
    lap: best.lap,
    qualifyingSegment: best.qualifyingSegment,
    compound: best.compound,
    team: typeof team === "string" ? team : null,
    sectors: [s1, s2, s3],
  };
}

/**
 * Fetch JSON from an absolute URL through the shared on-disk cache. The cache
 * key is the SHA-256 of the URL, so different sources never collide. Used for
 * TracingInsights (via `getJson`) and Jolpica race results.
 */
export async function getCachedJson<T>(
  url: string,
  schema: z.ZodType<T>,
  label: string = url,
): Promise<T> {
  const cachePath = join(
    cacheDirectory,
    `${createHash("sha256").update(url).digest("hex")}.json`,
  );
  const cached = await readCachedJson(cachePath, label, schema);

  if (cached.hit) {
    return cached.value;
  }

  // Jolpica intermittently answers 403/429 to rapid successive requests, so
  // retry transient failures a few times with backoff before giving up. A
  // successful response is cached, which makes later runs offline anyway.
  const retryDelaysMs = [0, 1500, 4000];
  let response: Response | undefined;
  let lastNetworkError: unknown;

  for (const delayMs of retryDelaysMs) {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    try {
      response = await fetch(url);
    } catch (error) {
      lastNetworkError = error;
      continue;
    }

    if (
      response.ok ||
      !(response.status === 403 || response.status === 429 || response.status >= 500)
    ) {
      break;
    }
  }

  if (response === undefined) {
    throw new Error(`Network error for ${label}.`, {
      cause: lastNetworkError,
    });
  }

  if (!response.ok) {
    throw new Error(`${response.status} for ${label}`);
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch (error) {
    throw new Error(`Invalid JSON response for ${label}.`, { cause: error });
  }

  const parsed = parsePayload(payload, label, schema);
  await writeJsonAtomically(cachePath, payload);
  return parsed;
}

export async function getJson<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const url = `${sourceBaseUrl}/${encodedPath}`;

  return getCachedJson(url, schema, path);
}
