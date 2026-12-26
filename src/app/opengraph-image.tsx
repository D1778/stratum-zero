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
        background: "radial-gradient(ellipse at 80% 45%, #292856, #05091c 70%)",
        padding: 78,
        color: "#e6edf3",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 5, color: "#52ffcf" }}>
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
          STRATUM <span style={{ color: "#52ffcf", marginLeft: 18 }}>ZERO</span>
        </div>
        <div style={{ display: "flex", fontSize: 35, color: "#b1c5d0", marginTop: 14 }}>
          Descend. Decode. Demonstrate.
        </div>
      </div>
      <svg width="280" height="280" viewBox="0 0 64 64" fill="none">
        <path fill="#78BAFF" d="M30 6h4v10h-4z" />
        <path fill="#52FFCF" d="M27 1h10v8H27z" />
        <path fill="#C392FF" d="M0 24h9v14H0zm55 0h9v14h-9z" />
        <path fill="#91A8E6" d="M5 20h54v19l-6 5H11l-6-5z" />
        <path fill="#F5FBFF" d="M5 20l7-7h40l7 7v17l-6 6H11l-6-6z" />
        <path fill="#09112B" d="M10 24l5-5h34l5 5v12l-4 4H14l-4-4z" />
        <path fill="#52FFCF" d="M22 22l4 4-6 4 6 4-4 4-9-8zm20 0-4 4 6 4-6 4 4 4 9-8z" />
        <path fill="#F5FBFF" d="M33 22h5l-7 16h-5z" />
        <path fill="#52FFCF" d="M9 44l23 4 23-4v4l-23 4-23-4z" />
        <path fill="#78BAFF" d="M14 51l18 3 18-3v4l-18 3-18-3z" />
        <path fill="#C392FF" d="M22 58l10 2 10-2v4l-10 2-10-2z" />
      </svg>
    </div>,
    size,
  );
}
