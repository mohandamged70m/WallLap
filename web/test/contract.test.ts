import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { duelSchema, parseDuel } from "../lib/contract";

const duelPath = fileURLToPath(
  new URL("../../data/2024/monaco/duel/NOR-VER-Q.json", import.meta.url),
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
