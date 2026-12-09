import { z } from "zod";
import { sourceBaseUrl } from "./config.js";

export const lapTimesSchema = z.object({
  time: z.array(z.unknown()),
  lap: z.array(z.unknown()),
  del: z.array(z.unknown()).optional(),
});

export const telemetrySchema = z.object({
  tel: z.object({
    distance: z.array(z.number()).min(1),
    speed: z.array(z.number()).min(1),
  }),
});

export type LapTimes = z.infer<typeof lapTimesSchema>;
export type BestLap = {
  time: number;
  lap: number | string;
};

export function selectBestLap(laps: LapTimes): BestLap | null {
  let best: BestLap | null = null;

  for (let index = 0; index < laps.time.length; index += 1) {
    const time = laps.time[index];
    if (typeof time !== "number" || laps.del?.[index] === true) {
      continue;
    }

    const lap = laps.lap[index];
    if (
      typeof lap !== "number" &&
      (typeof lap !== "string" || lap.trim() === "" || lap === "None")
    ) {
      throw new Error(`Missing lap number for numeric lap time at index ${index}.`);
    }

    if (best === null || time < best.time) {
      best = { time, lap };
    }
  }

  return best;
}

export async function getJson<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const response = await fetch(`${sourceBaseUrl}/${encodedPath}`);

  if (!response.ok) {
    throw new Error(`${response.status} for ${path}`);
  }

  const payload: unknown = await response.json();
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(`Invalid JSON for ${path}: ${parsed.error.message}`);
  }

  return parsed.data;
}
