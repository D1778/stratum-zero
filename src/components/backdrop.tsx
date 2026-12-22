// Mechanical shutters, etched traces and traveling light. All motion is CSS driven.
const ticks = Array.from({ length: 60 }, (_, i) => i * 6);
function Rotor({ side }: { side: "port" | "starboard" }) {
  return (
    <svg
      className={"rotor " + side}
      viewBox="-250 -250 500 500"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={"lens-" + side}>
          <stop stopColor="#C5FFFA" stopOpacity=".8" />
          <stop offset=".09" stopColor="#00E0B8" stopOpacity=".48" />
          <stop offset=".35" stopColor="#00E0B8" stopOpacity=".1" />
          <stop offset="1" stopColor="#00E0B8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="228" strokeDasharray="96 12 6 8" strokeOpacity=".35" />
      <circle r="214" strokeOpacity=".2" />
      <g className="orbit">
        {ticks.map((a) => (
          <path
            key={a}
            transform={"rotate(" + a + ")"}
            d={a % 30 === 0 ? "M0 -214v20" : "M0 -214v6"}
            strokeWidth={a % 30 === 0 ? 3 : 1}
          />
        ))}
        <circle r="182" strokeWidth="5" strokeDasharray="80 6 8 4 22 44" strokeOpacity=".48" />
        <path d="M0 -222a222 222 0 0 1 157 65" strokeWidth="3" />
        <circle cy="-222" r="5" fill="currentColor" />
      </g>
      <g className="orbit reverse">
        {ticks
          .filter((a) => a % 30 === 0)
          .map((a) => (
            <g key={a} transform={"rotate(" + a + ")"}>
              <path
                d="M-8 -169 35 -165 59 -127 25 -111 0 -142Z"
                fill="currentColor"
                fillOpacity=".075"
                strokeOpacity=".4"
              />
              <path d="M1 -158 28 -155 34 -145" strokeWidth="3" />
            </g>
          ))}
        <circle r="103" strokeDasharray="15 4 2 4" />
      </g>
      <circle r="90" strokeWidth="9" strokeOpacity=".13" />
      <circle r="76" strokeWidth="2" strokeOpacity=".45" />
      <circle r="92" className="pulse-lens" stroke="none" fill={"url(#lens-" + side + ")"} />
      <path d="M-42 0h27m30 0h27M0 -42v27m0 30v27" strokeWidth="2" />
      <path d="M0 -24 21 -12V12L0 24 -21 12V-12Z" strokeOpacity=".75" />
    </svg>
  );
}
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="aurora" />
      <div className="machine-grid" />
      <Rotor side="port" />
      <Rotor side="starboard" />
      <svg className="traces" viewBox="0 0 1440 880" preserveAspectRatio="none" fill="none">
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(1440 880) rotate(180)" : undefined}>
            {[0, 1, 2, 3, 4, 5].map((j) => {
              const x = 90 + j * 17,
                y = 158 + j * 12;
              const path = "M-5 " + y + "H" + x + "l74 -74h" + (160 + j * 4) + "l57 -57h120";
              return (
                <g key={j}>
                  <path d={path} stroke="currentColor" strokeOpacity=".16" />
                  {j % 2 === 0 && (
                    <path
                      className="signal"
                      d={path}
                      pathLength="100"
                      stroke="currentColor"
                      strokeWidth="2"
                      style={{ animationDelay: -j * 1.7 + "s" }}
                    />
                  )}
                  <circle cx={x} cy={y} r="3" fill="currentColor" opacity=".5" />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <div className="dust" />
      <div className="grain" />
    </div>
  );
}
