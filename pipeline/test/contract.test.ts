import { describe, expect, it } from "vitest";
import { duelSchema, indexSchema, parseDuel } from "../src/contract.js";

function validDuel() {
  return {
    schemaVersion: 1,
    session: { year: 2024, event: "monaco", type: "Q" },
    stepMeters: 5,
    drivers: {
      A: {
        code: "NOR",
        team: "McLaren",
        lap: 26,
        qualifyingSegment: "Q3",
        lapTime: 70.542,
        compound: "SOFT",
      },
      B: {
        code: "VER",
        team: "Red Bull Racing",
        lap: 24,
        qualifyingSegment: "Q3",
        lapTime: 70.567,
        compound: "SOFT",
      },
    },
    distance: [0, 5, 10],
    channels: {
      A: {
        speed: [100, 110, 120],
        throttle: [50, 60, 70],
        brake: [0, 0, 1],
        gear: [2, 3, 4],
        time: [0, 1, 2],
      },
      B: {
        speed: [101, 111, 121],
        throttle: [51, 61, 71],
        brake: [0, 0, 1],
        gear: [2, 3, 4],
        time: [0.01, 1.02, 2.03],
      },
    },
    delta: [0.01, 0.02, 0.03],
    track: { x: [0, 1, 2], y: [0, 1, 2] },
    miniSectors: [
      { start: 0, end: 5, winner: "A", gap: 0.02 },
      { start: 5, end: 10, winner: null, gap: 0.001 },
    ],
    officialSectors: {
      A: [20.1, 28.4, 22.042],
      B: [20.2, 28.5, 21.867],
    },
  };
}

describe("duel contract", () => {
  it("accepts a complete duel", () => {
    expect(duelSchema.safeParse(validDuel()).success).toBe(true);
    expect(() => parseDuel(validDuel())).not.toThrow();
  });

  it("rejects an unsupported schema version", () => {
    const duel = validDuel();
    duel.schemaVersion = 2;

    expect(duelSchema.safeParse(duel).success).toBe(false);
  });

  it("rejects missing or empty mini-sectors", () => {
    const missing = validDuel() as Record<string, unknown>;
    delete missing.miniSectors;

    const empty = validDuel();
    empty.miniSectors = [];

    expect(duelSchema.safeParse(missing).success).toBe(false);
    expect(duelSchema.safeParse(empty).success).toBe(false);
  });

  it("rejects channels that do not match the distance length", () => {
    const duel = validDuel();
    duel.channels.A.speed = [100, 110];

    expect(duelSchema.safeParse(duel).success).toBe(false);
  });

  it("rejects mini-sectors that do not cover the final distance", () => {
    const duel = validDuel();
    duel.miniSectors[1].end = 9;

    expect(duelSchema.safeParse(duel).success).toBe(false);
  });

  it("rejects non-contiguous mini-sectors", () => {
    const duel = validDuel();
    duel.miniSectors[1].start = 4;

    expect(duelSchema.safeParse(duel).success).toBe(false);
  });

  it("rejects sector times that do not add up to the lap time", () => {
    const duel = validDuel();
    duel.officialSectors.A = [20.1, 28.4, 22];

    expect(duelSchema.safeParse(duel).success).toBe(false);
  });

  it("rejects a negative mini-sector gap", () => {
    const duel = validDuel();
    duel.miniSectors[0].gap = -0.01;

    expect(duelSchema.safeParse(duel).success).toBe(false);
  });

  it("rejects unknown fields", () => {
    const duel = { ...validDuel(), unexpected: true };

    expect(duelSchema.safeParse(duel).success).toBe(false);
  });
});

describe("session index contract", () => {
  const session = {
    year: 2024,
    event: "monaco",
    eventName: "Monaco Grand Prix",
    type: "Q",
    sessionName: "Qualifying",
    drivers: ["NOR", "VER"],
    duelPath: "2024/monaco/duel/NOR-VER-Q.json",
  };

  it("accepts a valid index", () => {
    const result = indexSchema.safeParse({
      schemaVersion: 1,
      sessions: [session],
    });

    expect(result.success).toBe(true);
  });

  it("rejects duplicate sessions", () => {
    const result = indexSchema.safeParse({
      schemaVersion: 1,
      sessions: [session, session],
    });

    expect(result.success).toBe(false);
  });

  it("rejects duplicate drivers in one session", () => {
    const result = indexSchema.safeParse({
      schemaVersion: 1,
      sessions: [{ ...session, drivers: ["NOR", "NOR"] }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a duel path that could escape data/", () => {
    const result = indexSchema.safeParse({
      schemaVersion: 1,
      sessions: [{ ...session, duelPath: "../secrets/NOR-VER-Q.json" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an event slug that cannot form a safe URL", () => {
    const result = indexSchema.safeParse({
      schemaVersion: 1,
      sessions: [{ ...session, event: "Monaco Grand Prix" }],
    });

    expect(result.success).toBe(false);
  });
});
