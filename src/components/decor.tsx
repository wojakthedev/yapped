"use client";

import { useId, type CSSProperties, type ReactNode } from "react";

// Hand-made sticker set: glossy "3D" shapes, tickets, barcodes and doodles. All inline SVG/CSS
// so they export cleanly to PNG.

function useSafeId(prefix: string) {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

type Pos = { className?: string; style?: CSSProperties };

/**
 * Speech-bubble title, the signature Yapped sticker: a solid post-style bubble with a joined tail.
 * Black on light backgrounds, white on dark ones; the offset shadow takes the card's accent.
 */
export function Bubble({
  children,
  className = "",
  style,
  tail = "left",
  size = 24,
  dark = false,
  shadow = "#ff3d6e",
}: { children: ReactNode; tail?: "left" | "right"; size?: number; dark?: boolean; shadow?: string } & Pos) {
  const bg = dark ? "#ffffff" : "#0d0b14";
  const fg = dark ? "#0d0b14" : "#ffffff";
  return (
    <div className={`relative inline-block ${className}`} style={{ filter: `drop-shadow(4px 4px 0 ${shadow})`, ...style }}>
      <div
        className="relative rounded-[18px] px-[0.95em] pb-[0.42em] pt-[0.5em] text-center font-condensed uppercase leading-[1] tracking-[0.02em]"
        style={{ fontSize: size, background: bg, color: fg }}
      >
        {children}
      </div>
      <svg
        aria-hidden
        viewBox="0 0 22 14"
        className="absolute h-[14px] w-[22px]"
        style={tail === "left" ? { left: 22, bottom: -13 } : { right: 22, bottom: -13, transform: "scaleX(-1)" }}
      >
        <path d="M0 0 H22 C 16 2, 9 6, 3 14 C 4 8, 3 4, 0 0 Z" fill={bg} />
      </svg>
    </div>
  );
}

/** Black-bordered caption box (the "That's it for 2026!" card). */
export function Caption({ children, className = "", style, dark }: { children: ReactNode; dark?: boolean } & Pos) {
  return (
    <div
      className={`border-2 px-4 py-2.5 text-center font-body text-[15px] font-medium leading-snug ${dark ? "border-white bg-[#15112a] text-white" : "border-ink bg-white text-ink"} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

export function Sparkle({ size = 18, color = "#fff", className = "", style }: { size?: number; color?: string } & Pos) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className={className} style={style}>
      <path d="M12 0 C 13 8, 16 11, 24 12 C 16 13, 13 16, 12 24 C 11 16, 8 13, 0 12 C 8 11, 11 8, 12 0 Z" fill={color} />
    </svg>
  );
}

/** Glossy jelly star, a nod to the squishy 3D objects in recap videos. */
export function JellyStar({ size = 120, from = "#ff8aa8", to = "#ff2e63", className = "", style }: { size?: number; from?: string; to?: string } & Pos) {
  const id = useSafeId("js");
  return (
    <svg aria-hidden viewBox="0 0 120 120" width={size} height={size} className={className} style={style}>
      <defs>
        <radialGradient id={`${id}g`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="22%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </radialGradient>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      <path
        d="M60 6 C 66 6 68 30 76 38 C 84 46 112 42 114 50 C 116 58 92 70 90 80 C 88 90 104 108 98 114 C 92 120 70 102 60 102 C 50 102 28 120 22 114 C 16 108 32 90 30 80 C 28 70 4 58 6 50 C 8 42 36 46 44 38 C 52 30 54 6 60 6 Z"
        fill={`url(#${id}g)`}
      />
      <ellipse cx="46" cy="40" rx="14" ry="7" fill="#fff" opacity="0.75" filter={`url(#${id}b)`} transform="rotate(-30 46 40)" />
    </svg>
  );
}

/** Glossy sphere / chip with an optional glyph, used for the "2026" digits. */
export function GlossyChip({
  children,
  shape = "ball",
  color = "#2f5bff",
  size = 76,
  rotate = 0,
  className = "",
  style,
}: { children?: ReactNode; shape?: "ball" | "tile" | "pill"; color?: string; size?: number; rotate?: number } & Pos) {
  const radius = shape === "ball" ? "50%" : shape === "pill" ? `${size * 0.38}px` : `${size * 0.24}px`;
  const w = shape === "pill" ? size * 0.82 : size;
  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={{
        width: w,
        height: size * (shape === "pill" ? 1.15 : 1),
        borderRadius: radius,
        background: `radial-gradient(circle at 32% 26%, #ffffffee 0%, ${color} 28%, ${color} 62%, #0d0b14 140%)`,
        boxShadow: `inset -6px -8px 14px #0000003a, inset 5px 6px 10px #ffffff66, 0 10px 18px -6px ${color}aa`,
        transform: `rotate(${rotate}deg)`,
        ...style,
      }}
    >
      <span
        className="relative font-condensed leading-none text-white"
        style={{ fontSize: size * 0.72, textShadow: "0 3px 0 #0d0b1455", WebkitTextStroke: "2px #0d0b14", paintOrder: "stroke fill" }}
      >
        {children}
      </span>
      <span
        aria-hidden
        className="absolute rounded-full bg-white/70"
        style={{ width: size * 0.26, height: size * 0.1, top: size * 0.12, left: size * 0.18, transform: "rotate(-24deg)", filter: "blur(1.5px)" }}
      />
    </div>
  );
}

/** Thick glossy coil / ribbon doodle. */
export function Coil({ size = 140, color = "#2f5bff", className = "", style }: { size?: number; color?: string } & Pos) {
  const id = useSafeId("cl");
  return (
    <svg aria-hidden viewBox="0 0 140 200" width={size} height={(size * 200) / 140} className={className} style={style}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor={color} />
          <stop offset="100%" stopColor={color} />
        </linearGradient>
      </defs>
      <path
        d="M20 190 C 0 150, 60 150, 50 120 C 40 90, -10 100, 20 70 C 50 40, 110 80, 100 40 C 92 10, 60 20, 70 8"
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path d="M20 190 C 0 150, 60 150, 50 120 C 40 90, -10 100, 20 70" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" transform="translate(-3 -3)" />
    </svg>
  );
}

/** Glossy ring / donut. */
export function Ring({ size = 110, color = "#ffd23f", className = "", style }: { size?: number; color?: string } & Pos) {
  const id = useSafeId("rg");
  return (
    <svg aria-hidden viewBox="0 0 120 120" width={size} height={size} className={className} style={style}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="40%" stopColor={color} />
          <stop offset="100%" stopColor={color} stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="40" fill="none" stroke={`url(#${id})`} strokeWidth="18" />
      <path d="M30 42 A 40 40 0 0 1 58 21" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Squiggle({ width = 120, color = "#0d0b14", className = "", style, stretch, weight = 4 }: { width?: number; color?: string; stretch?: boolean; weight?: number } & Pos) {
  return (
    <svg aria-hidden viewBox="0 0 120 24" width={width} height={(width * 24) / 120} preserveAspectRatio={stretch ? "none" : undefined} className={className} style={style}>
      <path d="M2 12 C 12 0, 22 0, 32 12 S 52 24, 62 12 S 82 0, 92 12 S 112 24, 118 12" fill="none" stroke={color} strokeWidth={weight} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Starburst sticker ("TAP ANYWHERE" style). */
export function Burst({ children, size = 84, color = "#ffd23f", rotate = -12, className = "", style, textSize }: { children: ReactNode; size?: number; color?: string; rotate?: number; textSize?: number } & Pos) {
  const points = 14;
  const d = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? 50 : 39;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${(60 + r * Math.cos(a)).toFixed(2)},${(60 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <div className={`relative flex items-center justify-center ${className}`} style={{ width: size, height: size, transform: `rotate(${rotate}deg)`, ...style }}>
      <svg aria-hidden viewBox="0 0 120 120" className="absolute inset-0 h-full w-full">
        <polygon points={d} fill={color} stroke="#0d0b14" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <span className="relative text-center font-condensed uppercase leading-[0.9] text-ink" style={{ fontSize: textSize ?? size * 0.2 }}>
        {children}
      </span>
    </div>
  );
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Deterministic decorative barcode. */
export function Barcode({ seed, width = 110, height = 24, color = "#0d0b14", className = "", style }: { seed: string; width?: number; height?: number; color?: string } & Pos) {
  let h = hash(seed);
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  while (x < 100) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const w = 1 + (h % 3);
    if (h % 5 !== 0) bars.push({ x, w });
    x += w + 1 + ((h >>> 5) % 2);
  }
  return (
    <svg aria-hidden viewBox="0 0 100 20" preserveAspectRatio="none" width={width} height={height} className={className} style={style}>
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y="0" width={b.w} height="20" fill={color} />
      ))}
    </svg>
  );
}

export function Chevrons({ count = 6, color = "#0d0b14", size = 9, className = "" }: { count?: number; color?: string; size?: number; className?: string }) {
  return (
    <div aria-hidden className={`flex gap-[2px] ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} viewBox="0 0 10 10" width={size} height={size}>
          <path d="M1 0 L 9 5 L 1 10 Z" fill={color} />
        </svg>
      ))}
    </div>
  );
}

/** Notebook spiral binding. */
export function Spiral({ count = 22, color = "#0d0b14", className = "" }: { count?: number; color?: string; className?: string }) {
  return (
    <div aria-hidden className={`flex justify-between ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} viewBox="0 0 8 22" width={7} height={20}>
          <rect x="1.5" y="0" width="5" height="22" rx="2.5" fill="none" stroke={color} strokeWidth="1.8" />
        </svg>
      ))}
    </div>
  );
}

/** Soft blurred colour blob that drifts in the background. */
export function GlowBlob({ color, size, className = "", style }: { color: string; size: number } & Pos) {
  return (
    <div
      aria-hidden
      className={`absolute rounded-full ${className}`}
      style={{ width: size, height: size, background: `radial-gradient(circle, ${color} 0%, ${color}00 68%)`, ...style }}
    />
  );
}

/** Personality / rhythm glyphs, simple line art. */
export function Glyph({ name, size = 56, color = "#0d0b14" }: { name: string; size?: number; color?: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, ReactNode> = {
    moon: <path d="M38 8 A 22 22 0 1 0 50 40 A 18 18 0 1 1 38 8 Z" {...common} fill={color} fillOpacity="0.12" />,
    sun: (
      <>
        <circle cx="30" cy="30" r="11" {...common} fill={color} fillOpacity="0.12" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={(30 + Math.cos(a) * 17).toFixed(2)} y1={(30 + Math.sin(a) * 17).toFixed(2)} x2={(30 + Math.cos(a) * 24).toFixed(2)} y2={(30 + Math.sin(a) * 24).toFixed(2)} {...common} />;
        })}
      </>
    ),
    chat: (
      <>
        <path d="M8 12 h30 a6 6 0 0 1 6 6 v12 a6 6 0 0 1 -6 6 h-18 l-8 7 v-7 h-4 a6 6 0 0 1 -6 -6 v-12 a6 6 0 0 1 6 -6 z" {...common} />
        <path d="M44 22 h6 a6 6 0 0 1 6 6 v10 a6 6 0 0 1 -6 6 h-2 v6 l-7 -6 h-12" {...common} />
      </>
    ),
    thread: (
      <>
        <rect x="16" y="8" width="28" height="44" rx="5" {...common} />
        <path d="M16 18 h28 M16 42 h28 M22 26 c 8 4, 8 8, 16 8" {...common} />
      </>
    ),
    laugh: (
      <>
        <circle cx="30" cy="30" r="22" {...common} />
        <path d="M19 24 q4 -5 8 0 M33 24 q4 -5 8 0 M18 33 q12 14 24 0 z" {...common} />
      </>
    ),
    flame: <path d="M30 6 C 34 18, 46 22, 46 38 A 16 16 0 0 1 14 38 C 14 28, 22 26, 22 16 C 28 22, 30 18, 30 6 Z" {...common} fill={color} fillOpacity="0.12" />,
    target: (
      <>
        <circle cx="30" cy="30" r="20" {...common} />
        <circle cx="30" cy="30" r="9" {...common} />
        <path d="M30 2 v12 M30 46 v12 M2 30 h12 M46 30 h12" {...common} />
      </>
    ),
    repeat: <path d="M12 26 v-4 a8 8 0 0 1 8 -8 h26 l-6 -6 M48 34 v4 a8 8 0 0 1 -8 8 h-26 l6 6 M46 14 l-6 6 M14 46 l6 -6" {...common} />,
    hash: <path d="M22 8 l-6 44 M42 8 l-6 44 M10 22 h42 M8 38 h42" {...common} />,
    bolt: <path d="M34 4 L 12 34 h16 l-4 22 L 48 24 h-16 z" {...common} fill={color} fillOpacity="0.12" />,
    eye: (
      <>
        <path d="M4 30 C 14 14, 46 14, 56 30 C 46 46, 14 46, 4 30 Z" {...common} />
        <circle cx="30" cy="30" r="7" {...common} fill={color} />
      </>
    ),
    star: <path d="M30 6 l7 15 l16 2 l-12 11 l3 16 l-14 -8 l-14 8 l3 -16 l-12 -11 l16 -2 z" {...common} fill={color} fillOpacity="0.12" />,
    heart: <path d="M30 50 C 10 36, 6 26, 10 18 C 14 10, 26 10, 30 20 C 34 10, 46 10, 50 18 C 54 26, 50 36, 30 50 Z" {...common} fill={color} fillOpacity="0.15" />,
    bubble: <path d="M8 14 a6 6 0 0 1 6 -6 h32 a6 6 0 0 1 6 6 v20 a6 6 0 0 1 -6 6 h-20 l-10 9 v-9 h-2 a6 6 0 0 1 -6 -6 z" {...common} fill={color} fillOpacity="0.12" />,
    calendar: (
      <>
        <rect x="8" y="12" width="44" height="40" rx="6" {...common} />
        <path d="M8 24 h44 M20 6 v10 M40 6 v10" {...common} />
      </>
    ),
  };
  return (
    <svg aria-hidden viewBox="0 0 60 60" width={size} height={size}>
      {paths[name] ?? paths.star}
    </svg>
  );
}

export const PERSONALITY_GLYPH: Record<string, string> = {
  "night-owl": "moon",
  "early-bird": "sun",
  "reply-guy": "chat",
  "thread-wizard": "thread",
  "meme-lord": "laugh",
  "hot-take-machine": "flame",
  "quote-sniper": "target",
  "repost-robot": "repeat",
  "hashtag-hustler": "hash",
  "streak-demon": "bolt",
  "silent-observer": "eye",
  "main-character": "star",
};

/** Circular text badge that slowly spins. */
export function RoundBadge({ text, size = 200, color = "#0d0b14", fill = "#ffffff", children, className = "", style }: { text: string; size?: number; color?: string; fill?: string; children?: ReactNode } & Pos) {
  const id = useSafeId("rb");
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size, ...style }}>
      <svg aria-hidden viewBox="0 0 200 200" className="spin-slow absolute inset-0 h-full w-full">
        <defs>
          <path id={id} d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <circle cx="100" cy="100" r="96" fill={fill} stroke="#0d0b14" strokeWidth="3" />
        <circle cx="100" cy="100" r="62" fill="none" stroke="#0d0b14" strokeWidth="2" strokeDasharray="3 5" />
        <text fill={color} style={{ fontFamily: "var(--font-space-mono)", fontSize: 15, fontWeight: 700, letterSpacing: 3 }}>
          <textPath href={`#${id}`}>{text}</textPath>
        </text>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
