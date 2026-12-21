import { useId } from "react";

export function LogoMark({ size = 44 }: { size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <defs>
        <mask id={`m${id}`}>
          <rect width="48" height="48" fill="white" />
          <circle cx="29" cy="20" r="15" fill="black" />
        </mask>
        <linearGradient id={`g${id}`} x1="6" y1="8" x2="40" y2="44">
          <stop stopColor="var(--peach)" />
          <stop offset="1" stopColor="var(--lavender)" />
        </linearGradient>
      </defs>
      <circle cx="22" cy="27" r="17" fill={`url(#g${id})`} mask={`url(#m${id})`} />
      <g stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round">
        <path d="M26 31 V18.5 L34 16.5 V28" />
      </g>
      <ellipse cx="23.6" cy="31.4" rx="3" ry="2.3" transform="rotate(-18 23.6 31.4)" fill="var(--ink)" />
      <ellipse cx="31.6" cy="28.4" rx="3" ry="2.3" transform="rotate(-18 31.6 28.4)" fill="var(--ink)" />
      <path d="M40 5 C40.5 8 41 8.5 44 9 C41 9.5 40.5 10 40 13 C39.5 10 39 9.5 36 9 C39 8.5 39.5 8 40 5 Z" fill="var(--ink)" opacity="0.7" />
      <circle cx="8" cy="44" r="1.2" fill="var(--ink)" opacity="0.5" />
    </svg>
  );
}

