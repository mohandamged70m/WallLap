import { readFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import {
  parseDuel,
  parseIndex,
  parseRaceResult,
  parseRecap,
  type Duel,
  type RaceResultFile,
  type RecapFile,
  type SessionEntry,
  type SessionIndex,
} from "./contract";

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

// Commands run from `web/`, so the published data lives one level up. Avoid
// `new URL(..., import.meta.url)` here: Turbopack treats it as a module asset.
export const dataDirectory = resolve(process.cwd(), "..", "data");

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function readJson(filePath: string, label: string): Promise<unknown> {
  let contents: string;

  try {
    contents = await readFile(filePath, "utf8");
  } catch (error) {
    throw new DataError(
      `Could not read the prepared ${label}. Run "npm run process" in the pipeline first. (${describeError(error)})`,
    );
  }

  try {
    return JSON.parse(contents);
  } catch (error) {
    throw new DataError(
      `The prepared ${label} is not valid JSON. (${describeError(error)})`,
    );
  }
}

export async function loadSessionIndex(
  directory = dataDirectory,
): Promise<SessionIndex> {
  "use cache";

  const payload = await readJson(
    resolve(directory, "index.json"),
    "session index",
  );

  try {
    return parseIndex(payload);
  } catch (error) {
    throw new DataError(
      `The prepared session index does not match the expected shape. (${describeError(error)})`,
    );
  }
}

export function resolveDataPath(
  relativePath: string,
  label: string,
  directory = dataDirectory,
): string {
  const root = resolve(/*turbopackIgnore: true*/ directory);
  const filePath = resolve(root, relativePath);
  const relativeToRoot = relative(root, filePath);

  if (relativeToRoot.startsWith("..") || isAbsolute(relativeToRoot)) {
    throw new DataError(
      `The ${label} path points outside the data folder.`,
    );
  }

  return filePath;
}

export function resolveDuelPath(
  entry: SessionEntry,
  directory = dataDirectory,
): string {
  try {
    return resolveDataPath(entry.duelPath, "duel", directory);
  } catch (error) {
    if (error instanceof DataError) {
      throw new DataError(
        `The duel path for ${entry.eventName} ${entry.sessionName} points outside the data folder.`,
      );
    }

    throw error;
  }
}

/**
 * Race files live next to the duel under `{year}/{event}/race/`. Deriving the
 * paths from the validated duel path keeps the index contract unchanged.
 */
export function raceFilePaths(entry: SessionEntry): {
  resultPath: string;
  recapPath: string;
} {
  const segments = entry.duelPath.split("/");

  if (segments.length !== 4 || segments[2] !== "duel") {
    throw new DataError(
      `Cannot derive race file paths for ${entry.eventName} ${entry.sessionName} from duel path "${entry.duelPath}".`,
    );
  }

  const raceDirectory = `${segments[0]}/${segments[1]}/race`;

  return {
    resultPath: `${raceDirectory}/result.json`,
    recapPath: `${raceDirectory}/recap_ar.json`,
  };
}

export async function loadDuel(
  entry: SessionEntry,
  directory = dataDirectory,
): Promise<Duel> {
  "use cache";

  const payload = await readJson(resolveDuelPath(entry, directory), "duel");

  let duel: Duel;

  try {
    duel = parseDuel(payload);
  } catch (error) {
    throw new DataError(
      `The prepared duel for ${entry.eventName} ${entry.sessionName} does not match the expected shape. (${describeError(error)})`,
    );
  }

  if (entry.drivers.length !== 2) {
    throw new DataError(
      `The prepared session for ${entry.eventName} ${entry.sessionName} lists ${entry.drivers.length} drivers; this version compares exactly two.`,
    );
  }

  const duelDrivers = new Set([duel.drivers.A.code, duel.drivers.B.code]);

  if (entry.drivers.some((code) => !duelDrivers.has(code))) {
    throw new DataError(
      `The session index and the prepared duel disagree about the drivers for ${entry.eventName} ${entry.sessionName}.`,
    );
  }

  return duel;
}

export async function loadRaceResult(
  entry: SessionEntry,
  directory = dataDirectory,
): Promise<RaceResultFile> {
  "use cache";

  const { resultPath } = raceFilePaths(entry);
  const payload = await readJson(
    resolveDataPath(resultPath, "race result", directory),
    "race result",
  );

  let resultFile: RaceResultFile;

  try {
    resultFile = parseRaceResult(payload);
  } catch (error) {
    throw new DataError(
      `The prepared race result for ${entry.eventName} does not match the expected shape. (${describeError(error)})`,
    );
  }

  if (
    resultFile.year !== entry.year ||
    resultFile.eventName !== entry.eventName
  ) {
    throw new DataError(
      `The session index and the prepared race result disagree about the event for ${entry.eventName}.`,
    );
  }

  return resultFile;
}

export async function loadRecap(
  entry: SessionEntry,
  directory = dataDirectory,
): Promise<RecapFile> {
  "use cache";

  const { recapPath } = raceFilePaths(entry);
  const payload = await readJson(
    resolveDataPath(recapPath, "Arabic recap", directory),
    "Arabic recap",
  );

  let recap: RecapFile;

  try {
    recap = parseRecap(payload);
  } catch (error) {
    throw new DataError(
      `The prepared Arabic recap for ${entry.eventName} does not match the expected shape. (${describeError(error)})`,
    );
  }

  if (recap.eventName !== entry.eventName) {
    throw new DataError(
      `The session index and the prepared Arabic recap disagree about the event for ${entry.eventName}.`,
    );
  }

  return recap;
}

export function sessionSlug(entry: SessionEntry): string {
  return `${entry.year}-${entry.event}-${entry.type.toLowerCase()}`;
}

export function findSession(
  index: SessionIndex,
  slug: string,
): SessionEntry | null {
  return index.sessions.find((entry) => sessionSlug(entry) === slug) ?? null;
}
