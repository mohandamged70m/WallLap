import { describe, expect, it } from "vitest";
import {
  normalizeRaceResults,
  parseGapSeconds,
} from "../src/results.js";

const meta = {
  year: 2024,
  round: 8,
  eventName: "Monaco Grand Prix",
  circuitName: "Circuit de Monaco",
  date: "2024-05-26",
};

function sourceEntry(overrides: {
  position: string;
  code: string;
  grid?: string;
  laps?: string;
  status?: string;
  points?: string;
  time?: string;
  fastestLapTime?: string;
  fastestLapRank?: string;
  fastestLapNumber?: string;
}) {
  return {
    position: overrides.position,
    points: overrides.points ?? "0",
    grid: overrides.grid ?? overrides.position,
    laps: overrides.laps ?? "78",
    status: overrides.status ?? "Finished",
    Driver: {
      code: overrides.code,
      givenName: overrides.code,
      familyName: "Test",
    },
    Constructor: { name: "Test Team" },
    ...(overrides.time !== undefined
      ? { Time: { time: overrides.time } }
      : {}),
    ...(overrides.fastestLapTime !== undefined
      ? {
          FastestLap: {
            rank: overrides.fastestLapRank ?? "1",
            lap: overrides.fastestLapNumber ?? "63",
            Time: { time: overrides.fastestLapTime },
          },
        }
      : {}),
  };
}

function payloadWith(entries: ReturnType<typeof sourceEntry>[]) {
  return {
    MRData: {
      RaceTable: {
        Races: [
          {
            season: "2024",
            round: "8",
            raceName: "Monaco Grand Prix",
            date: "2024-05-26",
            Circuit: { circuitName: "Circuit de Monaco" },
            Results: entries,
          },
        ],
      },
    },
  };
}

describe("Jolpica race results", () => {
  it("parses Ergast gap strings into seconds", () => {
    expect(parseGapSeconds("+7.152")).toBeCloseTo(7.152);
    expect(parseGapSeconds("+1:00.241")).toBeCloseTo(60.241);
    expect(parseGapSeconds("2:23:15.554")).toBeNull();
    expect(parseGapSeconds(null)).toBeNull();
    expect(parseGapSeconds("+abc")).toBeNull();
  });

  it("normalizes entries, gaps, and fastest laps", () => {
    const results = normalizeRaceResults(
      payloadWith([
        sourceEntry({
          position: "1",
          code: "LEC",
          grid: "1",
          points: "25",
          time: "2:23:15.554",
        }),
        sourceEntry({
          position: "2",
          code: "PIA",
          grid: "2",
          points: "18",
          time: "+7.152",
          fastestLapTime: "1:15.162",
          fastestLapRank: "6",
          fastestLapNumber: "71",
        }),
        sourceEntry({
          position: "3",
          code: "PER",
          grid: "16",
          laps: "0",
          status: "Retired",
        }),
      ]),
      meta,
    );

    expect(results.results).toHaveLength(3);
    expect(results.results[0].gapSeconds).toBeNull();
    expect(results.results[0].timeText).toBe("2:23:15.554");
    expect(results.results[1].gapSeconds).toBeCloseTo(7.152);
    expect(results.results[1].fastestLap).toEqual({
      time: "1:15.162",
      lap: 71,
      rank: 6,
    });
    expect(results.results[2].status).toBe("Retired");
    expect(results.results[2].gapSeconds).toBeNull();
    expect(results.results[2].fastestLap).toBeNull();
  });

  it("rejects classifications with position gaps", () => {
    expect(() =>
      normalizeRaceResults(
        payloadWith([
          sourceEntry({ position: "1", code: "LEC" }),
          sourceEntry({ position: "3", code: "PIA" }),
        ]),
        meta,
      ),
    ).toThrow(/without gaps/);
  });

  it("rejects duplicate driver codes", () => {
    expect(() =>
      normalizeRaceResults(
        payloadWith([
          sourceEntry({ position: "1", code: "LEC" }),
          sourceEntry({ position: "2", code: "LEC" }),
        ]),
        meta,
      ),
    ).toThrow(/Duplicate driver code/);
  });
});
