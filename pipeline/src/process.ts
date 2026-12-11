import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { parseDuel, parseRaceResult, parseRecap } from "./contract.js";
import {
  assertDeltaSanity,
  computeDelta,
  computeMiniSectors,
  createDistanceGrid,
  resampleTelemetry,
} from "./processing.js";
import {
  getJson,
  lapTimesSchema,
  selectBestLap,
  telemetrySchema,
} from "./source.js";
import { updateSessionIndex } from "./session-index.js";
import { RECAP_TEMPLATE_VERSION, generateRecap } from "./recap.js";
import { fetchRaceResults } from "./results.js";
import { writeJsonAtomically } from "./storage.js";

const [driverA, driverB] = config.drivers;

async function loadDriver(driver: string) {
  const laps = await getJson(`${driver}/laptimes.json`, lapTimesSchema);
  const best = selectBestLap(laps);

  if (best === null) {
    throw new Error(
      `${driver} has no valid lap in Q1, Q2, or Q3 for ${config.year} ${config.event}.`,
    );
  }

  const { tel } = await getJson(
    `${driver}/${best.lap}_tel.json`,
    telemetrySchema,
  );

  return { best, telemetry: tel };
}

const lapA = await loadDriver(driverA);
const lapB = await loadDriver(driverB);

const maximumDistance = Math.min(
  lapA.telemetry.distance[lapA.telemetry.distance.length - 1],
  lapB.telemetry.distance[lapB.telemetry.distance.length - 1],
);
const distance = createDistanceGrid(maximumDistance, config.stepMeters);

if (distance.length < 2) {
  throw new Error("The shared lap distance is too short to resample.");
}

const telemetryA = resampleTelemetry(lapA.telemetry, distance);
const telemetryB = resampleTelemetry(lapB.telemetry, distance);
const delta = computeDelta(telemetryA.time, telemetryB.time);
const sanity = assertDeltaSanity(delta, lapA.best.time, lapB.best.time);

const miniSectors = computeMiniSectors(
  distance,
  telemetryA.time,
  telemetryB.time,
  config.miniSectorCount,
  config.tieThresholdSeconds,
);

const duel = parseDuel({
  schemaVersion: 1,
  session: {
    year: config.year,
    event: config.eventSlug,
    type: config.sessionCode,
  },
  stepMeters: config.stepMeters,
  drivers: {
    A: {
      code: driverA,
      team: lapA.best.team,
      lap: lapA.best.lap,
      qualifyingSegment: lapA.best.qualifyingSegment,
      lapTime: lapA.best.time,
      compound: lapA.best.compound,
    },
    B: {
      code: driverB,
      team: lapB.best.team,
      lap: lapB.best.lap,
      qualifyingSegment: lapB.best.qualifyingSegment,
      lapTime: lapB.best.time,
      compound: lapB.best.compound,
    },
  },
  distance,
  channels: {
    A: {
      speed: telemetryA.speed,
      throttle: telemetryA.throttle,
      brake: telemetryA.brake,
      gear: telemetryA.gear,
      time: telemetryA.time,
    },
    B: {
      speed: telemetryB.speed,
      throttle: telemetryB.throttle,
      brake: telemetryB.brake,
      gear: telemetryB.gear,
      time: telemetryB.time,
    },
  },
  delta,
  track: {
    x: telemetryA.x,
    y: telemetryA.y,
  },
  miniSectors,
  officialSectors: {
    A: lapA.best.sectors,
    B: lapB.best.sectors,
  },
});

const dataDirectory = fileURLToPath(new URL("../../data/", import.meta.url));
const relativeDuelPath = [
  String(config.year),
  config.eventSlug,
  "duel",
  `${driverA}-${driverB}-${config.sessionCode}.json`,
].join("/");
const outputPath = join(dataDirectory, relativeDuelPath);
const writeResult = await writeJsonAtomically(outputPath, duel);

const indexResult = await updateSessionIndex(join(dataDirectory, "index.json"), {
  year: config.year,
  event: config.eventSlug,
  eventName: config.event,
  type: config.sessionCode,
  sessionName: config.session,
  drivers: [...config.drivers],
  duelPath: relativeDuelPath,
});

console.log(
  `${writeResult === "written" ? "Wrote" : "Unchanged"} ${outputPath}`,
);
console.log(
  `${driverA}: ${lapA.best.qualifyingSegment} lap ${lapA.best.lap}, ${lapA.best.time.toFixed(3)} s`,
);
console.log(
  `${driverB}: ${lapB.best.qualifyingSegment} lap ${lapB.best.lap}, ${lapB.best.time.toFixed(3)} s`,
);
console.log(
  `Resampled ${distance.length} points at ${config.stepMeters} m; final delta ${sanity.finalDeltaSeconds.toFixed(3)} s, official ${sanity.officialDeltaSeconds.toFixed(3)} s, error ${sanity.absoluteErrorSeconds.toFixed(3)} s (limit ${sanity.toleranceSeconds} s).`,
);
console.log(
  `Mini-sectors: ${miniSectors.length} (${miniSectors.filter((sector) => sector.winner === null).length} neutral, tie threshold ${config.tieThresholdSeconds} s).`,
);
console.log(
  `${indexResult === "written" ? "Wrote" : "Unchanged"} ${join(dataDirectory, "index.json")}`,
);

const raceResults = await fetchRaceResults(config.year, config.event);
const raceResult = parseRaceResult({ schemaVersion: 1, ...raceResults });
const relativeRaceDirectory = [String(config.year), config.eventSlug, "race"].join(
  "/",
);
const resultPath = join(dataDirectory, relativeRaceDirectory, "result.json");
const resultWriteResult = await writeJsonAtomically(resultPath, raceResult);

const recap = parseRecap({
  schemaVersion: 1,
  language: "ar",
  generator: "template",
  templateVersion: RECAP_TEMPLATE_VERSION,
  eventName: config.event,
  paragraphs: generateRecap(raceResults, config.drivers),
});
const recapPath = join(dataDirectory, relativeRaceDirectory, "recap_ar.json");
const recapWriteResult = await writeJsonAtomically(recapPath, recap);

console.log(
  `${resultWriteResult === "written" ? "Wrote" : "Unchanged"} ${resultPath}`,
);
console.log(
  `Race result: ${raceResult.eventName} ${raceResult.year} round ${raceResult.round}, ${raceResult.results.length} classified entries, winner ${raceResult.results[0].code}.`,
);
console.log(
  `${recapWriteResult === "written" ? "Wrote" : "Unchanged"} ${recapPath} (template v${RECAP_TEMPLATE_VERSION}, ${recap.paragraphs.length} paragraphs)`,
);
