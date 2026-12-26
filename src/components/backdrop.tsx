import { Runner } from "./portal/arcade-scene";

const colors = ["var(--portal-cyan)", "var(--portal-blue)", "var(--portal-violet)"];

// One shared path per skyline keeps the number of painted elements small.
function skyline(seed: number, height: number) {
  return Array.from({ length: 48 }, (_, i) => {
    const x = i * 30;
    const h = Math.round(
      (0.38 + 0.62 * Math.abs(Math.cos((i + seed) * 4.21))) *
        height *
        (0.38 + Math.abs(i - 24) / 36),
    );
    return `M${x} 300v-${h}h5v-6h6v-12h2v12h7v6h6V300Z`;
  }).join("");
}

const far = skyline(3, 224),
  near = skyline(8, 142);
function City() {
  return (
    <svg
      className="pixel-city"
      viewBox="0 0 1440 300"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
    >
      <defs>
        <pattern id="windows-sz" width="23" height="36" patternUnits="userSpaceOnUse">
          <path fill="#72eaff" d="M2 2h4v2H2zM9 2h4v2H9zM9 9h4v2H9zM2 28h4v2H2z" />
          <path fill="#c392ff" d="M2 16h13v2H2zM2 22h4v2H2z" />
        </pattern>
        <linearGradient id="city-sz" x2="0" y2="1">
          <stop stopColor="#26255b" />
          <stop offset="1" stopColor="#080d27" />
        </linearGradient>
      </defs>
      <path d={far} fill="url(#city-sz)" stroke="#655bc2" strokeOpacity=".42" />
      <path d={far} fill="url(#windows-sz)" opacity=".19" />
      <path d={near} fill="#080d23" stroke="#2e5188" strokeOpacity=".68" />
      <path d={near} fill="url(#windows-sz)" opacity=".42" />
    </svg>
  );
}

// Positions in viewport units, in the same order as the runner's landings.
const stops = [
  [8, 24],
  [29, 18],
  [50, 22],
  [71, 18],
  [92, 24],
  [94, 45],
  [91, 67],
  [88, 91],
  [63, 94],
  [37, 94],
  [12, 91],
  [9, 67],
  [6, 45],
];
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="pixel-sky" />
      <div className="pixel-moon" />
      <City />
      <div className="horizon">
        <div />
      </div>
      <div className="pixel-course">
        {stops.map(([x, y], i) => (
          <svg
            key={i}
            className="pixel-island"
            viewBox="0 0 120 84"
            style={{ left: x + "%", top: y + "%", color: colors[i % 3] }}
            shapeRendering="crispEdges"
          >
            <path fill="#0b1431" d="M3 45h114v12h-8v7H89v7H76v-5H54v13H43V69H30v-6H12v-7H3z" />
            <path
              fill="currentColor"
              opacity=".4"
              d="M3 46h114v6H99v7h-5v-7H70v12h-6V52H40v5h-7v-5H21v8h-5v-8H3z"
            />
            <path
              fill="currentColor"
              d="M3 42h114v5H3zM12 37h4v5h-4zM20 32h4v10h-4zM104 35h4v7h-4z"
            />
            <g className="pixel-coin">
              <path
                fill="#ffad32"
                stroke="#ffe59a"
                strokeWidth="2"
                d="M55 9h10v3h3v14h-3v3H55v-3h-3V12h3z"
              />
              <text
                fill="#653507"
                textAnchor="middle"
                x="60"
                y="24"
                fontWeight="bold"
                fontSize="14"
              >
                {i % 2}
              </text>
            </g>
          </svg>
        ))}
        <div className="pixel-run">
          <svg viewBox="-36 -58 72 58" shapeRendering="crispEdges">
            <Runner />
          </svg>
        </div>
      </div>
      <div className="pixel-shade" />
    </div>
  );
}
