export function Vault({ step, alarm }: { step: number; alarm: boolean }) {
  const lamp = alarm ? "#ff645c" : step === 4 ? "#efffc1" : "#64ffe0";
  return (
    <svg viewBox="0 0 760 490" aria-hidden="true" className="vault-art">
      <defs>
        <linearGradient id="wall" x2="0" y2="1">
          <stop stopColor="#324959" />
          <stop offset="1" stopColor="#0a131f" />
        </linearGradient>
        <linearGradient id="steel" x2="1" y2=".4">
          <stop stopColor="#263542" />
          <stop offset=".5" stopColor="#485965" />
          <stop offset="1" stopColor="#101d2a" />
        </linearGradient>
        <radialGradient id="spill">
          <stop stopColor={lamp} stopOpacity=".46" />
          <stop offset="1" stopColor={lamp} stopOpacity="0" />
        </radialGradient>
        <pattern
          id="tape"
          width="24"
          height="12"
          patternUnits="userSpaceOnUse"
          patternTransform="skewX(-28)"
        >
          <rect width="13" height="12" fill="#ecac47" />
        </pattern>
        <pattern id="grate" width="14" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 2H14" stroke="#617481" strokeWidth="3" />
        </pattern>
      </defs>
      <rect width="760" height="490" fill="#060e19" />
      <path d="M0 0L182 98H578L760 0M0 490L182 387H578L760 490" fill="url(#wall)" />
      <rect x="150" y="94" width="460" height="294" fill="url(#wall)" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(760) scale(-1 1)" : ""}>
          <path d="M0 0L190 95V390L0 490Z" fill="url(#steel)" />
          {[20, 72, 139, 178].map((x) => (
            <path key={x} d={`M${x} ${x / 2}v${490 - x}`} stroke="#101e2b" strokeWidth="9" />
          ))}
          {[0, 1, 2].map((n) => (
            <path
              key={n}
              d={`M-5 ${40 + n * 26}L190 ${121 + n * 13} H240 V365`}
              fill="none"
              stroke={n === 1 ? "#617886" : "#101c2a"}
              strokeWidth="9"
            />
          ))}
          <path d="M12 390L180 353M15 143L142 180" stroke={lamp} strokeWidth="4" />
          <path d="M0 487L190 388H260L130 490" fill="#0d1923" />
          <path d="M21 490L202 389" stroke="url(#tape)" strokeWidth="12" />
        </g>
      ))}
      {[0, 1, 2, 3].map((n) => (
        <path
          key={n}
          d={`M${205 - n * 48} ${392 + n * n * 8}h${350 + n * 96}`}
          stroke="#09111a"
          strokeWidth="4"
        />
      ))}
      <ellipse cx="380" cy="425" rx="240" ry="60" fill="url(#spill)" opacity=".48" />
      <path
        d="M246 390V158L282 121H478L514 158V390Z"
        stroke="#090f17"
        strokeWidth="19"
        fill="url(#steel)"
      />
      <path
        d="M266 384V168L294 139H466L494 168V384Z"
        fill="#08121b"
        stroke="#5e7682"
        strokeWidth="4"
      />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(760) scale(-1 1)" : ""}>
          <path d="M272 379V171L298 145H377V379Z" fill="url(#wall)" />
          <path
            d="M284 358V184L301 165H362V358Z"
            stroke="#647584"
            strokeOpacity=".55"
            fill="none"
          />
          <rect x="273" y="326" width="104" height="13" fill="url(#tape)" />
          {[182, 292, 353].map((y) => (
            <rect
              key={y}
              x="250"
              y={y}
              width="34"
              height="14"
              rx="2"
              fill="url(#steel)"
              stroke="#101822"
            />
          ))}
        </g>
      ))}
      <rect x="323" y="99" width="114" height="9" rx="4" fill={lamp} />
      <ellipse cx="380" cy="106" rx="192" ry="81" fill="url(#spill)" className="vault-light" />
      <circle cx="380" cy="251" r="60" fill="#0a1420" stroke="#647584" strokeWidth="6" />
      {[0, 1, 2].map((n) => (
        <circle
          key={n}
          cx="380"
          cy="251"
          r="49"
          stroke={step > n ? lamp : "#516071"}
          strokeDasharray="94 214"
          strokeWidth="7"
          fill="none"
          transform={`rotate(${n * 120 - 86} 380 251)`}
        />
      ))}
      <text
        x="380"
        y="262"
        fill={lamp}
        fontFamily="monospace"
        textAnchor="middle"
        fontWeight="bold"
        fontSize="32"
      >
        {step >= 3 ? "EXIT" : "0" + (3 - step)}
      </text>
      <g transform="translate(42 205) skewY(9)">
        <rect width="119" height="114" rx="7" stroke="#647381" strokeWidth="6" fill="#08131e" />
        <rect x="9" y="10" width="101" height="72" fill="#0e3438" />
        <text x="20" y="44" fill={lamp} fontFamily="monospace" fontSize="22">
          &gt;_
        </text>
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={18 + 30 * i}
            y="90"
            width="22"
            height="9"
            fill={step > i ? lamp : "#556471"}
          />
        ))}
      </g>
      <g transform="translate(594 265) skewY(-9)">
        <rect
          width="130"
          height="100"
          stroke="#080f17"
          strokeWidth="9"
          fill={step === 4 ? "#aaffed" : "#081421"}
        />
        {step !== 4 && <rect width="130" height="100" fill="url(#grate)" />}
        <text
          x="65"
          y="-15"
          textAnchor="middle"
          fontSize="18"
          fontFamily="monospace"
          fill="#ffc466"
        >
          AIR / 07
        </text>
      </g>
      <path
        d="M0 470Q240 390 197 481T490 450T733 400"
        fill="none"
        stroke="#060c13"
        strokeWidth="9"
      />
    </svg>
  );
}
