const year = 2024;
const event = "Monaco Grand Prix";
const session = "Qualifying";

export const config = {
  year,
  event,
  session,
  eventSlug: "monaco",
  sessionCode: "Q",
  stepMeters: 5,
  miniSectorCount: 25,
  tieThresholdSeconds: 0.005,
  drivers: ["NOR", "VER"] as const,
};

const encodePathSegment = (segment: string | number) =>
  encodeURIComponent(String(segment));

export const sourceBaseUrl = [
  "https://raw.githubusercontent.com/TracingInsights",
  encodePathSegment(config.year),
  "main",
  encodePathSegment(config.event),
  encodePathSegment(config.session),
].join("/");
