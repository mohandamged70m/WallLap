import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { Comparison } from "../components/comparison";
import { parseDuel, type Duel } from "../lib/contract";

const duelPath = fileURLToPath(
  new URL("../../data/2024/monaco/duel/NOR-VER-Q.json", import.meta.url),
);

let duel: Duel;
let markup: string;

beforeAll(async () => {
  duel = parseDuel(JSON.parse(await readFile(duelPath, "utf8")));
  markup = renderToStaticMarkup(
    createElement(Comparison, {
      duel,
      drivers: ["NOR", "VER"],
      sessionLabel: "2024 Monaco Grand Prix · Qualifying",
    }),
  );
});

describe("comparison view", () => {
  it("shows both drivers, their laps, and the official gap", () => {
    expect(markup).toContain("NOR");
    expect(markup).toContain("VER");
    expect(markup).toContain("1:10.542");
    expect(markup).toContain("1:10.567");
    expect(markup).toContain("0.025 s faster");
    expect(markup).toContain("2024 Monaco Grand Prix · Qualifying");
  });

  it("renders the four telemetry charts with a text alternative", () => {
    expect(markup.match(/class="chart-card"/g)).toHaveLength(4);
    expect(markup).toContain("Speed");
    expect(markup).toContain("Throttle");
    expect(markup).toContain("Brake");
    expect(markup).toContain("Gear");
    expect(markup).toContain("View speed data table");
    expect(markup).toContain("Sampled 40 of 657 points");
  });

  it("does not rely on color alone to identify a driver", () => {
    expect(markup).toContain("NOR (solid)");
    expect(markup).toContain("VER (dashed)");
  });

  it("keeps charts left-to-right", () => {
    expect(markup.match(/dir="ltr"/g)).toHaveLength(4);
  });

  it("exposes labelled keyboard controls", () => {
    expect(markup).toContain('for="first-driver"');
    expect(markup).toContain('for="second-driver"');
    expect(markup).toContain('id="first-driver"');
    expect(markup).toContain('id="second-driver"');
    expect(markup).toContain("Swap drivers");
  });

  it("respects the driver order supplied by the index", () => {
    const reversed = renderToStaticMarkup(
      createElement(Comparison, {
        duel,
        drivers: ["VER", "NOR"],
        sessionLabel: "2024 Monaco Grand Prix · Qualifying",
      }),
    );

    expect(reversed).toContain(
      '<h1 id="comparison-title">VER <span class="versus">vs</span> NOR</h1>',
    );
    expect(reversed.indexOf("1:10.567")).toBeLessThan(
      reversed.indexOf("1:10.542"),
    );
    expect(reversed).toContain("VER (solid)");
    expect(reversed).toContain("NOR (dashed)");
  });
});
