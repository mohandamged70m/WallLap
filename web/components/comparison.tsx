"use client";

import { useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  axisTicks,
  buildPolyline,
  buildTrackMap,
  CHART_HEIGHT,
  CHART_PADDING,
  CHART_WIDTH,
  formatDelta,
  formatLapTime,
  formatTick,
  nearestDistanceIndex,
  sampleIndices,
  sectorIndexAtDistance,
  symmetricDomain,
  TRACK_HEIGHT,
  TRACK_WIDTH,
  type ChartDomain,
} from "../lib/chart";
import type { Duel } from "../lib/contract";

type Side = "A" | "B";

type ChannelSpec = {
  key: "speed" | "throttle" | "brake" | "gear";
  label: string;
  unit: string;
  ticks: (duel: Duel) => number[];
  domain: (duel: Duel) => ChartDomain;
  tickLabel: (value: number) => string;
  valueLabel: (value: number) => string;
};

function speedCeiling(duel: Duel): number {
  return (
    Math.ceil(
      Math.max(...duel.channels.A.speed, ...duel.channels.B.speed) / 50,
    ) * 50
  );
}

const channelSpecs: ChannelSpec[] = [
  {
    key: "speed",
    label: "Speed",
    unit: "km/h",
    domain: (duel) => ({ min: 0, max: speedCeiling(duel) }),
    ticks: (duel) => axisTicks({ min: 0, max: speedCeiling(duel) }, 4),
    tickLabel: (value) => formatTick(value, 0),
    valueLabel: (value) => `${value.toFixed(0)} km/h`,
  },
  {
    key: "throttle",
    label: "Throttle",
    unit: "%",
    domain: () => ({ min: 0, max: 100 }),
    ticks: () => [0, 50, 100],
    tickLabel: (value) => formatTick(value, 0),
    valueLabel: (value) => `${value.toFixed(0)}%`,
  },
  {
    key: "brake",
    label: "Brake",
    unit: "on / off",
    domain: () => ({ min: 0, max: 1 }),
    ticks: () => [0, 1],
    tickLabel: (value) => (value >= 0.5 ? "On" : "Off"),
    valueLabel: (value) => (value >= 0.5 ? "On" : "Off"),
  },
  {
    key: "gear",
    label: "Gear",
    unit: "gear number",
    domain: () => ({ min: 0, max: 8 }),
    ticks: () => [0, 2, 4, 6, 8],
    tickLabel: (value) => formatTick(value, 0),
    valueLabel: (value) => formatTick(value, 0),
  },
];

function driverForSide(duel: Duel, side: Side) {
  return duel.drivers[side];
}

/**
 * Convert a pointer position over a chart SVG into the nearest sample index,
 * using the chart's viewBox plot area. Shared by every chart so pointer,
 * touch, and keyboard scrubbing all drive the same state.
 */
function scrubHandler(
  distance: number[],
  onScrub: (index: number) => void,
): (event: ReactPointerEvent<SVGSVGElement>) => void {
  return (event) => {
    const rect = event.currentTarget.getBoundingClientRect();

    if (rect.width === 0) {
      return;
    }

    const viewX = ((event.clientX - rect.left) / rect.width) * CHART_WIDTH;
    const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
    const ratio = Math.min(
      1,
      Math.max(0, (viewX - CHART_PADDING.left) / plotWidth),
    );
    const firstDistance = distance[0];
    const lastDistance = distance[distance.length - 1];

    onScrub(
      nearestDistanceIndex(
        distance,
        firstDistance + ratio * (lastDistance - firstDistance),
      ),
    );
  };
}

function capturePointer(event: ReactPointerEvent<SVGSVGElement>): void {
  event.currentTarget.setPointerCapture(event.pointerId);
}

function LineChart({
  spec,
  duel,
  firstKey,
  secondKey,
  distance,
  scrubIndex,
  onScrub,
}: {
  spec: ChannelSpec;
  duel: Duel;
  firstKey: Side;
  secondKey: Side;
  distance: number[];
  scrubIndex: number | null;
  onScrub: (index: number) => void;
}) {
  const first = driverForSide(duel, firstKey);
  const second = driverForSide(duel, secondKey);
  const domain = spec.domain(duel);
  const yTicks = spec.ticks(duel);
  const xTicks = axisTicks(
    { min: distance[0], max: distance[distance.length - 1] },
    5,
  );
  const firstValues = duel.channels[firstKey][spec.key];
  const secondValues = duel.channels[secondKey][spec.key];
  const firstPath = buildPolyline(distance, firstValues, domain);
  const secondPath = buildPolyline(distance, secondValues, domain);
  const id = `chart-${spec.key}`;
  const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
  const firstDistance = distance[0];
  const lastDistance = distance[distance.length - 1];
  const xPosition = (value: number) =>
    CHART_PADDING.left +
    (lastDistance === firstDistance
      ? 0.5
      : (value - firstDistance) / (lastDistance - firstDistance)) *
      plotWidth;
  const yPosition = (value: number) =>
    CHART_PADDING.top +
    (1 - (value - domain.min) / (domain.max - domain.min)) * plotHeight;
  const rows = sampleIndices(distance.length, 40);

  return (
    <figure className="chart-card" aria-labelledby={`${id}-title`}>
      <figcaption className="chart-heading">
        <h3 id={`${id}-title`}>
          {spec.label} <span className="chart-unit">({spec.unit})</span>
        </h3>
        <ul className="chart-legend">
          <li>
            <span
              className="legend-swatch legend-swatch-first"
              aria-hidden="true"
            />
            {first.code} (solid)
          </li>
          <li>
            <span
              className="legend-swatch legend-swatch-second"
              aria-hidden="true"
            />
            {second.code} (dashed)
          </li>
        </ul>
      </figcaption>

      <div className="chart-frame" dir="ltr">
        <svg
          className="chart-svg"
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-labelledby={`${id}-title ${id}-desc`}
          onPointerMove={scrubHandler(distance, onScrub)}
          onPointerDown={(event) => {
            capturePointer(event);
            scrubHandler(distance, onScrub)(event);
          }}
        >
          <desc id={`${id}-desc`}>
            {spec.label} for {first.code} (solid) and {second.code} (dashed)
            over {Math.round(firstDistance)} to {Math.round(lastDistance)}{" "}
            metres. A sampled data table follows the chart.
          </desc>

          {yTicks.map((tick) => {
            const y = yPosition(tick);

            return (
              <g key={`y-${tick}`}>
                <line
                  className="chart-grid"
                  x1={CHART_PADDING.left}
                  x2={CHART_WIDTH - CHART_PADDING.right}
                  y1={y}
                  y2={y}
                />
                <text
                  className="chart-tick"
                  x={CHART_PADDING.left - 8}
                  y={y + 5}
                  textAnchor="end"
                >
                  {spec.tickLabel(tick)}
                </text>
              </g>
            );
          })}

          {xTicks.map((tick) => {
            const x = xPosition(tick);

            return (
              <g key={`x-${tick}`}>
                <line
                  className="chart-grid chart-grid-vertical"
                  x1={x}
                  x2={x}
                  y1={CHART_PADDING.top}
                  y2={CHART_HEIGHT - CHART_PADDING.bottom}
                />
                <text
                  className="chart-tick"
                  x={x}
                  y={CHART_HEIGHT - CHART_PADDING.bottom + 18}
                  textAnchor="middle"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          <text
            className="chart-axis-label"
            x={CHART_WIDTH - CHART_PADDING.right}
            y={CHART_HEIGHT - 6}
            textAnchor="end"
          >
            distance (m)
          </text>

          <path className="chart-line chart-line-first" d={firstPath} />
          <path className="chart-line chart-line-second" d={secondPath} />

          {scrubIndex !== null ? (
            <g aria-hidden="true">
              <line
                className="chart-cursor"
                x1={xPosition(distance[scrubIndex])}
                x2={xPosition(distance[scrubIndex])}
                y1={CHART_PADDING.top}
                y2={CHART_HEIGHT - CHART_PADDING.bottom}
              />
              <circle
                className="chart-marker chart-marker-first"
                cx={xPosition(distance[scrubIndex])}
                cy={yPosition(firstValues[scrubIndex])}
                r={4}
              />
              <circle
                className="chart-marker chart-marker-second"
                cx={xPosition(distance[scrubIndex])}
                cy={yPosition(secondValues[scrubIndex])}
                r={4}
              />
            </g>
          ) : null}
        </svg>
      </div>

      <details className="chart-data">
        <summary>View {spec.label.toLowerCase()} data table</summary>
        <div className="table-wrap">
          <table>
            <caption>
              {spec.label} by distance for {first.code} and {second.code}.
              Sampled {rows.length} of {distance.length} points.
            </caption>
            <thead>
              <tr>
                <th scope="col">Distance (m)</th>
                <th scope="col">{first.code}</th>
                <th scope="col">{second.code}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((index) => (
                <tr key={index}>
                  <td>{Math.round(distance[index])}</td>
                  <td>{spec.valueLabel(firstValues[index])}</td>
                  <td>{spec.valueLabel(secondValues[index])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function trackScrubHandler(
  points: { x: number; y: number }[],
  onScrub: (index: number) => void,
): (event: ReactPointerEvent<SVGSVGElement>) => void {
  return (event) => {
    const rect = event.currentTarget.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) {
      return;
    }

    const viewX = ((event.clientX - rect.left) / rect.width) * TRACK_WIDTH;
    const viewY = ((event.clientY - rect.top) / rect.height) * TRACK_HEIGHT;
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const [index, point] of points.entries()) {
      const squared =
        (point.x - viewX) ** 2 + (point.y - viewY) ** 2;

      if (squared < bestDistance) {
        bestDistance = squared;
        bestIndex = index;
      }
    }

    onScrub(bestIndex);
  };
}

function TrackMap({
  duel,
  firstKey,
  secondKey,
  scrubIndex,
  onScrub,
}: {
  duel: Duel;
  firstKey: Side;
  secondKey: Side;
  scrubIndex: number | null;
  onScrub: (index: number) => void;
}) {
  const first = duel.drivers[firstKey];
  const second = duel.drivers[secondKey];
  const trackMap = useMemo(
    () => buildTrackMap(duel.distance, duel.track, duel.miniSectors),
    [duel],
  );
  const maxGap = Math.max(
    0.000001,
    ...duel.miniSectors.map((sector) => sector.gap),
  );
  const counts = { first: 0, second: 0, level: 0 };

  for (const sector of duel.miniSectors) {
    if (sector.winner === null) {
      counts.level += 1;
    } else if (sector.winner === firstKey) {
      counts.first += 1;
    } else {
      counts.second += 1;
    }
  }

  const activeSectorIndex =
    scrubIndex === null
      ? -1
      : sectorIndexAtDistance(duel.miniSectors, duel.distance[scrubIndex]);
  const startPoint = trackMap.points[0];
  const scrubPoint = scrubIndex === null ? null : trackMap.points[scrubIndex];

  return (
    <figure className="chart-card" aria-labelledby="track-map-title">
      <figcaption className="chart-heading">
        <h3 id="track-map-title">
          Track map <span className="chart-unit">(mini-sectors)</span>
        </h3>
        <ul className="chart-legend">
          <li>
            <span
              className="legend-swatch legend-swatch-first"
              aria-hidden="true"
            />
            {first.code} faster ({counts.first})
          </li>
          <li>
            <span
              className="legend-swatch legend-swatch-second"
              aria-hidden="true"
            />
            {second.code} faster ({counts.second})
          </li>
          <li>
            <span
              className="legend-swatch legend-swatch-neutral"
              aria-hidden="true"
            />
            Level ({counts.level})
          </li>
        </ul>
      </figcaption>

      <div className="chart-frame" dir="ltr">
        <svg
          className="chart-svg track-svg"
          viewBox={`0 0 ${trackMap.width} ${trackMap.height}`}
          role="img"
          aria-labelledby="track-map-title track-map-desc"
          onPointerMove={trackScrubHandler(trackMap.points, onScrub)}
          onPointerDown={(event) => {
            capturePointer(event);
            trackScrubHandler(trackMap.points, onScrub)(event);
          }}
        >
          <desc id="track-map-desc">
            Circuit outline coloured by mini-sector: {counts.first} sectors{" "}
            {first.code} was faster, {counts.second} sectors {second.code} was
            faster, and {counts.level} sectors were level. A mini-sector data
            table follows the map.
          </desc>

          {trackMap.segments.map((segment, index) => {
            const baseClass =
              segment.winner === null
                ? "track-sector track-sector-neutral"
                : segment.winner === firstKey
                  ? "track-sector track-sector-first"
                  : "track-sector track-sector-second";

            return (
              <path
                key={`${segment.start}-${segment.end}`}
                className={
                  index === activeSectorIndex
                    ? `${baseClass} track-sector-active`
                    : baseClass
                }
                d={segment.path}
                strokeOpacity={
                  segment.winner === null
                    ? 0.85
                    : 0.45 + 0.55 * (segment.gap / maxGap)
                }
              />
            );
          })}

          <circle
            className="track-start"
            cx={startPoint.x}
            cy={startPoint.y}
            r={5}
            aria-hidden="true"
          />
          <text
            className="chart-tick"
            x={startPoint.x + 10}
            y={startPoint.y + 5}
          >
            Start / finish
          </text>

          {scrubPoint !== null ? (
            <circle
              className="track-marker"
              cx={scrubPoint.x}
              cy={scrubPoint.y}
              r={7}
              aria-hidden="true"
            />
          ) : null}
        </svg>
      </div>

      <details className="chart-data">
        <summary>View mini-sector data table</summary>
        <div className="table-wrap">
          <table>
            <caption>
              Mini-sectors by distance. Faster driver is named in words; the
              gap is in seconds.
            </caption>
            <thead>
              <tr>
                <th scope="col">Sector</th>
                <th scope="col">Distance (m)</th>
                <th scope="col">Faster</th>
                <th scope="col">Gap (s)</th>
              </tr>
            </thead>
            <tbody>
              {duel.miniSectors.map((sector, index) => (
                <tr key={`${sector.start}-${sector.end}`}>
                  <td>{index + 1}</td>
                  <td>
                    {Math.round(sector.start)}–{Math.round(sector.end)}
                  </td>
                  <td>
                    {sector.winner === null
                      ? "Level"
                      : duel.drivers[sector.winner].code}
                  </td>
                  <td>{sector.gap.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function DeltaChart({
  duel,
  firstKey,
  secondKey,
  distance,
  scrubIndex,
  onScrub,
}: {
  duel: Duel;
  firstKey: Side;
  secondKey: Side;
  distance: number[];
  scrubIndex: number | null;
  onScrub: (index: number) => void;
}) {
  const first = duel.drivers[firstKey];
  const second = duel.drivers[secondKey];
  // Pipeline delta is timeB - timeA. Display it relative to the chosen order
  // so a positive value always means "first driver ahead" after a swap.
  const displayDelta = duel.delta.map((value) =>
    firstKey === "A" ? value : -value,
  );
  const domain = symmetricDomain(displayDelta);
  const yTicks = axisTicks(domain, 5);
  const xTicks = axisTicks(
    { min: distance[0], max: distance[distance.length - 1] },
    5,
  );
  const path = buildPolyline(distance, displayDelta, domain);
  const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
  const firstDistance = distance[0];
  const lastDistance = distance[distance.length - 1];
  const xPosition = (value: number) =>
    CHART_PADDING.left +
    (lastDistance === firstDistance
      ? 0.5
      : (value - firstDistance) / (lastDistance - firstDistance)) * plotWidth;
  const yPosition = (value: number) =>
    CHART_PADDING.top +
    (1 - (value - domain.min) / (domain.max - domain.min)) * plotHeight;
  const rows = sampleIndices(distance.length, 40);
  const id = "chart-delta";

  return (
    <figure className="chart-card" aria-labelledby={`${id}-title`}>
      <figcaption className="chart-heading">
        <h3 id={`${id}-title`}>
          Delta <span className="chart-unit">(seconds)</span>
        </h3>
        <ul className="chart-legend">
          <li>
            Positive = {first.code} ahead
          </li>
          <li>Negative = {second.code} ahead</li>
        </ul>
      </figcaption>

      <div className="chart-frame" dir="ltr">
        <svg
          className="chart-svg"
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-labelledby={`${id}-title ${id}-desc`}
          onPointerMove={scrubHandler(distance, onScrub)}
          onPointerDown={(event) => {
            capturePointer(event);
            scrubHandler(distance, onScrub)(event);
          }}
        >
          <desc id={`${id}-desc`}>
            Cumulative time delta for {first.code} relative to {second.code}
            over {Math.round(firstDistance)} to {Math.round(lastDistance)}{" "}
            metres. Positive values mean {first.code} is ahead. A sampled data
            table follows the chart.
          </desc>

          {yTicks.map((tick) => {
            const y = yPosition(tick);

            return (
              <g key={`y-${tick}`}>
                <line
                  className="chart-grid"
                  x1={CHART_PADDING.left}
                  x2={CHART_WIDTH - CHART_PADDING.right}
                  y1={y}
                  y2={y}
                />
                <text
                  className="chart-tick"
                  x={CHART_PADDING.left - 8}
                  y={y + 5}
                  textAnchor="end"
                >
                  {formatDelta(tick).replace(" s", "")}
                </text>
              </g>
            );
          })}

          {xTicks.map((tick) => {
            const x = xPosition(tick);

            return (
              <g key={`x-${tick}`}>
                <line
                  className="chart-grid chart-grid-vertical"
                  x1={x}
                  x2={x}
                  y1={CHART_PADDING.top}
                  y2={CHART_HEIGHT - CHART_PADDING.bottom}
                />
                <text
                  className="chart-tick"
                  x={x}
                  y={CHART_HEIGHT - CHART_PADDING.bottom + 18}
                  textAnchor="middle"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          <line
            className="chart-delta-zero"
            x1={CHART_PADDING.left}
            x2={CHART_WIDTH - CHART_PADDING.right}
            y1={yPosition(0)}
            y2={yPosition(0)}
          />
          <text
            className="chart-axis-label"
            x={CHART_WIDTH - CHART_PADDING.right}
            y={CHART_HEIGHT - 6}
            textAnchor="end"
          >
            distance (m)
          </text>

          <path className="chart-line chart-line-delta" d={path} />

          {scrubIndex !== null ? (
            <g aria-hidden="true">
              <line
                className="chart-cursor"
                x1={xPosition(distance[scrubIndex])}
                x2={xPosition(distance[scrubIndex])}
                y1={CHART_PADDING.top}
                y2={CHART_HEIGHT - CHART_PADDING.bottom}
              />
              <circle
                className="chart-marker chart-marker-first"
                cx={xPosition(distance[scrubIndex])}
                cy={yPosition(displayDelta[scrubIndex])}
                r={4}
              />
            </g>
          ) : null}
        </svg>
      </div>

      <details className="chart-data">
        <summary>View delta data table</summary>
        <div className="table-wrap">
          <table>
            <caption>
              Delta by distance. Positive means {first.code} is ahead of{" "}
              {second.code}; negative means {second.code} is ahead. Sampled{" "}
              {rows.length} of {distance.length} points.
            </caption>
            <thead>
              <tr>
                <th scope="col">Distance (m)</th>
                <th scope="col">Delta (s)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((index) => (
                <tr key={index}>
                  <td>{Math.round(distance[index])}</td>
                  <td>{formatDelta(displayDelta[index])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function OfficialSectors({
  duel,
  firstKey,
  secondKey,
}: {
  duel: Duel;
  firstKey: Side;
  secondKey: Side;
}) {
  const orderedKeys: Side[] = [firstKey, secondKey];

  return (
    <section className="chart-card" aria-labelledby="official-sectors-title">
      <div className="chart-heading">
        <h3 id="official-sectors-title">Official sector times</h3>
      </div>
      <div className="table-wrap data-table">
        <table>
          <caption>
            Official S1, S2, and S3 times from the lap-time source. Totals
            match the lap times shown above.
          </caption>
          <thead>
            <tr>
              <th scope="col">Driver</th>
              <th scope="col">S1 (s)</th>
              <th scope="col">S2 (s)</th>
              <th scope="col">S3 (s)</th>
              <th scope="col">Lap total</th>
            </tr>
          </thead>
          <tbody>
            {orderedKeys.map((key) => {
              const driver = duel.drivers[key];
              const [s1, s2, s3] = duel.officialSectors[key];

              return (
                <tr key={key}>
                  <th scope="row">{driver.code}</th>
                  <td>{s1.toFixed(3)}</td>
                  <td>{s2.toFixed(3)}</td>
                  <td>{s3.toFixed(3)}</td>
                  <td>{formatLapTime(driver.lapTime)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function Comparison({
  duel,
  drivers,
  sessionLabel,
}: {
  duel: Duel;
  drivers: string[];
  sessionLabel: string;
}) {
  const options = [...new Set(drivers)];
  const [firstCode, setFirstCode] = useState(
    options[0] ?? duel.drivers.A.code,
  );
  const [secondCode, setSecondCode] = useState(
    options[1] ?? duel.drivers.B.code,
  );
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);

  const firstKey: Side = duel.drivers.A.code === firstCode ? "A" : "B";
  const secondKey: Side = firstKey === "A" ? "B" : "A";
  const first = duel.drivers[firstKey];
  const second = duel.drivers[secondKey];
  const gap = Math.abs(first.lapTime - second.lapTime);
  const faster =
    first.lapTime === second.lapTime
      ? null
      : first.lapTime < second.lapTime
        ? first
        : second;

  function chooseFirst(code: string) {
    if (code === secondCode) {
      setSecondCode(firstCode);
    }

    setFirstCode(code);
  }

  function chooseSecond(code: string) {
    if (code === firstCode) {
      setFirstCode(secondCode);
    }

    setSecondCode(code);
  }

  function swapDrivers() {
    setFirstCode(secondCode);
    setSecondCode(firstCode);
  }

  const effectiveIndex = scrubIndex ?? 0;
  const effectiveDistance = duel.distance[effectiveIndex];
  const effectiveDelta =
    firstKey === "A"
      ? duel.delta[effectiveIndex]
      : -duel.delta[effectiveIndex];
  const deltaStanding =
    effectiveDelta > 0.0005
      ? `${first.code} ahead by ${formatDelta(effectiveDelta)}`
      : effectiveDelta < -0.0005
        ? `${second.code} ahead by ${formatDelta(-effectiveDelta)}`
        : "drivers level";
  const activeSectorIndex = sectorIndexAtDistance(
    duel.miniSectors,
    effectiveDistance,
  );
  const activeSector =
    activeSectorIndex >= 0 ? duel.miniSectors[activeSectorIndex] : null;
  const activeSectorText =
    activeSector === null
      ? "outside the measured sectors"
      : activeSector.winner === null
        ? `mini-sector ${activeSectorIndex + 1} of ${duel.miniSectors.length} is level (gap ${activeSector.gap.toFixed(3)} s)`
        : `mini-sector ${activeSectorIndex + 1} of ${duel.miniSectors.length}: ${duel.drivers[activeSector.winner].code} faster by ${activeSector.gap.toFixed(3)} s`;

  return (
    <article className="comparison" aria-labelledby="comparison-title">
      <p className="section-kicker">{sessionLabel}</p>
      <h1 id="comparison-title">
        {first.code} <span className="versus">vs</span> {second.code}
      </h1>
      <p className="comparison-summary">
        Fastest valid laps, compared over the shared telemetry distance.
        {faster ? (
          <>
            {" "}
            <strong>{faster.code}</strong> is {gap.toFixed(3)} s faster on the
            official lap time.
          </>
        ) : (
          " The official lap times are level."
        )}
      </p>
      <p className="sr-only" aria-live="polite">
        Showing {first.code} first and {second.code} second.
        {faster
          ? ` ${faster.code} is ${gap.toFixed(3)} seconds faster on the official lap time.`
          : " The official lap times are level."}
      </p>

      <div className="driver-grid">
        {[first, second].map((driver, position) => (
          <section
            className="driver-card"
            key={`${driver.code}-${position}`}
            aria-label={`${driver.code} lap details`}
          >
            <p className="driver-code">
              {driver.code}
              <span className="driver-position">
                {position === 0 ? "first" : "second"}
              </span>
            </p>
            <p className="driver-team">{driver.team ?? "Team unknown"}</p>
            <p className="driver-lap">
              {driver.qualifyingSegment} lap {driver.lap} ·{" "}
              {driver.compound ?? "compound unknown"}
            </p>
            <p className="lap-time">{formatLapTime(driver.lapTime)}</p>
          </section>
        ))}
      </div>

      <div className="picker">
        <div className="picker-field">
          <label htmlFor="first-driver">First driver</label>
          <select
            id="first-driver"
            value={firstCode}
            aria-describedby="picker-hint"
            onChange={(event) => chooseFirst(event.target.value)}
          >
            {options.map((code) => (
              <option value={code} key={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
        <div className="picker-field">
          <label htmlFor="second-driver">Second driver</label>
          <select
            id="second-driver"
            value={secondCode}
            aria-describedby="picker-hint"
            onChange={(event) => chooseSecond(event.target.value)}
          >
            {options.map((code) => (
              <option value={code} key={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
        <button className="swap-button" type="button" onClick={swapDrivers}>
          Swap drivers
        </button>
      </div>
      <p className="picker-hint" id="picker-hint">
        Choosing the same driver on both sides swaps their positions.
      </p>

      <div className="scrubber">
        <label htmlFor="lap-scrub">Position along the lap</label>
        <input
          id="lap-scrub"
          type="range"
          min={0}
          max={duel.distance.length - 1}
          step={1}
          value={effectiveIndex}
          aria-valuetext={`${Math.round(effectiveDistance)} metres, delta ${formatDelta(effectiveDelta)}`}
          onChange={(event) => setScrubIndex(Number(event.target.value))}
        />
        <p className="scrub-readout">
          At {Math.round(effectiveDistance)} m the delta is{" "}
          {formatDelta(effectiveDelta)} ({deltaStanding}); {activeSectorText}.
          Move the slider, or hover or drag on the map and charts, to move the
          shared marker.
        </p>
      </div>

      <div className="chart-stack">
        <TrackMap
          duel={duel}
          firstKey={firstKey}
          secondKey={secondKey}
          scrubIndex={scrubIndex}
          onScrub={setScrubIndex}
        />
        <DeltaChart
          duel={duel}
          firstKey={firstKey}
          secondKey={secondKey}
          distance={duel.distance}
          scrubIndex={scrubIndex}
          onScrub={setScrubIndex}
        />
        <OfficialSectors
          duel={duel}
          firstKey={firstKey}
          secondKey={secondKey}
        />
        {channelSpecs.map((spec) => (
          <LineChart
            key={spec.key}
            spec={spec}
            duel={duel}
            firstKey={firstKey}
            secondKey={secondKey}
            distance={duel.distance}
            scrubIndex={scrubIndex}
            onScrub={setScrubIndex}
          />
        ))}
      </div>
    </article>
  );
}
