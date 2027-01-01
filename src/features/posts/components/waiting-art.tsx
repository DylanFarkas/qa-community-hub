/** Una pregunta con un reloj. Conserva sus colores en los dos temas. */
export function WaitingArt() {
  return (
    <svg
      viewBox="0 42 480 216"
      aria-hidden
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block w-full bg-[#e8f2ff] dark:brightness-90"
    >
      <defs>
        <pattern
          id="waiting-art-dots"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="4" cy="4" r="1.15" fill="#a2c6f5" />
        </pattern>
      </defs>
      <path fill="url(#waiting-art-dots)" d="M44 42H438V251H44Z" />
      <g stroke="#679deb" strokeWidth="1.6" strokeDasharray="5 7">
        <path d="M34 190c38 24 82 30 98-5S67 118 69 161c5 60 157 36 248-24S410 46 438 92q16 28-26 42" />
        <path d="M75 100q50-74 187-11t155 119" />
      </g>
      <g stroke="#1d60c4" strokeWidth="2">
        <circle cx="36" cy="191" r="5" fill="white" />
        <circle cx="420" cy="87" r="5" fill="#307ff0" />
        <path d="M66 90h14m-7-7v14m330 93h12m-6-6v12" strokeWidth="2.5" />
      </g>
      <g transform="translate(26 2) scale(.98)">
        <g
          transform="rotate(-8 202 147)"
          stroke="#174f9e"
          strokeWidth="2.5"
        >
          <path
            fill="#8bb9f7"
            d="M101 75h205v133q0 12-12 12H159l-40 25v-25h-18q-12 0-12-12V87q0-12 12-12Z"
          />
          <path
            fill="#fff"
            d="M101 67h201q12 0 12 12v121q0 12-12 12H156l-38 24v-24h-17q-12 0-12-12V79q0-12 12-12Z"
          />
          <path
            fill="#186ee3"
            d="M89 98V79q0-12 12-12h201q12 0 12 12v19Z"
          />
          <path
            stroke="white"
            strokeWidth="6"
            strokeDasharray=".2 11"
            d="M105 83h24"
          />
          <circle cx="129" cy="133" r="16" fill="#dcecff" stroke="#6097db" />
          <path
            d="M119 136q10-13 20 0"
            fill="#6da6f3"
            stroke="none"
            transform="translate(0 7)"
          />
          <circle cx="129" cy="129" r="5.5" fill="#6da6f3" stroke="none" />
          <path d="M161 128h86" stroke="#3368af" strokeWidth="8" />
          <path
            d="M161 142h56M115 167h126m-126 15h96"
            stroke="#b0cbed"
            strokeWidth="7"
          />
        </g>
        <g
          transform="translate(304 176) rotate(9)"
          stroke="#144992"
          strokeWidth="2.5"
        >
          <circle cx="5" cy="6" r="59" fill="#123e87" />
          <circle r="59" fill="#287ef0" />
          <circle r="49" fill="white" />
          <g strokeWidth="2">
            {Array.from({ length: 12 }, (_, hour) => (
              <path
                key={hour}
                transform={`rotate(${hour * 30})`}
                d={`M0-43v${hour % 3 ? 3 : 6}`}
              />
            ))}
          </g>
          <path d="M0-27V0l21 10" strokeWidth="5" />
          <circle r="4" fill="#2375ea" />
        </g>
      </g>
    </svg>
  );
}
