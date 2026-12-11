import { describe, expect, it } from "vitest";
import {
  assertDeltaSanity,
  computeDelta,
  computeMiniSectors,
  createDistanceGrid,
  resampleTelemetry,
} from "../src/processing.js";
import type { Telemetry } from "../src/source.js";

const telemetry: Telemetry = {
  time: [0, 2],
  speed: [100, 200],
  throttle: [20, 40],
  brake: [0, 1],
  gear: [2, 4],
  distance: [1, 11],
  x: [0, 10],
  y: [10, 20],
};

describe("createDistanceGrid", () => {
  it("uses fixed steps and does not exceed the shorter lap distance", () => {
    expect(createDistanceGrid(12, 5)).toEqual([0, 5, 10]);
  });
});

describe("resampleTelemetry", () => {
  it("interpolates continuous channels and uses nearest step values", () => {
    const result = resampleTelemetry(telemetry, [0, 6, 11]);

    expect(result.time[0]).toBe(0);
    expect(result.time[1]).toBeCloseTo(1);
    expect(result.speed[1]).toBeCloseTo(150);
    expect(result.brake).toEqual([0, 0, 1]);
    expect(result.gear).toEqual([2, 2, 4]);
    expect(result.x[1]).toBeCloseTo(5);
  });
});

describe("computeMiniSectors", () => {
  const distance = [0, 5, 10, 15, 20];

  it("splits the distance into equal segments and picks the faster driver", () => {
    const timeA = distance.map((value) => value / 10);
    const timeB = distance.map((value) => value / 9);

    const sectors = computeMiniSectors(distance, timeA, timeB, 4);

    expect(sectors).toHaveLength(4);
    expect(sectors.map((sector) => sector.start)).toEqual([0, 5, 10, 15]);
    expect(sectors.map((sector) => sector.end)).toEqual([5, 10, 15, 20]);
    expect(sectors.every((sector) => sector.winner === "A")).toBe(true);
    expect(sectors[0].gap).toBeCloseTo(5 / 9 - 0.5, 5);
  });

  it("marks a gap under the tie threshold as neutral", () => {
    const timeA = distance.map((value) => value / 10);
    const timeB = distance.map((value) => (value / 10) * 1.004);

    const sectors = computeMiniSectors(distance, timeA, timeB, 2);

    expect(sectors.map((sector) => sector.winner)).toEqual([null, null]);
    expect(sectors[0].gap).toBeCloseTo(0.004, 5);
  });

  it("picks B when B takes less time", () => {
    const timeA = distance.map((value) => value / 10);
    const timeB = distance.map((value) => value / 11);

    const sectors = computeMiniSectors(distance, timeA, timeB, 2);

    expect(sectors.every((sector) => sector.winner === "B")).toBe(true);
  });

  it("covers the full distance without gaps", () => {
    const timeA = distance.map((value) => value / 10);
    const timeB = distance.map((value) => value / 10 + 0.01);

    const sectors = computeMiniSectors(distance, timeA, timeB, 25);

    expect(sectors[0].start).toBe(0);
    expect(sectors[sectors.length - 1].end).toBe(20);

    for (let index = 1; index < sectors.length; index += 1) {
      expect(sectors[index].start).toBe(sectors[index - 1].end);
    }
  });

  it("rejects invalid segment counts and mismatched arrays", () => {
    expect(() => computeMiniSectors(distance, distance, distance, 0)).toThrow(
      /positive integer/,
    );
    expect(() => computeMiniSectors(distance, distance, [0], 2)).toThrow(
      /match the distance/,
    );
  });
});

describe("delta", () => {
  it("uses time B minus time A so a slower B is positive", () => {
    const delta = computeDelta([0, 1], [0, 1.1]);

    expect(delta[1]).toBeCloseTo(0.1);
  });

  it("accepts a final delta within 0.1 seconds of official lap times", () => {
    expect(() => assertDeltaSanity([0, 0.025], 70.542, 70.567)).not.toThrow();
  });

  it("rejects a final delta that differs by more than 0.1 seconds", () => {
    expect(() => assertDeltaSanity([0, 0.2], 70, 70.05)).toThrow(
      /more than 0.1 seconds/,
    );
  });
});
