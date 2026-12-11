import { readFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import {
  parseDuel,
  parseIndex,
  type Duel,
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

export function resolveDuelPath(
  entry: SessionEntry,
  directory = dataDirectory,
): string {
  const root = resolve(/*turbopackIgnore: true*/ directory);
  const duelPath = resolve(root, entry.duelPath);
  const relativePath = relative(root, duelPath);

  if (relativePath.startsWith("..") || isAbsolute(relativePath)) {
    throw new DataError(
      `The duel path for ${entry.eventName} ${entry.sessionName} points outside the data folder.`,
    );
  }

  return duelPath;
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

export function sessionSlug(entry: SessionEntry): string {
  return `${entry.year}-${entry.event}-${entry.type.toLowerCase()}`;
}

export function findSession(
  index: SessionIndex,
  slug: string,
): SessionEntry | null {
  return index.sessions.find((entry) => sessionSlug(entry) === slug) ?? null;
}
