import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { writeJsonAtomically } from "../src/storage.js";

describe("writeJsonAtomically", () => {
  it(
    "writes, replaces, and skips unchanged JSON without leaving temp files",
    async () => {
      const temporaryDirectory = await mkdtemp(
        join(tmpdir(), "f1-lap-duel-"),
      );

      try {
        const filePath = join(temporaryDirectory, "duel.json");

        await expect(writeJsonAtomically(filePath, { value: 1 })).resolves.toBe(
          "written",
        );
        await expect(writeJsonAtomically(filePath, { value: 1 })).resolves.toBe(
          "unchanged",
        );
        await expect(writeJsonAtomically(filePath, { value: 2 })).resolves.toBe(
          "written",
        );
        await expect(readFile(filePath, "utf8")).resolves.toBe(
          '{\n  "value": 2\n}\n',
        );
        await expect(readdir(temporaryDirectory)).resolves.toEqual([
          "duel.json",
        ]);
      } finally {
        await rm(temporaryDirectory, { recursive: true, force: true });
      }
    },
  );
});
