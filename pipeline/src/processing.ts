import type { Telemetry } from "./source.js";

export type ResampledTelemetry = {
  time: number[];
  speed: number[];
  throttle: number[];
  brake: number[];
  gear: number[];
  x: number[];
  y: number[];
};

export type DeltaSanityReport = {
  officialDeltaSeconds: number;
  finalDeltaSeconds: number;
  absoluteErrorSeconds: number;
  toleranceSeconds: number;
};

export function createDistanceGrid(
  maximumDistance: number,
  stepMeters = 5,
): number[] {
  if (!Number.isFinite(maximumDistance) || maximumDistance < 0) {
    throw new Error("Maximum distance must be a finite, non-negative number.");
  }

  if (!Number.isFinite(stepMeters) || stepMeters <= 0) {
    throw new Error("Step size must be a finite, positive number.");
  }

  const intervals = Math.floor(maximumDistance / stepMeters);

  return Array.from({ length: intervals + 1 }, (_, index) => index * stepMeters);
}

function lowerBound(values: number[], target: number): number {
  let low = 0;
  let high = values.length;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);

    if (values[middle] < target) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
}

function sampleLinear(
  distances: number[],
  values: number[],
  targetDistance: number,
): number {
  const rightIndex = lowerBound(distances, targetDistance);

  if (rightIndex === 0) {
    return values[0];
  }

  if (rightIndex === distances.length) {
    return values[values.length - 1];
  }

  const leftIndex = rightIndex - 1;
  const leftDistance = distances[leftIndex];
  const rightDistance = distances[rightIndex];

  if (rightDistance === targetDistance) {
    return values[rightIndex];
  }

  const ratio =
    (targetDistance - leftDistance) / (rightDistance - leftDistance);

  return values[leftIndex] + ratio * (values[rightIndex] - values[leftIndex]);
}

function sampleNearest(
  distances: number[],
  values: number[],
  targetDistance: number,
): number {
  const rightIndex = lowerBound(distances, targetDistance);

  if (rightIndex === 0) {
    return values[0];
  }

  if (rightIndex === distances.length) {
    return values[values.length - 1];
  }

  const leftIndex = rightIndex - 1;
  const distanceToLeft = targetDistance - distances[leftIndex];
  const distanceToRight = distances[rightIndex] - targetDistance;

  return distanceToLeft <= distanceToRight
    ? values[leftIndex]
    : values[rightIndex];
}

function resampleChannel(
  distances: number[],
  values: number[],
  grid: number[],
  sampler: typeof sampleLinear,
): number[] {
  return grid.map((distance) => sampler(distances, values, distance));
}

export function resampleTelemetry(
  telemetry: Telemetry,
  grid: number[],
): ResampledTelemetry {
  if (grid.length === 0) {
    throw new Error("The shared distance grid must contain at least one point.");
  }

  for (let index = 0; index < grid.length; index += 1) {
    if (
      !Number.isFinite(grid[index]) ||
      (index > 0 && grid[index] <= grid[index - 1])
    ) {
      throw new Error("Distance grid values must be finite and increasing.");
    }
  }

  const distances = telemetry.distance;
  const continuous = (values: number[]) =>
    resampleChannel(distances, values, grid, sampleLinear);
  const stepped = (values: number[]) =>
    resampleChannel(distances, values, grid, sampleNearest);

  return {
    time: continuous(telemetry.time),
    speed: continuous(telemetry.speed),
    throttle: continuous(telemetry.throttle),
    brake: stepped(telemetry.brake),
    gear: stepped(telemetry.gear),
    x: continuous(telemetry.x),
    y: continuous(telemetry.y),
  };
}

export function computeDelta(timeA: number[], timeB: number[]): number[] {
  if (timeA.length === 0 || timeA.length !== timeB.length) {
    throw new Error("Lap time arrays must have the same non-zero length.");
  }

  return timeA.map((time, index) => {
    const otherTime = timeB[index];

    if (!Number.isFinite(time) || !Number.isFinite(otherTime)) {
      throw new Error(`Lap time at index ${index} must be finite.`);
    }

    return otherTime - time;
  });
}

export type MiniSector = {
  start: number;
  end: number;
  winner: "A" | "B" | null;
  gap: number;
};

export function computeMiniSectors(
  distance: number[],
  timeA: number[],
  timeB: number[],
  segmentCount = 25,
  tieThresholdSeconds = 0.005,
): MiniSector[] {
  if (distance.length < 2) {
    throw new Error("Mini-sectors need at least two distance points.");
  }

  if (timeA.length !== distance.length || timeB.length !== distance.length) {
    throw new Error("Time arrays must match the distance array length.");
  }

  if (!Number.isInteger(segmentCount) || segmentCount <= 0) {
    throw new Error("Mini-sector count must be a positive integer.");
  }

  if (!Number.isFinite(tieThresholdSeconds) || tieThresholdSeconds < 0) {
    throw new Error("Tie threshold must be a finite, non-negative number.");
  }

  for (let index = 1; index < distance.length; index += 1) {
    if (distance[index] <= distance[index - 1]) {
      throw new Error("Distance values must be strictly increasing.");
    }
  }

  const totalDistance = distance[distance.length - 1];

  if (!(totalDistance > 0)) {
    throw new Error("Mini-sectors need a positive total distance.");
  }

  const elapsed = (times: number[], start: number, end: number) =>
    sampleLinear(distance, times, end) - sampleLinear(distance, times, start);

  return Array.from({ length: segmentCount }, (_, index) => {
    const start = (totalDistance * index) / segmentCount;
    const end =
      index === segmentCount - 1
        ? totalDistance
        : (totalDistance * (index + 1)) / segmentCount;
    const difference =
      elapsed(timeB, start, end) - elapsed(timeA, start, end);
    const gap = Math.abs(difference);
    const winner =
      gap < tieThresholdSeconds ? null : difference > 0 ? "A" : "B";

    return { start, end, winner, gap };
  });
}

export function assertDeltaSanity(
  delta: number[],
  lapTimeA: number,
  lapTimeB: number,
  toleranceSeconds = 0.1,
): DeltaSanityReport {
  if (delta.length === 0) {
    throw new Error("Delta must contain at least one value.");
  }

  if (
    !Number.isFinite(lapTimeA) ||
    !Number.isFinite(lapTimeB) ||
    !Number.isFinite(toleranceSeconds) ||
    toleranceSeconds < 0
  ) {
    throw new Error("Lap times and tolerance must be finite.");
  }

  const officialDeltaSeconds = lapTimeB - lapTimeA;
  const finalDeltaSeconds = delta[delta.length - 1];

  if (!Number.isFinite(finalDeltaSeconds)) {
    throw new Error("Final telemetry delta must be finite.");
  }

  const absoluteErrorSeconds = Math.abs(
    finalDeltaSeconds - officialDeltaSeconds,
  );

  if (absoluteErrorSeconds > toleranceSeconds) {
    throw new Error(
      `Final telemetry delta differs from the official lap-time difference by ${absoluteErrorSeconds.toFixed(3)} seconds, more than ${toleranceSeconds} seconds.`,
    );
  }

  return {
    officialDeltaSeconds,
    finalDeltaSeconds,
    absoluteErrorSeconds,
    toleranceSeconds,
  };
}
