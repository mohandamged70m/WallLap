import { z } from "zod";

/**
 * Website copy of the versioned duel contract.
 *
 * Keep this in sync with `pipeline/src/contract.ts`. `web/test/contract.test.ts`
 * validates the generated data file against this schema so drift fails a test.
 */

const finiteNumbers = z.array(z.number().finite());

const driverSchema = z.strictObject({
  code: z.string().min(2),
  team: z.string().nullable(),
  lap: z.number().int().positive(),
  qualifyingSegment: z.enum(["Q1", "Q2", "Q3"]),
  lapTime: z.number().positive(),
  compound: z.string().nullable(),
});

const channelKeys = ["speed", "throttle", "brake", "gear", "time"] as const;

const channelsSchema = z.strictObject({
  speed: finiteNumbers,
  throttle: finiteNumbers,
  brake: finiteNumbers,
  gear: z.array(z.number().int().nonnegative()),
  time: finiteNumbers,
});

const sectorTimesSchema = z.tuple([
  z.number().positive(),
  z.number().positive(),
  z.number().positive(),
]);

export const miniSectorSchema = z.strictObject({
  start: z.number().nonnegative(),
  end: z.number().positive(),
  winner: z.enum(["A", "B"]).nullable(),
  gap: z.number().nonnegative(),
});

export const duelSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    session: z.strictObject({
      year: z.number().int().positive(),
      event: z.string().min(1),
      type: z.string().min(1),
    }),
    stepMeters: z.number().positive(),
    drivers: z.strictObject({
      A: driverSchema,
      B: driverSchema,
    }),
    distance: z.array(z.number().nonnegative()).min(2),
    channels: z.strictObject({
      A: channelsSchema,
      B: channelsSchema,
    }),
    delta: finiteNumbers,
    track: z.strictObject({
      x: finiteNumbers,
      y: finiteNumbers,
    }),
    miniSectors: z.array(miniSectorSchema).min(1),
    officialSectors: z.strictObject({
      A: sectorTimesSchema,
      B: sectorTimesSchema,
    }),
  })
  .superRefine((duel, context) => {
    const { channels, distance, drivers, miniSectors, officialSectors, track } =
      duel;

    // Zod runs refinements even when earlier fields failed. Only add
    // cross-field issues when the structural shape is present.
    if (
      !Array.isArray(distance) ||
      distance.length < 2 ||
      !channels?.A ||
      !channels?.B ||
      !drivers?.A ||
      !drivers?.B ||
      !track ||
      !Array.isArray(track.x) ||
      !Array.isArray(track.y) ||
      !Array.isArray(duel.delta) ||
      !Array.isArray(miniSectors) ||
      miniSectors.length === 0 ||
      miniSectors.some(
        (sector: unknown) => typeof sector !== "object" || sector === null,
      ) ||
      !officialSectors?.A ||
      !officialSectors?.B ||
      !Array.isArray(officialSectors.A) ||
      !Array.isArray(officialSectors.B)
    ) {
      return;
    }

    for (const driver of ["A", "B"] as const) {
      for (const key of channelKeys) {
        if (!Array.isArray(channels[driver][key])) {
          return;
        }
      }
    }

    const pointCount = distance.length;

    const checkLength = (
      label: string,
      path: (string | number)[],
      length: number,
    ) => {
      if (length !== pointCount) {
        context.addIssue({
          code: "custom",
          path,
          message: `${label} must contain ${pointCount} values to match distance, received ${length}.`,
        });
      }
    };

    for (const key of channelKeys) {
      checkLength(
        `channels.A.${key}`,
        ["channels", "A", key],
        channels.A[key].length,
      );
      checkLength(
        `channels.B.${key}`,
        ["channels", "B", key],
        channels.B[key].length,
      );
    }

    checkLength("delta", ["delta"], duel.delta.length);
    checkLength("track.x", ["track", "x"], track.x.length);
    checkLength("track.y", ["track", "y"], track.y.length);

    for (let index = 1; index < pointCount; index += 1) {
      if (distance[index] <= distance[index - 1]) {
        context.addIssue({
          code: "custom",
          path: ["distance", index],
          message: "Distance values must be strictly increasing.",
        });
        break;
      }
    }

    const [firstSector, ...rest] = miniSectors;
    const lastSector = miniSectors[miniSectors.length - 1];
    const totalDistance = distance[pointCount - 1];

    if (firstSector.start !== 0) {
      context.addIssue({
        code: "custom",
        path: ["miniSectors", 0, "start"],
        message: "Mini-sectors must start at distance 0.",
      });
    }

    if (lastSector.end !== totalDistance) {
      context.addIssue({
        code: "custom",
        path: ["miniSectors", miniSectors.length - 1, "end"],
        message: "Mini-sectors must end at the final distance point.",
      });
    }

    for (const [index, sector] of rest.entries()) {
      if (sector.start !== miniSectors[index].end) {
        context.addIssue({
          code: "custom",
          path: ["miniSectors", index + 1, "start"],
          message: "Mini-sectors must be contiguous.",
        });
        break;
      }
    }

    for (const driver of ["A", "B"] as const) {
      const lapTime = drivers[driver].lapTime;
      const sectorSum = officialSectors[driver].reduce(
        (total, seconds) => total + seconds,
        0,
      );

      if (Math.abs(sectorSum - lapTime) > 0.01) {
        context.addIssue({
          code: "custom",
          path: ["officialSectors", driver],
          message: `Official sector times for ${driver} must add up to ${lapTime} s within 0.01 s, received ${sectorSum} s.`,
        });
      }
    }
  });

export type Duel = z.infer<typeof duelSchema>;

export function parseDuel(payload: unknown): Duel {
  const result = duelSchema.safeParse(payload);

  if (!result.success) {
    throw new Error(`Invalid duel JSON: ${result.error.message}`);
  }

  return result.data;
}

const duelPathSchema = z
  .string()
  .regex(
    /^\d{4}\/[a-z0-9-]+\/duel\/[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+\.json$/,
    "Duel path must be a relative path inside data/.",
  );

export const sessionEntrySchema = z.strictObject({
  year: z.number().int().positive(),
  event: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Event slug must be lowercase letters, digits, or hyphens."),
  eventName: z.string().min(1),
  type: z
    .string()
    .regex(/^[A-Z0-9]+$/, "Session type must be uppercase letters or digits."),
  sessionName: z.string().min(1),
  drivers: z.array(z.string().min(2)).min(2),
  duelPath: duelPathSchema,
});

export const indexSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    sessions: z.array(sessionEntrySchema),
  })
  .superRefine((index, context) => {
    if (!Array.isArray(index.sessions)) {
      return;
    }

    const sessionKeys = new Set<string>();
    const duelPaths = new Set<string>();

    for (const [position, session] of index.sessions.entries()) {
      const key = `${session.year}/${session.event}/${session.type}`;

      if (sessionKeys.has(key)) {
        context.addIssue({
          code: "custom",
          path: ["sessions", position],
          message: `Duplicate session ${key}.`,
        });
      }

      if (duelPaths.has(session.duelPath)) {
        context.addIssue({
          code: "custom",
          path: ["sessions", position, "duelPath"],
          message: `Duplicate duel path ${session.duelPath}.`,
        });
      }

      if (new Set(session.drivers).size !== session.drivers.length) {
        context.addIssue({
          code: "custom",
          path: ["sessions", position, "drivers"],
          message: "A session must not list the same driver twice.",
        });
      }

      sessionKeys.add(key);
      duelPaths.add(session.duelPath);
    }
  });

export type SessionEntry = z.infer<typeof sessionEntrySchema>;
export type SessionIndex = z.infer<typeof indexSchema>;

export function parseIndex(payload: unknown): SessionIndex {
  const result = indexSchema.safeParse(payload);

  if (!result.success) {
    throw new Error(`Invalid session index: ${result.error.message}`);
  }

  return result.data;
}

export const raceResultEntrySchema = z.strictObject({
  position: z.number().int().positive(),
  code: z.string().min(2),
  driverName: z.string().min(1),
  constructorName: z.string().min(1),
  grid: z.number().int().nonnegative(),
  laps: z.number().int().nonnegative(),
  status: z.string().min(1),
  points: z.number().finite().nonnegative(),
  timeText: z.string().min(1).nullable(),
  gapSeconds: z.number().finite().positive().nullable(),
  fastestLap: z
    .strictObject({
      time: z.string().min(1),
      lap: z.number().int().positive(),
      rank: z.number().int().positive(),
    })
    .nullable(),
});

export const raceResultSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    year: z.number().int().positive(),
    round: z.number().int().positive(),
    eventName: z.string().min(1),
    circuitName: z.string().min(1),
    date: z.string().min(1),
    results: z.array(raceResultEntrySchema).min(2),
  })
  .superRefine((resultFile, context) => {
    if (!Array.isArray(resultFile.results)) {
      return;
    }

    const codes = new Set<string>();

    for (const [index, entry] of resultFile.results.entries()) {
      if (
        typeof entry !== "object" ||
        entry === null ||
        entry.position !== index + 1
      ) {
        context.addIssue({
          code: "custom",
          path: ["results", index, "position"],
          message: `Classification positions must run 1..${resultFile.results.length} in order.`,
        });
        break;
      }
    }

    for (const [index, entry] of resultFile.results.entries()) {
      if (typeof entry !== "object" || entry === null) {
        continue;
      }

      if (codes.has(entry.code)) {
        context.addIssue({
          code: "custom",
          path: ["results", index, "code"],
          message: `Duplicate driver code ${entry.code} in classification.`,
        });
      }

      codes.add(entry.code);
    }
  });

export type RaceResultFile = z.infer<typeof raceResultSchema>;

export function parseRaceResult(payload: unknown): RaceResultFile {
  const result = raceResultSchema.safeParse(payload);

  if (!result.success) {
    throw new Error(`Invalid race result JSON: ${result.error.message}`);
  }

  return result.data;
}

export const recapSchema = z.strictObject({
  schemaVersion: z.literal(1),
  language: z.literal("ar"),
  generator: z.literal("template"),
  templateVersion: z.number().int().positive(),
  eventName: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).length(3),
});

export type RecapFile = z.infer<typeof recapSchema>;

export function parseRecap(payload: unknown): RecapFile {
  const result = recapSchema.safeParse(payload);

  if (!result.success) {
    throw new Error(`Invalid recap JSON: ${result.error.message}`);
  }

  return result.data;
}
