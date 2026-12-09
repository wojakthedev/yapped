import { useId } from "react";

/** The Yapped mark: a speech bubble wrapped with a ribbon and bow. */
export function Mark({ size = 32, className = "" }: { size?: number; className?: string }) {
  const id = `mk${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} role="img" aria-label="Yapped">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff5c8a" />
          <stop offset="55%" stopColor="#8b5cff" />
          <stop offset="100%" stopColor="#2f7bff" />
        </linearGradient>
      </defs>
      {/* bubble */}
      <path
        d="M14 16 H50 A9 9 0 0 1 59 25 V43 A9 9 0 0 1 50 52 H27 L15 61 V52 H14 A9 9 0 0 1 5 43 V25 A9 9 0 0 1 14 16 Z"
        fill={`url(#${id})`}
        stroke="#0d0b14"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* ribbon */}
      <path d="M29 16 V52 H36 V16 Z" fill="#ffd23f" stroke="#0d0b14" strokeWidth="3" strokeLinejoin="round" />
      <path d="M5 31 H59 V37 H5 Z" fill="#ffd23f" stroke="#0d0b14" strokeWidth="3" strokeLinejoin="round" />
      {/* bow */}
      <path d="M32.5 16 C 24 4, 14 8, 18 15 C 21 19, 28 17, 32.5 16 Z" fill="#ffd23f" stroke="#0d0b14" strokeWidth="3" strokeLinejoin="round" />
      <path d="M32.5 16 C 41 4, 51 8, 47 15 C 44 19, 37 17, 32.5 16 Z" fill="#ffd23f" stroke="#0d0b14" strokeWidth="3" strokeLinejoin="round" />
      {/* gloss */}
      <path d="M11 27 C 11 22, 14 20, 19 20" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = "", size = 28, color = "currentColor" }: { className?: string; size?: number; color?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} style={{ color }}>
      <Mark size={size * 1.15} />
      <span className="font-display font-extrabold lowercase tracking-[-0.04em]" style={{ fontSize: size, lineHeight: 1 }}>
        yapped.site
      </span>
    </span>
  );
}

export const SITE_NAME = "Yapped";
