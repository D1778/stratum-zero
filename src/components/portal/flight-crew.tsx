// All motion is on groups. Keep silhouette details crisp down to a phone-sized viewport.
function Satellite({ gold }: { gold: boolean }) {
  const color = gold ? "#ffbb45" : "#9480ff";
  return (
    <g
      transform={
        gold ? "translate(343 99) rotate(19)" : "translate(70 302) rotate(-17) scale(.84)"
      }
    >
      <g className={gold ? "sz-scout sz-scout-sun" : "sz-scout"}>
        <path
          d="M-23 -4 Q-41 -12 -40 0 Q-39 12 -23 12 M23 -4 Q41 -12 40 0 Q39 12 23 12"
          stroke="#031329"
          strokeWidth="4"
          fill="#c5e8fc"
        />
        <path
          d="M-23 1 Q-40 -4 -39 2 M23 1 Q40 -4 39 2"
          fill="none"
          stroke={color}
          strokeWidth="4"
        />
        <rect
          x="-27"
          y="-22"
          width="54"
          height="46"
          rx="18"
          fill={color}
          stroke="#051326"
          strokeWidth="4"
        />
        <path
          d="M-22 1 Q-23 -18 -6 -18 L5 -18 Q17 -18 21 -8"
          fill="none"
          stroke="#fff"
          opacity=".67"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="-21" y="-12" width="42" height="26" rx="11" fill="#06162e" />
        <path
          d={gold ? "M-10 -2v6 M6 -2l6 4 -6 3" : "M-12 1q3 -6 6 0 M6 1q3 -6 6 0"}
          stroke="#fcffff"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3.4"
          fill="none"
        />
        <path
          d="M-3 5 Q0 9 3 5"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M-6 24h12l-6 12Z" fill="#aaffef" />
      </g>
    </g>
  );
}

export function FlightCrew({ id }: { id: string }) {
  const paint = (name: string) => "url(#" + id + name + ")";
  const suit = paint("suit"),
    trim = paint("trim"),
    light = paint("light");
  return (
    <svg className="sz-flight" viewBox="0 0 420 420" aria-hidden="true">
      <defs>
        <linearGradient id={id + "suit"} x1=".35" y1="0" x2=".64" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".46" stopColor="#e2f9ff" />
          <stop offset=".8" stopColor="#99bedf" />
          <stop offset="1" stopColor="#486b9f" />
        </linearGradient>
        <linearGradient id={id + "trim"} x2=".5" y2="1">
          <stop stopColor="#9effed" />
          <stop offset=".4" stopColor="#00dfc5" />
          <stop offset="1" stopColor="#1479ae" />
        </linearGradient>
        <linearGradient id={id + "glass"} x1=".25" y1="0" x2=".6" y2="1">
          <stop stopColor="#235374" />
          <stop offset=".39" stopColor="#07182f" />
          <stop offset=".84" stopColor="#030e23" />
          <stop offset="1" stopColor="#13345c" />
        </linearGradient>
        <linearGradient id={id + "light"} x1="0" x2="1" y1=".4" y2=".6">
          <stop stopColor="#0288ff" />
          <stop offset=".48" stopColor="#5bf7ff" />
          <stop offset="1" stopColor="#02ecaa" />
        </linearGradient>
        <linearGradient id={id + "jet"} x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset=".25" stopColor="#55ffff" />
          <stop offset="1" stopColor="#008aff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "halo"}>
          <stop stopColor="#0df5dd" stopOpacity=".49" />
          <stop offset="1" stopColor="#0089ff" stopOpacity="0" />
        </radialGradient>
        <path id={id + "star"} d="M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12Z" />
      </defs>
      <circle cx="210" cy="210" r="203" fill={paint("halo")} />
      <g fill="none" stroke={light}>
        <circle cx="210" cy="210" r="179" opacity=".18" />
        <circle
          cx="210"
          cy="210"
          r="191"
          strokeDasharray="1.3 8.7"
          strokeWidth="3"
          opacity=".55"
        />
        <circle cx="210" cy="210" r="144" opacity=".35" strokeDasharray="43 9 6 11" />
        <g className="sz-orbit">
          <path
            d="M49 183 A164 164 0 0 1 358 139 A169 169 0 0 0 49 183 M371 237 A164 164 0 0 1 62 281 A169 169 0 0 0 371 237"
            fill={light}
            strokeWidth=".8"
          />
          <circle
            cx="210"
            cy="210"
            r="158"
            strokeDasharray="112 7 3 8 32 335"
            strokeWidth="2.5"
          />
          <circle cx="210" cy="210" r="174" strokeDasharray="15 45 108 379" opacity=".7" />
          <circle cx="49" cy="183" r="5" fill="white" />
          <circle cx="371" cy="237" r="5" fill="white" />
        </g>
        <g className="sz-orbit sz-reverse">
          <path
            d="M67 236C46 138 127 66 206 69C118 76 60 154 67 236 M353 184C374 282 293 354 214 351C302 344 360 266 353 184"
            fill={light}
          />
          <circle
            cx="210"
            cy="210"
            r="132"
            strokeDasharray="84 9 4 318"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="210" cy="210" r="122" strokeDasharray="1 10" opacity=".8" />
        </g>
      </g>
      <g className="sz-glints" fill="#b3fffa">
        <use href={"#" + id + "star"} x="81" y="111" />
        <use href={"#" + id + "star"} x="322" y="291" />
        <use href={"#" + id + "star"} x="263" y="48" />
        <use href={"#" + id + "star"} x="132" y="365" />
        <use href={"#" + id + "star"} x="388" y="228" />
        <use href={"#" + id + "star"} x="22" y="197" />
      </g>
      <g
        className="sz-pilot"
        stroke="#07172c"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform="rotate(-8 210 206)">
          <g className="sz-exhaust" stroke="none" fill={paint("jet")}>
            <path d="M186 287Q184 325 210 368Q236 325 234 287Z" />
            <path d="M169 281Q166 301 178 320L185 283M251 281Q254 301 242 320L235 283" />
            <path d="M197 294L210 336L223 294" fill="#efffff" />
          </g>
          <rect x="183" y="273" width="54" height="24" rx="11" fill={trim} />
          <path
            d="M167 222Q185 211 210 215Q235 211 253 222L242 271Q238 287 210 287Q182 287 178 271Z"
            fill={suit}
          />
          <path
            d="M189 243L210 237L231 243L225 269L210 277L195 269Z"
            fill="#113054"
            strokeWidth="3"
          />
          <path
            d="M211 242L199 258H208L205 272L222 252H213L217 242Z"
            stroke="none"
            fill="#69ffdb"
          />
          <path
            d="M172 229Q149 225 137 253L133 268Q136 278 148 279Q164 275 174 245Z"
            fill={suit}
          />
          <path d="M138 257L157 267" stroke={trim} strokeWidth="7" />
          <g className="sz-wave">
            <path
              d="M247 230Q267 237 276 221L283 207Q300 198 310 215Q306 254 275 260Q252 262 247 244Z"
              fill={suit}
            />
            <path d="M278 221L300 232" stroke={trim} strokeWidth="7" />
            <path
              d="M282 212Q266 203 270 191Q272 184 281 192L286 195L279 175Q278 166 287 168L295 181L295 166Q300 156 306 166L308 182Q316 169 322 177L319 193Q316 214 303 218Z"
              fill={suit}
              strokeWidth="4"
            />
            <path
              d="M323 157l10 -12M331 168l13 -4"
              fill="none"
              stroke="#afffef"
              strokeWidth="4"
            />
          </g>
          <path d="M207 116L200 84" strokeWidth="8" />
          <path d="M206 111L200 84" stroke="#8fdcf4" strokeWidth="3" />
          <circle cx="199" cy="79" r="12" fill={trim} strokeWidth="4" />
          <circle cx="196" cy="75" r="4" fill="white" stroke="none" />
          <path
            d="M134 160Q121 118 129 103Q134 96 171 127 M286 160Q299 118 291 103Q286 96 249 127"
            fill={suit}
          />
          <path
            d="M138 134L136 115L155 130M282 134L284 115L265 130"
            stroke="none"
            fill={trim}
          />
          <rect x="109" y="148" width="202" height="54" rx="20" fill={trim} />
          <path
            d="M122 176C122 122 159 105 210 105S298 122 298 176Q298 236 210 236T122 176Z"
            fill={suit}
          />
          <path
            d="M137 173Q141 139 175 138Q209 142 245 138Q279 139 283 173C289 209 258 220 210 220S131 209 137 173Z"
            fill={paint("glass")}
            strokeWidth="4"
          />
          <path
            d="M145 168Q152 143 177 146L193 147"
            stroke="#94deff"
            opacity=".66"
            strokeWidth="4"
            fill="none"
          />
          <g className="sz-eyes" stroke="#6bffec" fill="none" strokeWidth="8">
            <path d="M165 178Q174 155 184 178M236 178Q246 155 255 178" />
          </g>
          <path d="M199 186Q210 200 221 186" fill="none" stroke="#8dfff3" strokeWidth="5" />
          <path d="M160 191h11M249 191h11" stroke="#ff90ae" strokeWidth="6" />
          <path d="M194 115h32l-5 9h-22Z" stroke="none" fill={trim} />
        </g>
      </g>
      <Satellite gold />
      <Satellite gold={false} />
    </svg>
  );
}
