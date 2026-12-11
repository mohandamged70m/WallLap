"use client";

import { useState } from "react";
import {
  axisTicks,
  buildPolyline,
  CHART_HEIGHT,
  CHART_PADDING,
  CHART_WIDTH,
  formatLapTime,
  formatTick,
  sampleIndices,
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

function LineChart({
  spec,
  duel,
  firstKey,
  secondKey,
  distance,
}: {
  spec: ChannelSpec;
  duel: Duel;
  firstKey: Side;
  secondKey: Side;
  distance: number[];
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

      <div className="chart-stack">
        {channelSpecs.map((spec) => (
          <LineChart
            key={spec.key}
            spec={spec}
            duel={duel}
            firstKey={firstKey}
            secondKey={secondKey}
            distance={duel.distance}
          />
        ))}
      </div>
    </article>
  );
}
