import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { SessionEntry } from "../lib/contract";
import {
  DataError,
  findSession,
  loadDuel,
  loadRaceResult,
  loadRecap,
  loadSessionIndex,
  raceFilePaths,
  resolveDuelPath,
  sessionSlug,
} from "../lib/data";

const temporaryDirectories: string[] = [];

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "f1-web-data-"));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("prepared project data", () => {
  it("loads the published index and duel", async () => {
    const index = await loadSessionIndex();
    const entry = index.sessions[0];

    expect(entry).toBeDefined();
    const duel = await loadDuel(entry);

    expect(duel.session.year).toBe(entry.year);
    expect([duel.drivers.A.code, duel.drivers.B.code].sort()).toEqual(
      [...entry.drivers].sort(),
    );
  });

  it("maps sessions to stable slugs", async () => {
    const index = await loadSessionIndex();
    const entry = index.sessions[0];

    expect(findSession(index, sessionSlug(entry))).toEqual(entry);
    expect(findSession(index, "missing-session")).toBeNull();
  });

  it("rejects a duel path outside the data folder", () => {
    const entry = {
      year: 2024,
      event: "monaco",
      eventName: "Monaco Grand Prix",
      type: "Q",
      sessionName: "Qualifying",
      drivers: ["NOR", "VER"],
      duelPath: "../secrets/NOR-VER-Q.json",
    } as SessionEntry;

    expect(() => resolveDuelPath(entry)).toThrow(DataError);
    expect(() => resolveDuelPath(entry)).toThrow(/outside the data folder/);
  });

  it("rejects index drivers that do not match the duel", async () => {
    const index = await loadSessionIndex();
    const entry = index.sessions[0];

    await expect(
      loadDuel({ ...entry, drivers: ["LEC", "VER"] }),
    ).rejects.toThrow(/disagree about the drivers/);
  });

  it("explains a missing index instead of rendering empty data", async () => {
    const directory = await temporaryDirectory();

    await expect(loadSessionIndex(directory)).rejects.toThrow(DataError);
    await expect(loadSessionIndex(directory)).rejects.toThrow(
      /Run "npm run process"/,
    );
  });

  it("explains an invalid index shape", async () => {
    const directory = await temporaryDirectory();
    await writeFile(
      join(directory, "index.json"),
      JSON.stringify({ schemaVersion: 2, sessions: [] }),
      "utf8",
    );

    await expect(loadSessionIndex(directory)).rejects.toThrow(
      /does not match the expected shape/,
    );
  });

  it("loads the published race result and Arabic recap", async () => {
    const index = await loadSessionIndex();
    const entry = index.sessions[0];

    expect(raceFilePaths(entry)).toEqual({
      resultPath: "2024/monaco/race/result.json",
      recapPath: "2024/monaco/race/recap_ar.json",
    });

    const result = await loadRaceResult(entry);
    const recap = await loadRecap(entry);

    expect(result.results[0].code).toBe("LEC");
    expect(result.year).toBe(entry.year);
    expect(recap.paragraphs).toHaveLength(3);
    expect(recap.eventName).toBe(entry.eventName);
  });

  it("rejects race paths that cannot be derived from the duel path", () => {
    const entry = {
      year: 2024,
      event: "monaco",
      eventName: "Monaco Grand Prix",
      type: "Q",
      sessionName: "Qualifying",
      drivers: ["NOR", "VER"],
      duelPath: "2024/monaco/NOR-VER-Q.json",
    } as SessionEntry;

    expect(() => raceFilePaths(entry)).toThrow(DataError);
    expect(() => raceFilePaths(entry)).toThrow(/Cannot derive race file paths/);
  });
});
