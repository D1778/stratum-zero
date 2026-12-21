// A static line drawing keeps the scenery light even on small devices.
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="aurora" />
      <svg className="contours" viewBox="0 0 1440 850" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="fade">
            <stop stopColor="currentColor" stopOpacity=".32" />
            <stop offset=".6" stopColor="currentColor" stopOpacity=".12" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <g id="ridges" stroke="url(#fade)" strokeWidth=".85">
            {Array.from({ length: 33 }, (_, i) => (
              <path
                key={i}
                d={`M -5 ${103 + i * 12} C 105 ${97 + i * 8} ${97 + i * 3} ${287 + i * 6} 211 ${265 + i * 8} S 370 ${247 + i * 13} 585 ${369 + i * 8}`}
              />
            ))}
          </g>
        </defs>
        <use href="#ridges" />
        <use href="#ridges" transform="translate(1440 572) scale(-1 -1)" />
      </svg>
      <div className="dust" />
      <div className="grain" />
    </div>
  );
}
