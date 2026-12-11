import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseIndex, type SessionEntry } from "../src/contract.js";
import { updateSessionIndex, upsertSession } from "../src/session-index.js";

const temporaryDirectories: string[] = [];

function entry(overrides: Partial<SessionEntry> = {}): SessionEntry {
  return {
    year: 2024,
    event: "monaco",
    eventName: "Monaco Grand Prix",
    type: "Q",
    sessionName: "Qualifying",
    drivers: ["NOR", "VER"],
    duelPath: "2024/monaco/duel/NOR-VER-Q.json",
    ...overrides,
  };
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("session index", () => {
  it("creates an index from a missing file", async () => {
    const directory = await mkdtemp(join(tmpdir(), "f1-index-"));
    temporaryDirectories.push(directory);
    const indexPath = join(directory, "index.json");

    await expect(updateSessionIndex(indexPath, entry())).resolves.toBe(
      "written",
    );

    const index = parseIndex(JSON.parse(await readFile(indexPath, "utf8")));
    expect(index.schemaVersion).toBe(1);
    expect(index.sessions).toEqual([entry()]);
  });

  it("replaces the same session and keeps other sessions sorted", () => {
    const existing = parseIndex({
      schemaVersion: 1,
      sessions: [
        entry({
          year: 2024,
          event: "monza",
          eventName: "Italian Grand Prix",
          duelPath: "2024/monza/duel/NOR-VER-Q.json",
        }),
      ],
    });

    const updated = upsertSession(
      existing,
      entry({ drivers: ["VER", "NOR"] }),
    );

    expect(updated.sessions).toHaveLength(2);
    expect(updated.sessions[0].event).toBe("monaco");
    expect(updated.sessions[0].drivers).toEqual(["VER", "NOR"]);
    expect(updated.sessions[1].event).toBe("monza");
  });

  it("is idempotent for an unchanged entry", async () => {
    const directory = await mkdtemp(join(tmpdir(), "f1-index-"));
    temporaryDirectories.push(directory);
    const indexPath = join(directory, "index.json");

    await updateSessionIndex(indexPath, entry());
    const before = await readFile(indexPath, "utf8");

    await expect(updateSessionIndex(indexPath, entry())).resolves.toBe(
      "unchanged",
    );
    await expect(readFile(indexPath, "utf8")).resolves.toBe(before);
  });

  it("refuses to overwrite a corrupt index", async () => {
    const directory = await mkdtemp(join(tmpdir(), "f1-index-"));
    temporaryDirectories.push(directory);
    const indexPath = join(directory, "index.json");
    await writeFile(indexPath, "{ not json", "utf8");

    await expect(updateSessionIndex(indexPath, entry())).rejects.toThrow(
      /Refusing to overwrite an invalid session index/,
    );
    await expect(readFile(indexPath, "utf8")).resolves.toBe("{ not json");
  });
});
