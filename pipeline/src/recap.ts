import {
  arabicConstructorName,
  arabicDriverName,
  arabicEventName,
} from "./arabic-names.js";
import type { RaceResultEntry, RaceResults } from "./results.js";

/**
 * Facts-only Arabic recap generation.
 *
 * The recap is produced once in the pipeline from validated classification
 * facts. Generation is template-based (no model service): every sentence is
 * built from a fact, and `validateRecap` then rejects the output if any name
 * or number cannot be traced back to those facts.
 */

export const RECAP_TEMPLATE_VERSION = 1;

function entryByCode(results: RaceResults, code: string): RaceResultEntry {
  const entry = results.results.find((candidate) => candidate.code === code);

  if (entry === undefined) {
    throw new Error(
      `Driver ${code} is missing from the ${results.eventName} classification.`,
    );
  }

  return entry;
}

/**
 * Arabic count agreement for the shapes the template needs: singular with
 * "واحد", dual with "ان" (سائقان / مركزان), genitive plural after numerals
 * 3-10 (سائقين / مراكز), and singular tamyees from 11 up (16 سائقًا).
 */
function counted(singular: string, plural: string, count: number): string {
  if (count === 1) {
    return `${singular} واحد`;
  }

  if (count === 2) {
    return `${singular}ان`;
  }

  if (count >= 11) {
    return `${count} ${singular}ًا`;
  }

  return `${count} ${plural}`;
}

function pointsPhrase(points: number): string {
  if (points === 0) {
    return "دون أن يجمع أي نقطة";
  }

  if (!Number.isInteger(points)) {
    return `وجمع ${points} نقطة`;
  }

  return `وجمع ${counted("نقطة", "نقاط", points)}`;
}

function gapPhrase(diff: number): string {
  if (diff === 1) {
    return "بمركز واحد";
  }

  if (diff === 2) {
    return "بمركزين";
  }

  return `بفارق ${diff} مراكز`;
}

function positionChangePhrase(entry: RaceResultEntry): string {
  if (entry.grid === 0) {
    return "";
  }

  const diff = entry.grid - entry.position;

  if (diff === 0) {
    return "، محافظًا على مركزه عند خط النهاية";
  }

  const magnitude = Math.abs(diff);
  const count =
    magnitude === 1
      ? "مركزًا واحدًا"
      : magnitude === 2
        ? "مركزين"
        : `${magnitude} مراكز`;

  return diff > 0
    ? `، بعدما تقدّم ${count} مقارنة بمركز انطلاقه`
    : `، بعدما تراجع ${count} مقارنة بمركز انطلاقه`;
}

function formatPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : String(points);
}

function openingParagraph(results: RaceResults): string {
  const [winner, second, third, fourth, fifth] = results.results;
  const winnerName = arabicDriverName(winner.code);
  const constructorName = arabicConstructorName(winner.constructorName);
  const eventName = arabicEventName(results.eventName);
  const sentences: string[] = [];

  let opening =
    `فاز ${winnerName} (${constructorName}) بـ${eventName} عام ${results.year}، ` +
    `وأكمل السباق في ${winner.laps} لفة`;

  if (winner.grid === 1) {
    opening += " بعد انطلاقة من المركز الأول";
  }

  if (winner.timeText !== null) {
    opening += `، مسجلًا زمنًا إجماليًا قدره ${winner.timeText}`;
  }

  opening += ".";

  if (second !== undefined && third !== undefined) {
    let margin = `متفوقًا على ${arabicDriverName(second.code)}`;

    if (second.gapSeconds !== null) {
      margin += ` بفارق ${second.gapSeconds.toFixed(3)} ثانية`;
    }

    opening += ` جاء ذلك ${margin}، فيما جاء ${arabicDriverName(third.code)} ثالثًا.`;
  }

  sentences.push(opening);

  if (fourth !== undefined && fifth !== undefined) {
    sentences.push(
      `وجاء ${arabicDriverName(fourth.code)} رابعًا و${arabicDriverName(fifth.code)} خامسًا.`,
    );
  }

  return sentences.join(" ");
}

function focusParagraph(
  results: RaceResults,
  focusCodes: readonly string[],
): string {
  const entries = focusCodes.map((code) => entryByCode(results, code));
  const sentences = entries.map((entry) => {
    const name = arabicDriverName(entry.code);

    if (entry.status === "Retired") {
      return entry.grid === 0
        ? `${name} انطلق من منطقة الصيانة لكنه انسحب من السباق.`
        : `${name} انطلق من المركز ${entry.grid} لكنه انسحب من السباق.`;
    }

    const pointsClause = pointsPhrase(entry.points);

    return (
      `${name} ${entry.grid === 0 ? "انطلق من منطقة الصيانة" : `انطلق من المركز ${entry.grid}`}، ` +
      `وأنهى السباق في المركز ${entry.position}${positionChangePhrase(entry)}، ` +
      `وأكمل ${entry.laps} لفة ${pointsClause}.`
    );
  });

  if (entries.length === 2) {
    const [ahead, behind] =
      entries[0].position <= entries[1].position
        ? entries
        : [entries[1], entries[0]];
    const diff = behind.position - ahead.position;

    if (diff > 0) {
      sentences.push(
        `وجاء ${arabicDriverName(ahead.code)} متقدمًا على ${arabicDriverName(behind.code)} ${gapPhrase(diff)} في الترتيب النهائي.`,
      );
    }
  }

  return sentences.join(" ");
}

function closingParagraph(results: RaceResults): string {
  const winner = results.results[0];
  const sentences: string[] = [];
  const fastestHolder = results.results.find(
    (entry) => entry.fastestLap?.rank === 1,
  );

  if (fastestHolder?.fastestLap) {
    sentences.push(
      `وسجّل ${arabicDriverName(fastestHolder.code)} أسرع لفة في السباق بزمن ${fastestHolder.fastestLap.time} في اللفة ${fastestHolder.fastestLap.lap}.`,
    );
  }

  const classified = results.results.filter(
    (entry) => entry.status !== "Retired",
  );
  const lapped = classified.filter((entry) => entry.laps < winner.laps);
  const retired = results.results.filter(
    (entry) => entry.status === "Retired",
  );

  sentences.push(
    `ووصل ${counted("سائق", "سائقين", classified.length)} إلى خط النهاية، وكان ${counted("سائق", "سائقين", lapped.length)} منهم قد أكمل السباق بفارق لفة واحدة على الأقل عن الفائز.`,
  );

  if (retired.length > 0) {
    const names = retired
      .map((entry) => arabicDriverName(entry.code))
      .join("، ");

    sentences.push(
      `وانسحب ${counted("سائق", "سائقين", retired.length)}، وهم: ${names}.`,
    );
  }

  const lastClassified = [...results.results]
    .reverse()
    .find((entry) => entry.status !== "Retired");

  if (lastClassified !== undefined) {
    sentences.push(
      `وكان آخر السائقين المصنّفين ${arabicDriverName(lastClassified.code)} في المركز ${lastClassified.position} بعدما أكمل ${lastClassified.laps} لفة.`,
    );
  }

  return sentences.join(" ");
}

function allowedNumbers(
  results: RaceResults,
  focusCodes: readonly string[],
): Set<string> {
  const allowed = new Set<string>([String(results.year)]);
  let retiredCount = 0;
  let lappedCount = 0;
  let classifiedCount = 0;

  for (const entry of results.results) {
    allowed.add(String(entry.position));
    allowed.add(String(entry.laps));
    allowed.add(formatPoints(entry.points));

    if (entry.grid > 0) {
      allowed.add(String(entry.grid));
      allowed.add(String(Math.abs(entry.grid - entry.position)));
    }

    if (entry.gapSeconds !== null) {
      allowed.add(entry.gapSeconds.toFixed(3));
    }

    if (entry.timeText !== null) {
      allowed.add(entry.timeText);
    }

    if (entry.fastestLap !== null) {
      allowed.add(entry.fastestLap.time);
      allowed.add(String(entry.fastestLap.lap));
    }

    if (entry.status === "Retired") {
      retiredCount += 1;
    } else {
      classifiedCount += 1;

      if (entry.laps < results.results[0].laps) {
        lappedCount += 1;
      }
    }
  }

  allowed.add(String(retiredCount));
  allowed.add(String(lappedCount));
  allowed.add(String(classifiedCount));

  const focusEntries = results.results.filter((entry) =>
    focusCodes.includes(entry.code),
  );

  for (const left of focusEntries) {
    for (const right of focusEntries) {
      allowed.add(String(Math.abs(left.position - right.position)));
    }
  }

  return allowed;
}

/**
 * Reject a recap that mentions a Latin name, a number that is not in the
 * facts, or that omits a required winner/focus-driver mention.
 */
export function validateRecap(
  paragraphs: readonly string[],
  results: RaceResults,
  focusCodes: readonly string[],
): void {
  if (paragraphs.length !== 3 || paragraphs.some((p) => p.trim() === "")) {
    throw new Error("Recap must contain exactly three non-empty paragraphs.");
  }

  const allowed = allowedNumbers(results, focusCodes);

  for (const [index, paragraph] of paragraphs.entries()) {
    if (/[A-Za-z]/.test(paragraph)) {
      throw new Error(
        `Recap paragraph ${index + 1} contains a Latin name; Arabic dictionary names are required.`,
      );
    }

    for (const rawToken of paragraph.match(/[0-9][0-9.:]*/g) ?? []) {
      // Sentence punctuation can attach to the final number ("…15.554.").
      const token = rawToken.replace(/[.:]+$/, "");

      if (!allowed.has(token)) {
        throw new Error(
          `Recap paragraph ${index + 1} mentions unsupported number "${token}".`,
        );
      }
    }
  }

  const winner = results.results[0];

  if (!paragraphs[0].includes(arabicDriverName(winner.code))) {
    throw new Error("Recap opening paragraph must name the race winner.");
  }

  for (const code of focusCodes) {
    if (!paragraphs[1].includes(arabicDriverName(code))) {
      throw new Error(
        `Recap focus paragraph must name ${code} using its Arabic dictionary name.`,
      );
    }
  }
}

/** Build and validate the three-paragraph Arabic race recap. */
export function generateRecap(
  results: RaceResults,
  focusCodes: readonly string[],
): string[] {
  const paragraphs = [
    openingParagraph(results),
    focusParagraph(results, focusCodes),
    closingParagraph(results),
  ];

  validateRecap(paragraphs, results, focusCodes);

  return paragraphs;
}
