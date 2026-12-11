import { describe, expect, it } from "vitest";
import {
  axisTicks,
  buildPolyline,
  formatLapTime,
  sampleIndices,
} from "../lib/chart";

describe("chart geometry", () => {
  it("builds a polyline with an inverted y axis", () => {
    const path = buildPolyline([0, 10], [0, 10], { min: 0, max: 10 }, 100, 100, {
      top: 10,
      right: 10,
      bottom: 10,
      left: 10,
    });

    expect(path).toBe("M10.00 90.00 L90.00 10.00");
  });

  it("rejects mismatched series lengths", () => {
    expect(() =>
      buildPolyline([0, 5], [1], { min: 0, max: 1 }),
    ).toThrow(/same non-zero length/);
  });

  it("produces readable nice ticks", () => {
    expect(axisTicks({ min: 0, max: 100 }, 4)).toEqual([0, 50, 100]);
    expect(axisTicks({ min: 0, max: 8 }, 5)).toEqual([0, 2, 4, 6, 8]);
    expect(axisTicks({ min: 0, max: 3280 }, 5)).toEqual([
      0, 1000, 2000, 3000,
    ]);
  });

  it("samples a bounded table while keeping both ends", () => {
    const indices = sampleIndices(657, 40);

    expect(indices).toHaveLength(40);
    expect(indices[0]).toBe(0);
    expect(indices[indices.length - 1]).toBe(656);
    expect(new Set(indices).size).toBe(indices.length);
  });

  it("formats lap times as minute:seconds.milliseconds", () => {
    expect(formatLapTime(70.542)).toBe("1:10.542");
    expect(formatLapTime(59.9999)).toBe("1:00.000");
    expect(formatLapTime(0)).toBe("0:00.000");
  });
});
