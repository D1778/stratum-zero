// Batch the static tick marks into two paths rather than 120 separate SVG nodes.
function ticks(step: number, length: number) {
  return Array.from({ length: 60 / step }, (_, i) => {
    const angle = (i * step * Math.PI) / 30;
    const point = (r: number) =>
      (r * Math.sin(angle)).toFixed(2) + " " + (-r * Math.cos(angle)).toFixed(2);
    return "M" + point(214) + "L" + point(214 - length);
  }).join("");
}
const smallTicks = ticks(1, 6),
  majorTicks = ticks(5, 20);
function Iris({ side }: { side: string }) {
  const id = "optics-" + side;
  return (
    <>
      <defs>
        <linearGradient id={id + "-metal"} x1="0" y1="0" x2=".85" y2="1">
          <stop stopColor="#668694" />
          <stop offset=".28" stopColor="#253c48" />
          <stop offset=".66" stopColor="#0a151d" />
          <stop offset="1" stopColor="#476372" />
        </linearGradient>
        <radialGradient id={id + "-glass"} cx=".43" cy=".4">
          <stop stopColor="#fff" />
          <stop offset=".08" stopColor="#b3fff8" />
          <stop offset=".24" stopColor="currentColor" />
          <stop offset=".55" stopColor="#043440" />
          <stop offset=".87" stopColor="#03090e" />
          <stop offset="1" stopColor="currentColor" />
        </radialGradient>
        <path
          id={id + "-blade"}
          d="M-9 -86L33 -80L49 -52L12 -18L-15 -23L8 -53Z"
          fill={"url(#" + id + "-metal)"}
          stroke="#020a10"
          strokeWidth="2"
        />
        <path
          id={id + "-brace"}
          d="M-12 -202L10 -202L23 -184L15 -163H-15L-23 -184Z"
          fill={"url(#" + id + "-metal)"}
          stroke="#627d8a"
          strokeWidth=".65"
        />
      </defs>
      <circle r="94" fill="#04090e" strokeWidth="4" stroke="#3b5361" />
      <g className="aperture">
        {Array.from({ length: 12 }, (_, i) => (
          <use key={i} href={"#" + id + "-blade"} transform={"rotate(" + i * 30 + ")"} />
        ))}
      </g>
      <defs>
        <g id={id + "-arm"}>
          <use href={"#" + id + "-brace"} />
          <circle cy="-184" r="6" fill="#041019" stroke="#506570" />
          <path d="M-5 -173H5" strokeWidth="2" />
          <path d="M-9 -116h18l-4 8H-5Z" fill="currentColor" stroke="none" />
        </g>
      </defs>
      {Array.from({ length: 6 }, (_, i) => (
        <use key={i} transform={"rotate(" + i * 60 + ")"} href={"#" + id + "-arm"} />
      ))}
      <circle r="87" strokeWidth="2" strokeDasharray="30 15.55" />
      <circle r="34" fill="#030b11" stroke="#7e9aaa" strokeWidth="3" />
      <g className="optic">
        <circle r="26" fill={"url(#" + id + "-glass)"} strokeWidth="1.6" />
        <path d="M-16 -10Q-7 -23 8 -17" stroke="#ecffff" strokeWidth="2" opacity=".76" />
        <circle r="12" stroke="#defbff" strokeWidth=".8" />
      </g>
      <g className="sweep">
        <path
          d="M38 0L164 0A164 164 0 0 0 142 -82L33 -19Z"
          fill="currentColor"
          fillOpacity=".075"
          stroke="none"
        />
        <path d="M38 0H164" strokeWidth="1.8" />
        <circle cx="165" r="3" fill="#bafffc" />
      </g>
    </>
  );
}

function Rail({ side }: { side: string }) {
  return (
    <svg
      className={"robot-rail rail-" + side}
      viewBox="0 0 112 580"
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M1 1H34L70 37V109L42 137V260L60 278V438L34 464V548L1 579Z"
        fill="#101e28"
        stroke="#4b6471"
      />
      <path
        d="M1 13H25L59 47V102L31 130V267L49 285V430L23 456V540L1 562"
        stroke="#587584"
        strokeWidth="3"
      />
      <path d="M13 35L46 68V92L15 123M14 290L32 310V421L13 440" strokeWidth="3" />
      <path d="M61 154H73L91 172V345L104 358V467L63 508V578" strokeOpacity=".5" />

      <path
        d="M13 153H23M13 167H23M13 181H23M13 195H23M13 209H23M13 223H23M13 237H23"
        strokeWidth="6"
        stroke="#90abb9"
      />
      <path d="M33 303V409" strokeWidth="5" strokeDasharray="2 5" />
      <g className="piston">
        <path d="M58 291H74V388H58" fill="#08141c" stroke="#456070" />
        <path d="M59 307H75M59 315H75M59 361H75M59 369H75" strokeWidth="3" />
      </g>
      <circle cx="48" cy="477" r="5" />
      <circle cx="48" cy="477" r="2" fill="currentColor" />
    </svg>
  );
}

function Rotor({ side }: { side: "port" | "starboard" }) {
  return (
    <svg
      className={"rotor " + side}
      viewBox="0 0 500 500"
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
      <g transform="translate(250 250)">
        <circle r="228" strokeDasharray="96 12 6 8" strokeOpacity=".35" />
        <circle r="214" strokeOpacity=".2" />
        <g className="orbit">
          <path d={smallTicks} />
          <path d={majorTicks} strokeWidth="3" />
          <circle
            r="182"
            strokeWidth="5"
            strokeDasharray="80 6 8 4 22 44"
            strokeOpacity=".48"
          />
          <path d="M0 -222a222 222 0 0 1 157 65" strokeWidth="3" />
          <circle cy="-222" r="5" fill="currentColor" />
        </g>
        <g className="orbit reverse">
          <path
            d={Array.from({ length: 12 }, (_, i) => {
              const t = (i * Math.PI) / 6;
              const pt = (x: number, y: number) =>
                (x * Math.cos(t) - y * Math.sin(t)).toFixed(2) +
                " " +
                (x * Math.sin(t) + y * Math.cos(t)).toFixed(2);
              return (
                "M" +
                pt(-8, -169) +
                "L" +
                pt(35, -165) +
                "L" +
                pt(59, -127) +
                "L" +
                pt(25, -111) +
                "L" +
                pt(0, -142) +
                "Z"
              );
            }).join("")}
            fill="currentColor"
            fillOpacity=".075"
            strokeOpacity=".4"
          />
          <circle r="103" strokeDasharray="15 4 2 4" />
        </g>
        <circle r="90" strokeWidth="9" strokeOpacity=".13" />
        <circle r="76" strokeWidth="2" strokeOpacity=".45" />
        <circle r="92" className="pulse-lens" stroke="none" fill={"url(#lens-" + side + ")"} />
        <Iris side={side} />
      </g>
    </svg>
  );
}
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="aurora" />
      <div className="machine-grid" />
      <div className="horizon">
        <div />
      </div>
      <div className="machine-light" />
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
                  <circle cx={x} cy={y} r="3" fill="currentColor" opacity=".5" />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <Rail side="left" />
      <Rail side="right" />
      <div className="dust" />
      <div className="grain" />
    </div>
  );
}
