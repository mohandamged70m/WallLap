import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  duelSchema,
  indexSchema,
  parseDuel,
  parseRaceResult,
  parseRecap,
  raceResultSchema,
  recapSchema,
} from "../lib/contract";

const duelPath = fileURLToPath(
  new URL("../../data/2024/monaco/duel/NOR-VER-Q.json", import.meta.url),
);
const indexPath = fileURLToPath(
  new URL("../../data/index.json", import.meta.url),
);
const resultPath = fileURLToPath(
  new URL("../../data/2024/monaco/race/result.json", import.meta.url),
);
const recapPath = fileURLToPath(
  new URL("../../data/2024/monaco/race/recap_ar.json", import.meta.url),
);

describe("generated duel file", () => {
  it("matches the website contract", async () => {
    const payload: unknown = JSON.parse(await readFile(duelPath, "utf8"));
    const duel = parseDuel(payload);

    expect(duel.schemaVersion).toBe(1);
    expect(duel.miniSectors).toHaveLength(25);
    expect(duel.track.x).toHaveLength(duel.distance.length);
    expect(duel.officialSectors.A).toHaveLength(3);
  });

  it("rejects a corrupted duel", async () => {
    const payload = JSON.parse(await readFile(duelPath, "utf8")) as {
      delta: number[];
    };
    payload.delta = payload.delta.slice(0, 10);

    expect(duelSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects unknown fields so pipeline and web schemas cannot drift", async () => {
    const payload = JSON.parse(await readFile(duelPath, "utf8")) as Record<
      string,
      unknown
    >;
    payload.unexpected = true;

    expect(duelSchema.safeParse(payload).success).toBe(false);
  });
});

describe("generated session index", () => {
  it("matches the website index contract", async () => {
    const payload: unknown = JSON.parse(await readFile(indexPath, "utf8"));
    const index = indexSchema.parse(payload);

    expect(index.schemaVersion).toBe(1);
    expect(index.sessions.length).toBeGreaterThan(0);
  });

  it("rejects unknown fields so the index schemas cannot drift", async () => {
    const payload = JSON.parse(await readFile(indexPath, "utf8")) as Record<
      string,
      unknown
    >;
    payload.unexpected = true;

    expect(indexSchema.safeParse(payload).success).toBe(false);
  });
});

describe("generated race result", () => {
  it("matches the website race-result contract", async () => {
    const payload: unknown = JSON.parse(await readFile(resultPath, "utf8"));
    const result = parseRaceResult(payload);

    expect(result.eventName).toBe("Monaco Grand Prix");
    expect(result.results).toHaveLength(20);
    expect(result.results[0].code).toBe("LEC");
    expect(result.results[0].position).toBe(1);
  });

  it("rejects unknown fields so the result schemas cannot drift", async () => {
    const payload = JSON.parse(await readFile(resultPath, "utf8")) as Record<
      string,
      unknown
    >;
    payload.unexpected = true;

    expect(raceResultSchema.safeParse(payload).success).toBe(false);
  });
});

describe("generated Arabic recap", () => {
  it("matches the website recap contract", async () => {
    const payload: unknown = JSON.parse(await readFile(recapPath, "utf8"));
    const recap = parseRecap(payload);

    expect(recap.language).toBe("ar");
    expect(recap.generator).toBe("template");
    expect(recap.paragraphs).toHaveLength(3);
    expect(recap.paragraphs[0]).toContain("شارل لوكلير");
  });

  it("rejects a recap without exactly three paragraphs", async () => {
    const payload = JSON.parse(await readFile(recapPath, "utf8")) as {
      paragraphs: string[];
    };
    payload.paragraphs = payload.paragraphs.slice(0, 2);

    expect(recapSchema.safeParse(payload).success).toBe(false);
  });
});
