import { describe, expect, it } from "vitest";
import {
  axisTicks,
  buildPolyline,
  buildTrackMap,
  formatDelta,
  formatLapTime,
  nearestDistanceIndex,
  sampleIndices,
  sectorIndexAtDistance,
  symmetricDomain,
  trackBounds,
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

  it("formats signed deltas without a negative zero", () => {
    expect(formatDelta(0.0424)).toBe("+0.042 s");
    expect(formatDelta(-0.0034)).toBe("-0.003 s");
    expect(formatDelta(-0.0004)).toBe("0.000 s");
  });

  it("finds the nearest distance sample and clamps to the ends", () => {
    const distance = [0, 100, 200, 300];

    expect(nearestDistanceIndex(distance, -50)).toBe(0);
    expect(nearestDistanceIndex(distance, 149)).toBe(1);
    expect(nearestDistanceIndex(distance, 151)).toBe(2);
    expect(nearestDistanceIndex(distance, 9999)).toBe(3);
  });

  it("locates the mini-sector containing a distance", () => {
    const sectors = [
      { start: 0, end: 100, winner: "A" as const, gap: 0.1 },
      { start: 100, end: 200, winner: null, gap: 0 },
      { start: 200, end: 300, winner: "B" as const, gap: 0.2 },
    ];

    expect(sectorIndexAtDistance(sectors, 0)).toBe(0);
    expect(sectorIndexAtDistance(sectors, 99.9)).toBe(0);
    expect(sectorIndexAtDistance(sectors, 100)).toBe(1);
    expect(sectorIndexAtDistance(sectors, 300)).toBe(2);
    expect(sectorIndexAtDistance(sectors, 301)).toBe(-1);
  });

  it("builds a symmetric domain around zero, guarding all-zero input", () => {
    const domain = symmetricDomain([-0.2, 0.1, 0.05]);

    expect(domain.min).toBeCloseTo(-0.23);
    expect(domain.max).toBeCloseTo(0.23);
    expect(symmetricDomain([0, 0])).toEqual({ min: -1, max: 1 });
  });

  it("projects a track with flipped y and one path per mini-sector", () => {
    const distance = [0, 100, 200, 300];
    const track = { x: [0, 10, 10, 0], y: [0, 0, 10, 10] };
    const sectors = [
      { start: 0, end: 150, winner: "A" as const, gap: 0.1 },
      { start: 150, end: 300, winner: null, gap: 0 },
    ];
    const bounds = trackBounds(track.x, track.y);
    const map = buildTrackMap(distance, track, sectors, 120, 120, {
      top: 10,
      right: 10,
      bottom: 10,
      left: 10,
    });

    expect(bounds).toEqual({ minX: 0, maxX: 10, minY: 0, maxY: 10 });
    expect(map.points).toHaveLength(4);
    // Data y=0 (bottom) projects lower on screen than data y=10 (top).
    expect(map.points[0].y).toBeGreaterThan(map.points[2].y);
    expect(map.segments).toHaveLength(2);
    expect(map.segments[0].winner).toBe("A");
    expect(map.segments[0].path.startsWith("M")).toBe(true);
    expect(map.segments[1].path).toContain("L");
    for (const point of map.points) {
      expect(point.x).toBeGreaterThanOrEqual(10);
      expect(point.x).toBeLessThanOrEqual(110);
      expect(point.y).toBeGreaterThanOrEqual(10);
      expect(point.y).toBeLessThanOrEqual(110);
    }
  });

  it("rejects track coordinates that do not match the distance", () => {
    expect(() =>
      buildTrackMap([0, 100], { x: [0], y: [0, 1] }, [
        { start: 0, end: 100, winner: null, gap: 0 },
      ]),
    ).toThrow(/match the distance/);
  });
});
