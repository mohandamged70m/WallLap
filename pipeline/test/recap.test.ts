import { describe, expect, it } from "vitest";
import { parseRecap } from "../src/contract.js";
import { generateRecap, validateRecap } from "../src/recap.js";
import type { RaceResults } from "../src/results.js";

function monacoLikeResults(): RaceResults {
  const base = {
    laps: 78,
    status: "Finished",
    fastestLap: null,
  };

  return {
    year: 2024,
    round: 8,
    eventName: "Monaco Grand Prix",
    circuitName: "Circuit de Monaco",
    date: "2024-05-26",
    results: [
      {
        ...base,
        position: 1,
        code: "LEC",
        driverName: "Charles Leclerc",
        constructorName: "Ferrari",
        grid: 1,
        points: 25,
        timeText: "2:23:15.554",
        gapSeconds: null,
      },
      {
        ...base,
        position: 2,
        code: "PIA",
        driverName: "Oscar Piastri",
        constructorName: "McLaren",
        grid: 2,
        points: 18,
        timeText: "+7.152",
        gapSeconds: 7.152,
      },
      {
        ...base,
        position: 3,
        code: "SAI",
        driverName: "Carlos Sainz Jr.",
        constructorName: "Ferrari",
        grid: 3,
        points: 15,
        timeText: "+7.585",
        gapSeconds: 7.585,
      },
      {
        ...base,
        position: 4,
        code: "NOR",
        driverName: "Lando Norris",
        constructorName: "McLaren",
        grid: 4,
        points: 12,
        timeText: "+8.650",
        gapSeconds: 8.65,
      },
      {
        ...base,
        position: 5,
        code: "RUS",
        driverName: "George Russell",
        constructorName: "Mercedes",
        grid: 5,
        points: 10,
        timeText: "+13.309",
        gapSeconds: 13.309,
      },
      {
        ...base,
        position: 6,
        code: "VER",
        driverName: "Max Verstappen",
        constructorName: "Red Bull",
        grid: 6,
        points: 8,
        timeText: "+13.853",
        gapSeconds: 13.853,
      },
      {
        ...base,
        position: 7,
        code: "HAM",
        driverName: "Lewis Hamilton",
        constructorName: "Mercedes",
        grid: 7,
        points: 7,
        timeText: "+14.908",
        gapSeconds: 14.908,
        fastestLap: { time: "1:14.165", lap: 63, rank: 1 },
      },
      {
        position: 8,
        code: "PER",
        driverName: "Sergio Pérez",
        constructorName: "Red Bull",
        grid: 16,
        laps: 0,
        status: "Retired",
        points: 0,
        timeText: null,
        gapSeconds: null,
        fastestLap: null,
      },
    ],
  };
}

describe("Arabic recap template", () => {
  it("builds three factual Arabic paragraphs from the facts", () => {
    const paragraphs = generateRecap(monacoLikeResults(), ["NOR", "VER"]);
    const [opening, focus, closing] = paragraphs;

    expect(paragraphs).toHaveLength(3);
    expect(opening).toContain("شارل لوكلير");
    expect(opening).toContain("فيراري");
    expect(opening).toContain("موناكو");
    expect(opening).toContain("7.152");
    expect(focus).toContain("لاندو نوريس");
    expect(focus).toContain("ماكس فيرستابن");
    expect(focus).toContain("12");
    expect(closing).toContain("لويس هاميلتون");
    expect(closing).toContain("1:14.165");
    expect(closing).toContain("سيرجيو بيريز");
    for (const paragraph of paragraphs) {
      expect(paragraph).not.toMatch(/[A-Za-z]/);
    }
  });

  it("rejects a recap with an unsupported number", () => {
    const results = monacoLikeResults();
    const paragraphs = generateRecap(results, ["NOR", "VER"]);
    const tampered = [
      paragraphs[0].replace("78", "79"),
      paragraphs[1],
      paragraphs[2],
    ];

    expect(() => validateRecap(tampered, results, ["NOR", "VER"])).toThrow(
      /unsupported number/,
    );
  });

  it("rejects a recap with a Latin driver code", () => {
    const results = monacoLikeResults();
    const paragraphs = generateRecap(results, ["NOR", "VER"]);
    const tampered = [
      paragraphs[0],
      paragraphs[1].replace("لاندو نوريس", "NOR"),
      paragraphs[2],
    ];

    expect(() => validateRecap(tampered, results, ["NOR", "VER"])).toThrow(
      /Latin name/,
    );
  });

  it("fails when a focus driver is missing from the classification", () => {
    expect(() =>
      generateRecap(monacoLikeResults(), ["NOR", "ZZZ"]),
    ).toThrow(/missing from the/);
  });

  it("validates against the recap contract", () => {
    const paragraphs = generateRecap(monacoLikeResults(), ["NOR", "VER"]);

    expect(() =>
      parseRecap({
        schemaVersion: 1,
        language: "ar",
        generator: "template",
        templateVersion: 1,
        eventName: "Monaco Grand Prix",
        paragraphs,
      }),
    ).not.toThrow();

    expect(() =>
      parseRecap({
        schemaVersion: 1,
        language: "ar",
        generator: "template",
        templateVersion: 1,
        eventName: "Monaco Grand Prix",
        paragraphs: paragraphs.slice(0, 2),
      }),
    ).toThrow(/Invalid recap JSON/);
  });
});
