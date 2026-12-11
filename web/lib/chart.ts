export type ChartDomain = {
  min: number;
  max: number;
};

export type ChartPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export const CHART_WIDTH = 560;
export const CHART_HEIGHT = 220;
export const CHART_PADDING: ChartPadding = {
  top: 16,
  right: 16,
  bottom: 40,
  left: 52,
};

function assertFinite(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number.`);
  }
}

export function buildPolyline(
  distance: number[],
  values: number[],
  domain: ChartDomain,
  width = CHART_WIDTH,
  height = CHART_HEIGHT,
  padding: ChartPadding = CHART_PADDING,
): string {
  if (distance.length === 0 || distance.length !== values.length) {
    throw new Error("Distance and values must have the same non-zero length.");
  }

  if (!(domain.max > domain.min)) {
    throw new Error("Chart domain must have a positive range.");
  }

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  if (plotWidth <= 0 || plotHeight <= 0) {
    throw new Error("Chart padding leaves no room to draw.");
  }

  const firstDistance = distance[0];
  const lastDistance = distance[distance.length - 1];
  const distanceRange = lastDistance - firstDistance;

  return values
    .map((value, index) => {
      assertFinite(value, `Value at index ${index}`);
      const ratio =
        distanceRange === 0
          ? 0.5
          : (distance[index] - firstDistance) / distanceRange;
      const x = padding.left + ratio * plotWidth;
      const y =
        padding.top +
        (1 - (value - domain.min) / (domain.max - domain.min)) * plotHeight;

      return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function niceStep(rawStep: number): number {
  const exponent = Math.floor(Math.log10(rawStep));
  const magnitude = 10 ** exponent;
  const fraction = rawStep / magnitude;
  const niceFraction =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;

  return niceFraction * magnitude;
}

export function axisTicks(domain: ChartDomain, count = 4): number[] {
  if (count < 2) {
    throw new Error("A chart axis needs at least two ticks.");
  }

  if (!(domain.max > domain.min)) {
    return [domain.min];
  }

  const step = niceStep((domain.max - domain.min) / (count - 1));
  const first = Math.ceil(domain.min / step) * step;
  const ticks: number[] = [];

  for (let value = first; value <= domain.max + step * 1e-9; value += step) {
    ticks.push(Number(value.toFixed(6)));
  }

  return ticks.length > 0 ? ticks : [domain.min, domain.max];
}

export function sampleIndices(length: number, maxRows = 40): number[] {
  if (!Number.isInteger(length) || length < 0) {
    throw new Error("Length must be a non-negative integer.");
  }

  if (!Number.isInteger(maxRows) || maxRows < 1) {
    throw new Error("Maximum rows must be a positive integer.");
  }

  if (length === 0) {
    return [];
  }

  if (length <= maxRows) {
    return Array.from({ length }, (_, index) => index);
  }

  if (maxRows === 1) {
    return [0];
  }

  const step = (length - 1) / (maxRows - 1);
  const indices = new Set<number>();

  for (let row = 0; row < maxRows; row += 1) {
    indices.add(Math.round(row * step));
  }

  return [...indices].sort((left, right) => left - right);
}

export function formatLapTime(seconds: number): string {
  assertFinite(seconds, "Lap time");

  if (seconds < 0) {
    throw new Error("Lap time must not be negative.");
  }

  const totalMilliseconds = Math.round(seconds * 1000);
  const minutes = Math.floor(totalMilliseconds / 60000);
  const remainingMilliseconds = totalMilliseconds - minutes * 60000;

  return `${minutes}:${(remainingMilliseconds / 1000)
    .toFixed(3)
    .padStart(6, "0")}`;
}

export function formatTick(value: number, decimals = 0): string {
  return value.toFixed(decimals);
}

/** Format a signed delta in seconds, e.g. `+0.042 s`, `-0.003 s`, `0.000 s`. */
export function formatDelta(seconds: number): string {
  assertFinite(seconds, "Delta");

  const rounded = Math.round(seconds * 1000) / 1000;

  if (rounded === 0) {
    return "0.000 s";
  }

  return `${rounded > 0 ? "+" : "-"}${Math.abs(rounded).toFixed(3)} s`;
}

/** Index of the distance sample nearest to `value` (clamped to the ends). */
export function nearestDistanceIndex(distance: number[], value: number): number {
  if (distance.length === 0) {
    throw new Error("Distance must contain at least one point.");
  }

  assertFinite(value, "Distance value");

  let low = 0;
  let high = distance.length;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);

    if (distance[middle] < value) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  if (low === 0) {
    return 0;
  }

  if (low === distance.length) {
    return distance.length - 1;
  }

  const before = distance[low - 1];
  const after = distance[low];

  return value - before <= after - value ? low - 1 : low;
}

export type MiniSectorLike = {
  start: number;
  end: number;
  winner: "A" | "B" | null;
  gap: number;
};

/**
 * Index of the mini-sector containing `distance`, or -1 when the distance is
 * outside every sector. The final sector includes its end distance.
 */
export function sectorIndexAtDistance(
  miniSectors: readonly MiniSectorLike[],
  distance: number,
): number {
  assertFinite(distance, "Distance");

  for (const [index, sector] of miniSectors.entries()) {
    const isLast = index === miniSectors.length - 1;

    if (
      distance >= sector.start &&
      (distance < sector.end || (isLast && distance === sector.end))
    ) {
      return index;
    }
  }

  return -1;
}

/** Symmetric domain around zero for delta charts, with headroom. */
export function symmetricDomain(
  values: readonly number[],
  paddingRatio = 0.15,
): ChartDomain {
  if (values.length === 0) {
    throw new Error("Delta values must contain at least one number.");
  }

  let maxAbs = 0;

  for (const [index, value] of values.entries()) {
    assertFinite(value, `Delta value at index ${index}`);
    maxAbs = Math.max(maxAbs, Math.abs(value));
  }

  if (maxAbs === 0) {
    return { min: -1, max: 1 };
  }

  const padded = maxAbs * (1 + paddingRatio);

  return { min: -padded, max: padded };
}

export const TRACK_WIDTH = 560;
export const TRACK_HEIGHT = 360;
export const TRACK_PADDING: ChartPadding = {
  top: 20,
  right: 20,
  bottom: 20,
  left: 20,
};

export type TrackBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export function trackBounds(
  xValues: readonly number[],
  yValues: readonly number[],
): TrackBounds {
  if (xValues.length === 0 || xValues.length !== yValues.length) {
    throw new Error("Track coordinates must have the same non-zero length.");
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [index, x] of xValues.entries()) {
    assertFinite(x, `Track x at index ${index}`);
    assertFinite(yValues[index], `Track y at index ${index}`);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, yValues[index]);
    maxY = Math.max(maxY, yValues[index]);
  }

  return { minX, maxX, minY, maxY };
}

export type TrackPoint = { x: number; y: number };

/**
 * Project track coordinates into an SVG viewBox. The Y axis is flipped so
 * larger data Y values appear higher on the page, and a single uniform scale
 * keeps the circuit shape undistorted.
 */
export function createTrackTransform(
  bounds: TrackBounds,
  width = TRACK_WIDTH,
  height = TRACK_HEIGHT,
  padding: ChartPadding = TRACK_PADDING,
): (x: number, y: number) => TrackPoint {
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  if (plotWidth <= 0 || plotHeight <= 0) {
    throw new Error("Track padding leaves no room to draw.");
  }

  const spanX = bounds.maxX - bounds.minX;
  const spanY = bounds.maxY - bounds.minY;
  const scales = [
    spanX > 0 ? plotWidth / spanX : Number.POSITIVE_INFINITY,
    spanY > 0 ? plotHeight / spanY : Number.POSITIVE_INFINITY,
  ].filter((scale) => Number.isFinite(scale));
  const scale = scales.length > 0 ? Math.min(...scales) : 1;
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  const originX = padding.left + plotWidth / 2;
  const originY = padding.top + plotHeight / 2;

  return (x: number, y: number) => ({
    x: originX + (x - centerX) * scale,
    y: originY - (y - centerY) * scale,
  });
}

export type TrackMapSegment = {
  start: number;
  end: number;
  winner: "A" | "B" | null;
  gap: number;
  path: string;
};

export type TrackMap = {
  width: number;
  height: number;
  points: TrackPoint[];
  segments: TrackMapSegment[];
};

function lowerBound(values: readonly number[], target: number): number {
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

/**
 * Build projected points for every sample and one SVG path per mini-sector.
 * Each segment path also includes the first point after its end distance so
 * neighbouring strokes join without gaps.
 */
export function buildTrackMap(
  distance: readonly number[],
  track: { x: readonly number[]; y: readonly number[] },
  miniSectors: readonly MiniSectorLike[],
  width = TRACK_WIDTH,
  height = TRACK_HEIGHT,
  padding: ChartPadding = TRACK_PADDING,
): TrackMap {
  if (
    distance.length === 0 ||
    track.x.length !== distance.length ||
    track.y.length !== distance.length
  ) {
    throw new Error(
      "Track coordinates must match the distance length and be non-empty.",
    );
  }

  if (miniSectors.length === 0) {
    throw new Error("A track map needs at least one mini-sector.");
  }

  const project = createTrackTransform(
    trackBounds(track.x, track.y),
    width,
    height,
    padding,
  );
  const points = distance.map((_, index) =>
    project(track.x[index], track.y[index]),
  );

  const segments = miniSectors.map((sector, sectorIndex) => {
    const isLast = sectorIndex === miniSectors.length - 1;
    const firstIndex = lowerBound(distance, sector.start);
    let lastIndex = isLast
      ? distance.length - 1
      : Math.min(lowerBound(distance, sector.end), distance.length - 1);

    if (lastIndex <= firstIndex) {
      lastIndex = Math.min(firstIndex + 1, distance.length - 1);
    }

    const from = Math.max(0, Math.min(firstIndex, distance.length - 1));
    const to = Math.max(from, lastIndex);
    const path = points
      .slice(from, to + 1)
      .map(
        (point, offset) =>
          `${offset === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
      )
      .join(" ");

    return {
      start: sector.start,
      end: sector.end,
      winner: sector.winner,
      gap: sector.gap,
      path,
    };
  });

  return { width, height, points, segments };
}
