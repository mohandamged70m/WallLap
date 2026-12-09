import { describe, expect, it } from "vitest";
import {
  lapTimesSchema,
  selectBestLap,
  telemetrySchema,
} from "../src/source.js";

describe("selectBestLap", () => {
  it("chooses the fastest valid lap across qualifying segments", () => {
    const best = selectBestLap({
      time: [69.9, 69.8, 69.7, 69.6, 69.5, 70, 69.4],
      lap: [1, 2, 3, 4, 5, 6, 7],
      compound: ["SOFT", "SOFT", "SOFT", "SOFT", "SOFT", "SOFT", "SOFT"],
      del: [true, false, false, false, false, false, false],
      pin: ["None", 3000, "None", "None", "None", "None", "None"],
      pout: ["None", "None", 100, "None", "None", "None", "None"],
      iacc: [true, true, true, false, true, true, true],
      qs: ["Q1", "Q1", "Q2", "Q2", "None", "Q1", "Q3"],
    });

    expect(best).toEqual({
      time: 69.4,
      lap: 7,
      qualifyingSegment: "Q3",
      compound: "SOFT",
    });
  });

  it("returns null when no lap meets the validity rules", () => {
    const best = selectBestLap({
      time: [70.1],
      lap: [1],
      compound: ["SOFT"],
      del: [false],
      pin: ["None"],
      pout: ["None"],
      iacc: [false],
      qs: ["Q1"],
    });

    expect(best).toBeNull();
  });

  it("rejects source arrays with different lengths", () => {
    const result = lapTimesSchema.safeParse({
      time: [70.1],
      lap: [],
      compound: ["SOFT"],
      del: [false],
      pin: ["None"],
      pout: ["None"],
      iacc: [true],
      qs: ["Q1"],
    });

    expect(result.success).toBe(false);
  });

  it("rejects telemetry channels with different sample counts", () => {
    const result = telemetrySchema.safeParse({
      tel: {
        time: [0, 1],
        speed: [100],
        throttle: [50, 100],
        brake: [0, 1],
        gear: [2, 3],
        distance: [0, 5],
        x: [0, 1],
        y: [0, 1],
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects telemetry distance values that are not increasing", () => {
    const result = telemetrySchema.safeParse({
      tel: {
        time: [0, 1],
        speed: [100, 110],
        throttle: [50, 100],
        brake: [0, 1],
        gear: [2, 3],
        distance: [5, 5],
        x: [0, 1],
        y: [0, 1],
      },
    });

    expect(result.success).toBe(false);
  });
});
