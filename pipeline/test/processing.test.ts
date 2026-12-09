import { describe, expect, it } from "vitest";
import {
  assertDeltaSanity,
  computeDelta,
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
