/**
 * Fixed Arabic name dictionary for drivers, constructors, and events.
 *
 * The recap generator must use only these spellings. A missing entry is a
 * hard error: the pipeline fails loudly instead of inventing a transliteration
 * that nobody reviewed.
 */

export const arabicDriverNames: Record<string, string> = {
  ALO: "فرناندو ألونسو",
  ALB: "أليكس ألبون",
  BOT: "فالتيري بوتاس",
  GAS: "بيير غاسلي",
  HAM: "لويس هاميلتون",
  HUL: "نيكو هولكنبرغ",
  LEC: "شارل لوكلير",
  MAG: "كيفن ماغنوسن",
  NOR: "لاندو نوريس",
  OCO: "إستيبان أوكون",
  PER: "سيرجيو بيريز",
  PIA: "أوسكار بياستري",
  RIC: "دانيال ريكاردو",
  RUS: "جورج راسل",
  SAI: "كارلوس ساينز",
  SAR: "لوغان سارجنت",
  STR: "لانس سترول",
  TSU: "يوكي تسونودا",
  VER: "ماكس فيرستابن",
  ZHO: "جو غوانيو",
};

export const arabicConstructorNames: Record<string, string> = {
  "Alpine F1 Team": "ألبين",
  "Aston Martin": "أستون مارتن",
  Ferrari: "فيراري",
  "Haas F1 Team": "هاس",
  McLaren: "ماكلارين",
  Mercedes: "مرسيدس",
  "RB F1 Team": "راسينغ بولز",
  "Red Bull": "ريد بول",
  Sauber: "ساوبر",
  Williams: "ويليامز",
};

export const arabicEventNames: Record<string, string> = {
  "Monaco Grand Prix": "جائزة موناكو الكبرى",
};

function lookup(
  dictionary: Record<string, string>,
  key: string,
  kind: string,
): string {
  const value = dictionary[key];

  if (value === undefined) {
    throw new Error(
      `Missing Arabic name for ${kind} "${key}". Add it to the dictionary in pipeline/src/arabic-names.ts.`,
    );
  }

  return value;
}

export function arabicDriverName(code: string): string {
  return lookup(arabicDriverNames, code, "driver");
}

export function arabicConstructorName(name: string): string {
  return lookup(arabicConstructorNames, name, "constructor");
}

export function arabicEventName(raceName: string): string {
  return lookup(arabicEventNames, raceName, "event");
}
