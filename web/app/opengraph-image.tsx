import { ImageResponse } from "next/og";

export const alt =
  "F1 Lap Duel — compare two drivers fastest valid laps with telemetry charts and a mini-sector track map";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#0a0a0c",
          color: "#f4f4f5",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 28,
            letterSpacing: "6px",
            color: "#ff3b30",
          }}
        >
          UNOFFICIAL FAN PROJECT
        </div>
        <div
          style={{
            fontSize: 110,
            fontWeight: 700,
            marginTop: 24,
            letterSpacing: "-2px",
          }}
        >
          F1 Lap Duel
        </div>
        <div
          style={{
            fontSize: 36,
            color: "#a8a8b0",
            marginTop: 24,
            maxWidth: 920,
            lineHeight: 1.35,
          }}
        >
          Compare the fastest valid laps of two drivers — speed, throttle,
          brake, gear, delta, and a mini-sector track map.
        </div>
        <div
          style={{
            fontSize: 28,
            color: "#ff3b30",
            marginTop: 48,
          }}
        >
          NOR vs VER · 2024 Monaco Grand Prix · Qualifying
        </div>
      </div>
    ),
    { ...size },
  );
}
