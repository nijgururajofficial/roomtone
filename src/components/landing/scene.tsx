import { ICON } from "./content";

/**
 * The hero's view: one drawing, as wide as the hero and anchored to its
 * bottom edge, so the hills keep their shape at every width. Heights are
 * measured down from y=320 (the ground).
 */
export function HeroScene() {
  return (
    <svg className="lp-scene" viewBox="0 0 1200 320" aria-hidden focusable="false">
      {/* Sun, behind the hills and mostly behind the card on wide screens */}
      <circle cx="880" cy="131" r="77" fill="#FFD9A8" opacity="0.32" />
      <circle cx="880" cy="131" r="49" fill="#FFD9A8" />

      <g className="lp-cloud" fill="#fff" opacity="0.5">
        <ellipse cx="267" cy="91" rx="92" ry="24" />
        <ellipse cx="342" cy="77" rx="57" ry="19" />
      </g>
      <g className="lp-cloud lp-cloud-far" fill="#fff" opacity="0.36">
        <ellipse cx="688" cy="64" rx="72" ry="20" />
        <ellipse cx="741" cy="53" rx="49" ry="15" />
      </g>

      <g fill="#fff">
        <circle className="lp-twinkle" cx="91" cy="63" r="2.2" />
        <circle className="lp-twinkle" cx="430" cy="54" r="2.2" style={{ animationDelay: "-1.1s" }} />
        <circle className="lp-twinkle" cx="240" cy="102" r="2" style={{ animationDelay: "-2.3s" }} />
        <circle className="lp-twinkle" cx="1009" cy="87" r="2.4" style={{ animationDelay: "-0.6s" }} />
        <circle className="lp-twinkle" cx="1119" cy="56" r="2.2" style={{ animationDelay: "-1.8s" }} />
      </g>

      <path className="lp-hill-back" d="M0 232 C110 202 190 188 284 188 C460 188 600 244 790 244 C940 244 1060 226 1200 203 V320 H0 Z" />

      {/* Tree */}
      <rect x="118" y="226" width="9.4" height="46" rx="3" fill="#5D4437" />
      <circle cx="122" cy="193" r="44" fill="#6C9B5F" />
      <circle cx="92" cy="214" r="28" fill="#7FA673" />
      <circle cx="154" cy="214" r="28" fill="#7FA673" />

      <path className="lp-hill-front" d="M0 274 C130 254 240 236.5 375 236.5 C570 236.5 760 285.5 960 285.5 C1060 285.5 1120 272 1200 255 V320 H0 Z" />
      <rect x="118" y="244" width="9.4" height="28" rx="3" fill="#5D4437" />

      {/* House */}
      <rect x="958" y="233" width="88" height="48" rx="5" fill="#5B4A6E" />
      <path d="M947.5 234 L1002 195 L1056 234 Z" fill="#3D2A4A" />
      <rect x="990" y="248" width="24" height="33" rx="3" fill="#FFD6AC" />

      {/* String lights */}
      <path d="M181 246 Q331 272 481 249" fill="none" stroke="#FFE9B8" strokeOpacity="0.62" strokeWidth="1.6" />
      <g fill="#FFE0AE">
        <circle className="lp-bulb" cx="240" cy="255.5" r="4" />
        <circle className="lp-bulb" cx="331" cy="260" r="4.4" style={{ animationDelay: "-1s" }} />
        <circle className="lp-bulb" cx="421" cy="256" r="4" style={{ animationDelay: "-2s" }} />
      </g>

      {/* Flowers */}
      <g fill="#F6B08F">
        <circle cx="331" cy="280" r="4.8" />
        <circle cx="420" cy="294" r="4.4" />
        <circle cx="760" cy="287" r="5" />
        <circle cx="850" cy="299" r="4.2" />
      </g>

      <g className="lp-scene-notes">
        <text className="lp-bob" x="146" y="137" fontSize="26" fill="#7C5BBF" opacity="0.62">
          {ICON.guitar}
        </text>
        <text className="lp-bob" x="511" y="141" fontSize="22" fill="#E9876B" opacity="0.8" style={{ animationDelay: "-1.6s" }}>
          {ICON.spark}
        </text>
        <text className="lp-bob" x="1064" y="119" fontSize="25" fill="#7C5BBF" opacity="0.5" style={{ animationDelay: "-2.8s" }}>
          {ICON.singing}
        </text>
      </g>
    </svg>
  );
}

/** Two low hills for the day card, stretched to its width. */
export function DayHills() {
  return (
    <svg className="lp-day-hills" viewBox="0 0 420 60" preserveAspectRatio="none" aria-hidden focusable="false">
      <path className="lp-day-back" d="M0 23 C40 12 85 9 122 9 C200 9 240 27.5 325 27.5 C365 27.5 395 22 420 16 V60 H0 Z" />
      <path className="lp-day-front" d="M0 42 C45 33 90 28 145 28 C235 28 290 44.5 368 44.5 C395 44.5 410 42 420 38 V60 H0 Z" />
    </svg>
  );
}
