import { config } from "./config.js";
import {
  getJson,
  lapTimesSchema,
  selectBestLap,
  telemetrySchema,
} from "./source.js";

for (const driver of config.drivers) {
  const laps = await getJson(`${driver}/laptimes.json`, lapTimesSchema);
  const best = selectBestLap(laps);

  if (best === null) {
    throw new Error(
      `${driver} has no valid, accurate, non-deleted qualifying lap without a pit time.`,
    );
  }

  const { tel } = await getJson(
    `${driver}/${best.lap}_tel.json`,
    telemetrySchema,
  );

  console.log(
    driver,
    "best lap",
    best,
    "points",
    tel.distance.length,
    "max speed",
    Math.max(...tel.speed).toFixed(0),
  );
}
