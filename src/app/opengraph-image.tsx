import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const alt = "Stratum Zero — Descend. Decode. Demonstrate.";
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "radial-gradient(ellipse at 80% 45%, #073e48, #050709 70%)",
        padding: 78,
        color: "#e6edf3",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 5, color: "#00e0b8" }}>
          CODING &amp; TECH QUIZ
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 86,
            fontWeight: 700,
            marginTop: 18,
            letterSpacing: -4,
          }}
        >
          STRATUM <span style={{ color: "#00e0b8", marginLeft: 18 }}>ZERO</span>
        </div>
        <div style={{ display: "flex", fontSize: 35, color: "#b1c5d0", marginTop: 14 }}>
          Descend. Decode. Demonstrate.
        </div>
      </div>
      <svg viewBox="0 0 64 64" width="280" height="280" fill="none">
        <path stroke="#00e0b8" strokeWidth="6" d="M32 6 55 19v26L32 58 9 45V19Z" />
        <path stroke="#0096ff" strokeWidth="6" d="M9 45 32 58 55 45V19" />
        <path
          fill="#00e0b8"
          d="M20 24.5 32 18l12 6.5v3L30 36h14v3.5L32 46l-12-6.5v-3L34 28H20Z"
        />
      </svg>
    </div>,
    size,
  );
}
