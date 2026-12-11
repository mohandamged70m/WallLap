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
