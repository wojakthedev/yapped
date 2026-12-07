"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { meshBackground, type Theme } from "@/lib/themes";
import type { WrapStats } from "@/lib/stats/types";
import { MONTHS_SHORT } from "@/lib/copy";
import { Mark } from "../Logo";
import { GlowBlob } from "../decor";

export const CARD_W = 360;
export const CARD_H = 640;

interface CardCtx {
  active: boolean;
  still: boolean;
  reduced: boolean;
}

const Ctx = createContext<CardCtx>({ active: true, still: true, reduced: false });
export const useCard = () => useContext(Ctx);

const shortDate = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

export function coverageLine(stats: WrapStats): string {
  if (stats.lite) return "Lite wrap · profile stats, all time";
  const c = stats.coverage;
  if (stats.totals.posts === 0) return `No posts found in ${stats.year}`;
  const range = c.from && c.to ? `${shortDate(c.from)} – ${shortDate(c.to)}, ${stats.year}` : `${stats.year}`;
  if (stats.source === "archive") return `${stats.totals.posts} posts · ${range} · from your X archive`;
  return c.capped ? `Latest ${c.fetched} posts · ${range} · partial year` : `${stats.totals.posts} posts · ${range}`;
}

export interface CardProps {
  stats: WrapStats;
  theme: Theme;
  themeIndex?: number;
  index: number;
  total: number;
  active: boolean;
  still: boolean;
  siteHost: string;
}

/** 360x640 story canvas: mesh gradient, drifting glow, grain, header and footer. */
export function CardFrame({ stats, theme, index, themeIndex = index, total, active, still, children, siteHost }: CardProps & { children: ReactNode }) {
  const reduced = Boolean(useReducedMotion());
  const ink = theme.ink;
  return (
    <Ctx.Provider value={{ active, still, reduced }}>
      <div
        data-still={still ? "true" : "false"}
        className="relative overflow-hidden"
        style={{ width: CARD_W, height: CARD_H, background: meshBackground(theme, themeIndex), color: ink }}
      >
        {/* drifting glows */}
        <GlowBlob color={theme.blobs[0]} size={320} className="drift" style={{ left: -120, top: 140, opacity: 0.8 }} />
        <GlowBlob color={theme.blobs[1]} size={300} className="drift" style={{ right: -130, top: 380, opacity: 0.75, animationDelay: "-6s" }} />
        {theme.dark && <GlowBlob color={theme.blobs[2]} size={260} className="drift" style={{ left: 60, top: -120, opacity: 0.55, animationDelay: "-11s" }} />}

        {/* grain on the background only, so photos and text stay sharp */}
        <div aria-hidden className={`grain ${theme.dark ? "grain-dark" : ""}`} />

        <div className="absolute inset-0">{children}</div>

        {/* header */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-[22px]">
          <div className="flex items-center gap-1.5">
            <Mark size={17} />
            <span className="font-display text-[12px] font-extrabold tracking-[-0.03em]">yapped</span>
            <span className="font-mono text-[10px] opacity-70">{stats.year}</span>
          </div>
          <span className="max-w-[160px] truncate font-mono text-[10px] opacity-80">@{stats.profile.username}</span>
        </div>

        {/* footer */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-5 pb-4 font-mono text-[8.5px] uppercase tracking-[0.08em]" style={{ color: theme.soft }}>
          <span className="truncate">{index === total - 1 ? siteHost : coverageLine(stats)}</span>
          <span className="shrink-0">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>

      </div>
    </Ctx.Provider>
  );
}

type From = "up" | "down" | "left" | "right" | "scale" | "drop";

const OFFSETS: Record<From, { x?: number; y?: number; scale?: number; rotate?: number }> = {
  up: { y: 28 },
  down: { y: -28 },
  left: { x: -40 },
  right: { x: 40 },
  scale: { scale: 0.6 },
  drop: { y: -60, rotate: -10 },
};

/** Reveal wrapper: springs in when the card becomes active, renders final state when still. */
export function Pop({
  children,
  delay = 0,
  from = "up",
  className = "",
  style,
  rotate = 0,
}: {
  children: ReactNode;
  delay?: number;
  from?: From;
  className?: string;
  style?: CSSProperties;
  rotate?: number;
}) {
  const { active, still, reduced } = useCard();
  const final = { opacity: 1, x: 0, y: 0, scale: 1, rotate };
  if (still) {
    return (
      <div className={className} style={{ ...style, transform: rotate ? `rotate(${rotate}deg)` : undefined }}>
        {children}
      </div>
    );
  }
  const o = OFFSETS[from];
  const hidden = reduced ? { opacity: 0, x: 0, y: 0, scale: 1, rotate } : { opacity: 0, x: o.x ?? 0, y: o.y ?? 0, scale: o.scale ?? 1, rotate: rotate + (o.rotate ?? 0) };
  return (
    <motion.div
      className={className}
      style={style}
      initial={hidden}
      animate={active ? final : hidden}
      transition={reduced ? { duration: 0.25, delay: active ? delay * 0.3 : 0 } : { type: "spring", stiffness: 210, damping: 19, mass: 0.9, delay: active ? delay : 0 }}
    >
      {children}
    </motion.div>
  );
}

/** Animated number. */
export function CountUp({ value, delay = 0.2, format = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n)), className = "", style }: { value: number; delay?: number; format?: (n: number) => string; className?: string; style?: CSSProperties }) {
  const { active, still, reduced } = useCard();
  const [shown, setShown] = useState(still || reduced ? value : 0);
  const ref = useRef<ReturnType<typeof animate> | null>(null);
  useEffect(() => {
    if (still || reduced) {
      setShown(value);
      return;
    }
    if (!active) {
      setShown(0);
      return;
    }
    ref.current?.stop();
    ref.current = animate(0, value, { duration: 1.5, delay, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setShown(v) });
    return () => ref.current?.stop();
  }, [active, still, reduced, value, delay]);
  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {format(shown)}
    </span>
  );
}

/** A bar that grows from the bottom (or left). */
export function Grow({ size, delay = 0, axis = "y", className = "", style }: { size: number; delay?: number; axis?: "x" | "y"; className?: string; style?: CSSProperties }) {
  const { active, still, reduced } = useCard();
  const dim = axis === "y" ? { height: size } : { width: size };
  if (still || reduced) return <div className={className} style={{ ...style, ...dim }} />;
  return (
    <motion.div
      className={className}
      style={{ ...style, ...dim, transformOrigin: axis === "y" ? "bottom" : "left" }}
      initial={axis === "y" ? { scaleY: 0 } : { scaleX: 0 }}
      animate={active ? (axis === "y" ? { scaleY: 1 } : { scaleX: 1 }) : axis === "y" ? { scaleY: 0 } : { scaleX: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 16, delay: active ? delay : 0 }}
    />
  );
}

export function VerifiedBadge({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-label="Verified">
      <path
        d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3 3.2.2z"
        fill="#1d9bf0"
      />
      <path d="M7.5 12.2l3 3 6-6.4" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Avatar that falls back to a monogram if the image is missing or fails. */
export function Avatar({ src, name, size = 48, className = "", style }: { src: string | null; name: string; size?: number; className?: string; style?: CSSProperties }) {
  const [failed, setFailed] = useState(false);
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <div className={`relative overflow-hidden rounded-full ${className}`} style={{ width: size, height: size, ...style }}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`${name}'s profile picture`} width={size} height={size} className="h-full w-full object-cover" onError={() => setFailed(true)} crossOrigin="anonymous" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5c8a] to-[#6b4dff] font-condensed text-white" style={{ fontSize: size * 0.5 }}>
          {initial}
        </div>
      )}
    </div>
  );
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Shrinks its content (via a scale factor passed to children) until it fits the box height.
 * Used by the word cloud, whose word lengths are unpredictable.
 */
export function FitBox({ height, className = "", children }: { height: number; className?: string; children: (k: number) => ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const [fontsTick, setFontsTick] = useState(0);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setFontsTick((t) => t + 1));
    return () => {
      live = false;
    };
  }, []);
  useIsoLayoutEffect(() => {
    setK(1);
  }, [fontsTick]);
  useIsoLayoutEffect(() => {
    const el = inner.current;
    if (el && el.offsetHeight > height && k > 0.5) setK((v) => Math.max(0.5, v * 0.92));
  }, [k, height, fontsTick]);
  return (
    <div className={`flex items-center justify-center overflow-hidden ${className}`} style={{ height }}>
      <div ref={inner} className="w-full">
        {children(k)}
      </div>
    </div>
  );
}
