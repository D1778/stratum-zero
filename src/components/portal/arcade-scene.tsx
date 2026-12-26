import { levels } from "@/lib/game/levels";

const colors = ["var(--portal-cyan)", "var(--portal-blue)", "var(--portal-violet)"];
const stops = [67, 180, 293];

export function Runner() {
  return (
    <g className="sz-runner">
      <path
        fill="#142441"
        stroke="#071125"
        strokeWidth="3"
        d="M-17 -40h34v19h-4v15h-26v-15h-4z"
      />
      <path
        fill="#aabedb"
        d="M-19 -42h38v20h-38zM-10 -19h20v12h-20zM-14 -5h10v5h-10zM4 -5h10v5h-10z"
      />
      <path
        fill="#f1fbff"
        d="M-16 -46h30v4h-30zM-19 -42h35v15h-35zM-10 -19h17v9h-17zM-17 -17h5v9h-5zM12 -17h5v9h-5z"
      />
      <path fill="#08172d" d="M-12 -40h29v13h-29zM-3 -52h3v7h-3z" />
      <path fill="#42ffd2" d="M-6 -37h4v7h-4zM9 -37h4v7h-4zM-5 -55h7v5h-7zM-3 -16h6v4h-6z" />
      <path fill="#ff644f" d="M-14 -23h26v5h-26zM-14 -22h-10v-4h-9v6h7v4h12z" />
    </g>
  );
}

export function ArcadeScene() {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 220" className="sz-stage">
      <defs>
        <linearGradient id="sz-rock" x2="0" y2="1">
          <stop stopColor="#273360" />
          <stop offset="1" stopColor="#080e21" />
        </linearGradient>
        <radialGradient id="sz-halo">
          <stop stopColor="currentColor" stopOpacity=".38" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g shapeRendering="crispEdges">
        {levels.map(({ id, name }, i) => {
          const x = stops[i],
            y = 115 + i * 25;
          return (
            <g key={id} transform={`translate(${x} ${y})`} color={colors[i]}>
              <ellipse rx="65" ry="39" fill="url(#sz-halo)" />
              <path
                fill="url(#sz-rock)"
                d="M-42 0h84v15h-7v10h-8v8h-8v-6h-9v13h-8v8h-9v-13h-13v-9h-15v-8h-7z"
              />
              <path
                fill="currentColor"
                opacity=".35"
                d="M-42 1h84v7h-8v5h-7V8H8v14H3V9h-9v5h-6V7h-20v9h-5V8h-5z"
              />
              <path
                fill="currentColor"
                d="M-42 -3h84v5h-84zM-35 -9h4v6h-4zM-29 -13h3v10h-3zM31 -8h5v5h-5z"
              />
              <g
                className="sz-token"
                style={{ animationDelay: (i === 0 ? 0.36 : i === 1 ? 1.24 : 2.12) + "s" }}
              >
                <path
                  fill="#ffad32"
                  stroke="#fff097"
                  strokeWidth="2"
                  d="M-7 -45H7v4h4v16H7v4H-7v-4h-4v-16h4z"
                />
                <text y="-27" textAnchor="middle" fontSize="16" fontWeight="900" fill="#753304">
                  {i % 2}
                </text>
              </g>
              <text
                textAnchor="middle"
                fill="currentColor"
                y="22"
                fontSize="9"
                letterSpacing="1.3"
                fontWeight="700"
              >
                {name.toUpperCase()}
              </text>
            </g>
          );
        })}
        <Runner />
      </g>
    </svg>
  );
}
