import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

export async function writeJsonAtomically(
  filePath: string,
  value: unknown,
): Promise<"written" | "unchanged"> {
  const serialized = JSON.stringify(value, null, 2);

  if (serialized === undefined) {
    throw new Error(`Cannot serialize JSON for ${filePath}.`);
  }

  const contents = `${serialized}\n`;

  try {
    if ((await readFile(filePath, "utf8")) === contents) {
      return "unchanged";
    }
  } catch (error) {
    if (!isMissingFileError(error)) {
      throw error;
    }
  }

  await mkdir(dirname(filePath), { recursive: true });

  const temporaryPath = `${filePath}.${randomUUID()}.tmp`;

  try {
    await writeFile(temporaryPath, contents, {
      encoding: "utf8",
      flag: "wx",
    });
    await rename(temporaryPath, filePath);
  } finally {
    await rm(temporaryPath, { force: true });
  }

  return "written";
}
