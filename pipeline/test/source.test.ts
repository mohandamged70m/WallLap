import { describe, expect, it } from "vitest";
import { selectBestLap } from "../src/source.js";

describe("selectBestLap", () => {
  it("chooses the fastest numeric lap that is not deleted", () => {
    const best = selectBestLap({
      time: [70.61, "None", 70.42, 70.35],
      lap: [25, 26, 27, 28],
      del: [false, false, true, false],
    });

    expect(best).toEqual({ time: 70.35, lap: 28 });
  });
});
