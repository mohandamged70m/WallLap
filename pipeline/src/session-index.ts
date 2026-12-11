import { readFile } from "node:fs/promises";
import {
  parseIndex,
  type SessionEntry,
  type SessionIndex,
} from "./contract.js";
import { isMissingFileError, writeJsonAtomically } from "./storage.js";

function sessionKey(entry: SessionEntry): string {
  return `${entry.year}/${entry.event}/${entry.type}`;
}

function compareSessions(left: SessionEntry, right: SessionEntry): number {
  return (
    left.year - right.year ||
    left.event.localeCompare(right.event) ||
    left.type.localeCompare(right.type)
  );
}

export function upsertSession(
  index: SessionIndex | null,
  entry: SessionEntry,
): SessionIndex {
  const sessions = (index?.sessions ?? []).filter(
    (session) => sessionKey(session) !== sessionKey(entry),
  );

  sessions.push(entry);
  sessions.sort(compareSessions);

  return parseIndex({ schemaVersion: 1, sessions });
}

export async function updateSessionIndex(
  indexPath: string,
  entry: SessionEntry,
): Promise<"written" | "unchanged"> {
  let existing: SessionIndex | null = null;

  try {
    existing = parseIndex(JSON.parse(await readFile(indexPath, "utf8")));
  } catch (error) {
    if (!isMissingFileError(error)) {
      throw new Error(
        `Refusing to overwrite an invalid session index at ${indexPath}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  return writeJsonAtomically(indexPath, upsertSession(existing, entry));
}
