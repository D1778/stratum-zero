// The Code Arena sits beyond the airlock. The two races and the iris sit at different depths.
const segments = Array.from({ length: 12 }, (_, i) => i);
const boltPattern = [-1, 1];

export function Airlock({ id }: { id: string }) {
  const url = (part: string) => "url(#" + id + part + ")";
  const link = (part: string) => "#" + id + part;
  return (
    <div className="sz-optics" aria-hidden="true">
      <div className="sz-casing">
        <div className="sz-diaphragm">
          {segments.map((i) => (
            <div className="sz-leaf" key={i} style={{ transform: "rotate(" + i * 30 + "deg)" }}>
              <span />
            </div>
          ))}
        </div>
        <svg viewBox="-500 -500 1000 1000" className="sz-hardware" fill="none">
          <defs>
            <linearGradient id={id + "metal"} x1=".15" x2=".7" y1="0" y2="1">
              <stop stopColor="#162530" />
              <stop offset=".22" stopColor="#536470" />
              <stop offset=".31" stopColor="#17222a" />
              <stop offset=".56" stopColor="#071017" />
              <stop offset=".7" stopColor="#20363e" />
              <stop offset="1" stopColor="#0a141b" />
            </linearGradient>
            <linearGradient id={id + "bevel"} x2="0" y2="1">
              <stop stopColor="#081016" />
              <stop offset=".45" stopColor="#122128" />
              <stop offset=".94" stopColor="#213640" />
              <stop offset="1" stopColor="#62727a" />
            </linearGradient>
            <linearGradient id={id + "rim"} x2="1" y2=".18">
              <stop stopColor="#688991" />
              <stop offset=".18" stopColor="#111a20" />
              <stop offset=".4" stopColor="#263741" />
              <stop offset=".64" stopColor="#080f14" />
              <stop offset=".85" stopColor="#74939a" />
              <stop offset="1" stopColor="#12212c" />
            </linearGradient>
            <g id={id + "bolt"}>
              <circle r="7.3" fill="#05090d" stroke="#43505b" strokeWidth=".8" />
              <path
                d="M-4 -2.5L0 -5L4 -2.5V2.5L0 5L-4 2.5Z"
                fill={url("metal")}
                stroke="#54646b"
                strokeWidth=".6"
              />
              <path d="M-2 1l4 -2" stroke="#030b0e" strokeWidth="1.9" />
            </g>
            <g id={id + "plate"}>
              <path
                d="M-90 -388L-83 -407L-52 -414L-42 -427H42L52 -414L83 -407L90 -388L76 -357Q0 -373 -76 -357Z"
                fill={url("bevel")}
                stroke="#02070a"
                strokeWidth="5"
              />
              <path d="M-76 -357Q0 -373 76 -357L88 -385" stroke="#57707a" strokeWidth="1.4" />
              <path
                d="M-49 -378H49L43 -399H-43Z"
                fill="#060d12"
                stroke="#30424d"
                strokeWidth="1.4"
              />
              <path d="M-38 -391H38M-36 -386H36M-33 -381H33" stroke="#283741" strokeWidth="2" />
              {boltPattern.map((sign) => (
                <use key={sign} href={link("bolt")} x={sign * 65} y="-385" />
              ))}
              <path d="M-39 -416H39" stroke="#3a4d52" strokeWidth="2" />
            </g>
            <g id={id + "lock"}>
              <path
                d="M-68 -328L-56 -341H56L68 -328L58 -303L39 -296H-39L-58 -303Z"
                fill={url("bevel")}
                stroke="#020508"
                strokeWidth="3"
              />
              <path d="M-46 -312H46L40 -329H-40Z" fill="#03090c" stroke="#42535c" />
              <path d="M-30 -321H30" stroke="#20333e" strokeWidth="7" />
              <path d="M-36 -302H36" stroke="#75808a" strokeWidth="1.3" />
              {boltPattern.map((sign) => (
                <use key={sign} href={link("bolt")} x={sign * 54} y="-322" />
              ))}
            </g>
            <g id={id + "lamp"}>
              <path d="M-31 -321H31" stroke="#00accb" strokeWidth="9" opacity=".55" />
              <path d="M-30 -321H30" stroke="#93ffef" strokeWidth="3" />
              <path d="M-29 -322H29" stroke="#fff" />
            </g>
            <g id={id + "index"}>
              <path d="M-7 -289L0 -282L7 -289Z" fill="#a9c0c9" />
              <path d="M-38 -286L-37 -281M38 -286L37 -281" stroke="#adbdba" strokeWidth="2" />
            </g>
          </defs>
          <circle r="421" stroke="#0a141a" strokeWidth="143" />
          <circle r="444" stroke={url("metal")} strokeWidth="60" />
          <circle r="450" stroke="#040709" strokeWidth="22" strokeDasharray="3 4" />
          <circle r="432" stroke="#02060a" strokeWidth="13" />
          <circle r="427" stroke="#4e616c" strokeWidth="2" />
          <circle r="361" stroke={url("metal")} strokeWidth="16" />
          <circle r="351" stroke="#03090e" strokeWidth="5" />
          <circle r="336" stroke={url("rim")} strokeWidth="24" />
          <circle r="317" stroke="#04080b" strokeWidth="24" />
          <circle r="297" stroke={url("metal")} strokeWidth="19" />
          <circle r="278" stroke="#050a0e" strokeWidth="24" />
          <circle r="268" stroke={url("rim")} strokeWidth="7" />
          <circle r="275" stroke="#579b9c" strokeWidth="2" />
          <g className="sz-orbit">
            {segments.map((i) => (
              <use key={i} href={link("plate")} transform={"rotate(" + i * 30 + ")"} />
            ))}
            <circle
              r="353"
              pathLength="1200"
              stroke="#4b6b75"
              strokeWidth="2.6"
              strokeDasharray="54 4 2 4 2 34"
            />
            <circle
              r="347"
              pathLength="600"
              stroke="#ffb967"
              strokeWidth="4"
              strokeDasharray="6 2 1 91"
            />
          </g>
          <g className="sz-orbit sz-inner-race">
            <circle
              r="312"
              stroke="#324653"
              strokeWidth="14"
              pathLength="1200"
              strokeDasharray="1.5 2.5"
            />
            {segments.map((i) => (
              <g key={i} transform={"rotate(" + i * 30 + ")"}>
                <use href={link("lock")} />
                <use
                  href={link("lamp")}
                  className="sz-lamp"
                  style={{ animationDelay: i * 31 + "ms" }}
                />
                <use href={link("index")} />
              </g>
            ))}
            <circle
              r="293"
              pathLength="1200"
              stroke="#a9c7d0"
              strokeWidth="4"
              strokeDasharray=".6 3.4"
              opacity=".7"
            />
            <circle
              r="275"
              pathLength="1200"
              stroke="#85ffeb"
              strokeWidth="2.1"
              strokeDasharray="68 3 2 27"
            />
          </g>
        </svg>
        <div className="sz-polish" />
      </div>
      <div className="sz-dust">
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 79) % 101) + "%",
              top: ((i * i * 3 + 9 * i + 5) % 97) + "%",
              animationDelay: -i * 0.37 + "s",
              animationDuration: 3 + (i % 4) + "s",
            }}
          />
        ))}
      </div>
    </div>
  );
}
