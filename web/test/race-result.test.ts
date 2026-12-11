import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { RaceResult } from "../components/race-result";
import { parseRaceResult, parseRecap } from "../lib/contract";

const resultPath = fileURLToPath(
  new URL("../../data/2024/monaco/race/result.json", import.meta.url),
);
const recapPath = fileURLToPath(
  new URL("../../data/2024/monaco/race/recap_ar.json", import.meta.url),
);

let markup: string;

beforeAll(async () => {
  const result = parseRaceResult(
    JSON.parse(await readFile(resultPath, "utf8")),
  );
  const recap = parseRecap(JSON.parse(await readFile(recapPath, "utf8")));

  markup = renderToStaticMarkup(
    createElement(RaceResult, { result, recap }),
  );
});

describe("race result view", () => {
  it("renders the full classification with winner and retirements", () => {
    expect(markup).toContain("Charles Leclerc (LEC)");
    expect(markup).toContain("Final classification");
    expect(markup.match(/<th scope="row">/g)).toHaveLength(20);
    expect(markup).toContain("Sergio Pérez (PER)");
    expect(markup).toContain("Retired");
    expect(markup).toContain("2:23:15.554");
  });

  it("states the fastest lap in words and numbers", () => {
    expect(markup).toContain("Fastest lap:");
    expect(markup).toContain("Lewis Hamilton");
    expect(markup).toContain("1:14.165");
  });

  it("renders the Arabic recap in an RTL block", () => {
    expect(markup).toContain('dir="rtl"');
    expect(markup).toContain('lang="ar"');
    expect(markup).toContain("شارل لوكلير");
    expect(markup).toContain("template");
  });

  it("keeps the classification table left-to-right", () => {
    expect(markup).toContain('dir="ltr"');
  });
});
