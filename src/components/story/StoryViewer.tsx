"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { hourLabel } from "@/lib/copy";
import { cardToBlob, downloadBlob, shareFiles, tweetIntent, zipBlobs } from "@/lib/export";
import type { WrapStats } from "@/lib/stats/types";
import { ALL_THEME_IDS, meshBackground, themeForCard, THEMES, type ThemeChoice } from "@/lib/themes";
import { Mark } from "../Logo";
import { CARDS as FULL_CARDS } from "./cards";
import { LITE_CARDS } from "./liteCards";
import { CARD_H, CARD_W, type CardProps } from "./kit";

const DURATION_MS = 7000;
const ARCHIVE_CARDS = FULL_CARDS.filter((card) => card.id !== "most-viewed");

function useLocal<T extends string>(key: string, initial: T, allowed: readonly T[]): [T, (v: T) => void] {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    const saved = localStorage.getItem(key) as T | null;
    if (saved && allowed.includes(saved)) setV(saved);
  }, [key, allowed]);
  const set = useCallback(
    (next: T) => {
      setV(next);
      try {
        localStorage.setItem(key, next);
      } catch {}
    },
    [key],
  );
  return [v, set];
}

const THEME_CHOICES: ThemeChoice[] = ["mixed", ...ALL_THEME_IDS];

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const I = {
  close: "M6 6l12 12M18 6L6 18",
  pause: "M8 5v14M16 5v14",
  play: "M7 4.5v15l12-7.5z",
  download: "M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14",
  share: "M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M12 3v12M12 3L7.5 7.5M12 3l4.5 4.5",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  zip: "M8 3h8l4 4v14H4V3h4zm2 0v4m0 2v2m0 2v2",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  x: "M4 4l16 16M20 4L4 20",
};

function XLogo({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden fill="currentColor">
      <path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.34l4.37 5.78L17.75 3zm-1.08 16.2h1.7L7.4 4.72H5.57L16.67 19.2z" />
    </svg>
  );
}

export function StoryViewer({ stats, siteUrl, demo }: { stats: WrapStats; siteUrl: string; demo: boolean }) {
  const CARDS: readonly { id: string; title: string; Component: (p: CardProps) => ReactNode; themeIndex?: number }[] =
    stats.lite ? LITE_CARDS : stats.source === "archive" ? ARCHIVE_CARDS : FULL_CARDS;
  const total = CARDS.length;
  const reduced = Boolean(useReducedMotion());
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [userPaused, setUserPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [zipDone, setZipDone] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [themeChoice, setThemeChoice] = useLocal<ThemeChoice>("yp_theme", "mixed", THEME_CHOICES);
  const [hidden, setHidden] = useState(false);
  const autoOpened = useRef(false);

  const siteHost = useMemo(() => {
    try {
      return new URL(siteUrl).host;
    } catch {
      return "yapped";
    }
  }, [siteUrl]);
  const nightOwl = stats.rhythm.id === "night-owl";
  const styleAt = (i: number) => {
    const themeIndex = CARDS[i].themeIndex ?? i;
    return { theme: themeForCard(themeIndex, themeChoice, { nightOwl }), themeIndex };
  };
  const { theme, themeIndex } = styleAt(index);
  const last = index === total - 1;
  const paused = userPaused || holding || sheet || hidden || exporting || reduced || last;

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(total - 1, to));
      if (next === index) return;
      setDir(next > index ? 1 : -1);
      setIndex(next);
    },
    [index, total],
  );
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  // Open the share sheet once when the viewer reaches the last card (mobile).
  useEffect(() => {
    if (last && !autoOpened.current && window.matchMedia("(max-width: 1023px)").matches) {
      autoOpened.current = true;
      const t = setTimeout(() => setSheet(true), 1400);
      return () => clearTimeout(t);
    }
  }, [last]);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setUserPaused((p) => !p);
      } else if (e.key === "Escape") setSheet(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // ---------- sizing ----------
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.max(0.4, Math.min(width / CARD_W, height / CARD_H)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ---------- tap / hold / swipe ----------
  const press = useRef<{ x: number; y: number; t: number; timer: ReturnType<typeof setTimeout> | null } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const timer = setTimeout(() => setHolding(true), 220);
    press.current = { x: e.clientX, y: e.clientY, t: Date.now(), timer };
  };
  const endPress = (e: React.PointerEvent, cancelled = false) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (p.timer) clearTimeout(p.timer);
    const wasHold = Date.now() - p.t > 220;
    setHolding(false);
    if (cancelled) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
      return;
    }
    if (wasHold) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.33) prev();
    else next();
  };

  // ---------- export ----------
  const exportRefs = useRef<(HTMLDivElement | null)[]>([]);
  const withExportStage = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    setExporting(true);
    try {
      // Wait for the off-screen stage to mount and paint.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))));
      return await fn();
    } finally {
      setExporting(false);
    }
  }, []);

  const fileName = (i: number) => `yapped-${stats.year}-${String(i + 1).padStart(2, "0")}-${CARDS[i].id}.png`;

  const renderCard = useCallback(
    async (i: number) => {
      const node = exportRefs.current[i];
      if (!node) throw new Error("not mounted");
      return cardToBlob(node);
    },
    [],
  );

  const downloadCurrent = async () => {
    setBusy("card");
    try {
      const blob = await withExportStage(() => renderCard(index));
      downloadBlob(blob, fileName(index));
      setToast("Card saved");
    } catch {
      setToast("Couldn't export that card. Try again?");
    } finally {
      setBusy(null);
    }
  };

  const downloadAll = async () => {
    setBusy("all");
    setZipDone(0);
    try {
      const zip = await withExportStage(async () => {
        const files: { name: string; blob: Blob }[] = [];
        for (let i = 0; i < total; i++) {
          files.push({ name: fileName(i), blob: await renderCard(i) });
          setZipDone(i + 1);
        }
        return zipBlobs(files);
      });
      downloadBlob(zip, `yapped-${stats.year}-${stats.profile.username.replace(/[^A-Za-z0-9_]/g, "")}.zip`);
      setToast(`All ${total} cards saved`);
    } catch {
      setToast("Couldn't build the zip. Try again?");
    } finally {
      setBusy(null);
    }
  };

  const shareText = demo
    ? `Just tried Yapped, a story-style year in review for X. Get yours:`
    : stats.lite
      ? `${stats.profile.accountAgeYears ?? 0} years on X, ${stats.lite.lifetimePosts.toLocaleString("en-US")} posts, and I'm officially a ${stats.personality.title}. Get yours:`
      : `My ${stats.year} on X, yapped: ${stats.totals.posts} posts${stats.peakHour ? `, peak hour ${hourLabel(stats.peakHour.hour)}` : ""}, and I'm officially a ${stats.personality.title}. Get yours:`;

  const shareOnX = () => {
    window.open(tweetIntent(shareText, siteUrl), "_blank", "noopener,noreferrer");
  };

  const shareImage = async () => {
    setBusy("share");
    try {
      const blob = await withExportStage(() => renderCard(index));
      const ok = await shareFiles([new File([blob], fileName(index), { type: "image/png" })], shareText, siteUrl);
      if (!ok) {
        downloadBlob(blob, fileName(index));
        setToast("Saved. Attach it to your post on X.");
      }
    } catch {
      setToast("Couldn't share that card.");
    } finally {
      setBusy(null);
    }
  };

  const [canShareFiles, setCanShareFiles] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    try {
      setCanShareFiles(Boolean(nav.canShare?.({ files: [new File([new Blob(["x"])], "x.png", { type: "image/png" })] })));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  const deleteData = async () => {
    if (!window.confirm("Delete your wrap and sign out? Your cached stats are removed right away.")) return;
    setBusy("delete");
    try {
      if (!demo) await fetch("/api/data", { method: "DELETE" });
    } finally {
      window.location.href = "/?deleted=1";
    }
  };

  const Card = CARDS[index].Component;
  const cardProps = { stats, total, siteHost };

  // ---------- pieces ----------
  const Unlock = stats.lite && !demo ? (
    <Link href="/wrap/archive" className="block rounded-[18px] border-2 border-[#ffd23f] bg-[#ffd23f]/10 p-4 transition hover:bg-[#ffd23f]/20">
      <div className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#ffd23f]">Unlock your full wrap, free</div>
      <p className="mt-1 text-[13px] leading-snug text-white/75">Add your X archive to get your most liked posts, your circle, busiest month and more. It&apos;s read on your device only.</p>
    </Link>
  ) : null;
  const ThemePicker = (
    <div role="radiogroup" aria-label="Card colours" className="flex flex-wrap gap-2">
      {THEME_CHOICES.map((id) => {
        const t = id === "mixed" ? null : THEMES[id];
        const selected = themeChoice === id;
        return (
          <button
            key={id}
            role="radio"
            aria-checked={selected}
            aria-label={id === "mixed" ? "Mixed colours" : t!.name}
            title={id === "mixed" ? "Mixed" : t!.name}
            onClick={() => setThemeChoice(id)}
            className={`h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${selected ? "border-white ring-2 ring-white/40" : "border-white/20"}`}
            style={{
              background:
                id === "mixed"
                  ? "conic-gradient(#86c8ff, #ffae94, #86eccb, #ffde5c, #cdacff, #79cdee, #86c8ff)"
                  : `radial-gradient(circle at 30% 30%, ${t!.blobs[0]}, ${t!.blobs[1]} 60%, ${t!.base})`,
            }}
          />
        );
      })}
    </div>
  );

  const ActionButtons = ({ compact = false }: { compact?: boolean }) => (
    <div className="flex flex-col gap-2.5">
      <button onClick={shareOnX} className="flex h-12 items-center justify-center gap-2 rounded-full bg-white font-semibold text-ink transition hover:bg-white/90">
        <XLogo /> Share on X
      </button>
      {canShareFiles && (
        <button onClick={shareImage} disabled={!!busy} className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 font-semibold text-white transition hover:bg-white/10 disabled:opacity-60">
          <Icon d={I.share} size={18} /> {busy === "share" ? "Preparing..." : "Share this card's image"}
        </button>
      )}
      <div className={`grid gap-2.5 ${compact ? "grid-cols-2" : "grid-cols-2"}`}>
        <button onClick={downloadCurrent} disabled={!!busy} className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 text-[14px] font-semibold text-white transition hover:bg-white/10 disabled:opacity-60">
          <Icon d={I.download} size={18} /> {busy === "card" ? "Saving..." : "This card"}
        </button>
        <button onClick={downloadAll} disabled={!!busy} className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 text-[14px] font-semibold text-white transition hover:bg-white/10 disabled:opacity-60">
          <Icon d={I.zip} size={18} /> {busy === "all" ? `Saving ${zipDone}/${total}…` : `All ${total} (.zip)`}
        </button>
      </div>
      <p className="text-[12px] leading-snug text-white/60">
        X doesn&apos;t let websites attach images to your post. Download your cards first, then add them to the post yourself.
      </p>
    </div>
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0d0b14] text-white">
      {/* ambient backdrop */}
      <AnimatePresence initial={false}>
        <motion.div
          key={theme.id}
          aria-hidden
          className="absolute inset-[-10%]"
          style={{ background: meshBackground(theme, themeIndex), filter: "blur(60px) saturate(1.2)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: theme.dark ? 0.55 : 0.42 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        />
      </AnimatePresence>
      <div aria-hidden className="grain grain-dark" />

      <div className="relative mx-auto flex h-full w-full max-w-[1180px] flex-col lg:flex-row lg:items-center lg:justify-center lg:gap-10 lg:px-8">
        {/* ---------- story column ---------- */}
        <div className="relative flex min-h-0 flex-1 flex-col lg:h-[min(92vh,880px)] lg:max-w-[520px] lg:flex-none lg:basis-[520px]">
          {/* top bar */}
          <div className="relative z-20 px-3 pt-[max(10px,env(safe-area-inset-top))] lg:px-[54px]">
            <div className="flex gap-1" aria-hidden>
              {CARDS.map((c, i) => (
                <div key={c.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                  <div
                    key={`${i}-${index}`}
                    className="h-full origin-left rounded-full bg-white"
                    style={
                      i < index
                        ? { transform: "scaleX(1)" }
                        : i > index
                          ? { transform: "scaleX(0)" }
                          : reduced || last
                            ? { transform: "scaleX(1)" }
                            : { animation: `story-fill ${DURATION_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }
                    }
                    onAnimationEnd={i === index ? next : undefined}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2 rounded-full py-1 pr-2" aria-label="Yapped home">
                <Mark size={26} />
                <span className="font-display text-[15px] font-extrabold tracking-[-0.03em]">yapped</span>
                {demo && <span className="rounded-full bg-[#ffd23f] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">Demo</span>}
              </Link>
              <div className="flex items-center gap-1">
                <button onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? "Play" : "Pause"} aria-pressed={userPaused} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10">
                  <Icon d={userPaused ? I.play : I.pause} />
                </button>
                <Link href="/" aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10">
                  <Icon d={I.close} />
                </Link>
              </div>
            </div>
          </div>

          {/* card stage */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-2 pt-1 lg:px-0">
            <button onClick={prev} disabled={index === 0} aria-label="Previous card" className="absolute left-0 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/5 backdrop-blur transition hover:bg-white/15 disabled:opacity-30 lg:flex">
              <Icon d={I.left} />
            </button>
            <button onClick={next} disabled={last} aria-label="Next card" className="absolute right-0 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/5 backdrop-blur transition hover:bg-white/15 disabled:opacity-30 lg:flex">
              <Icon d={I.right} />
            </button>

            <div ref={stageRef} className="relative h-full w-full lg:mx-[54px]">
              <div className="absolute left-1/2 top-1/2" style={{ width: CARD_W * scale, height: CARD_H * scale, transform: "translate(-50%, -50%)" }}>
                <div
                  className="relative h-full w-full touch-pan-y select-none overflow-hidden rounded-[22px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/15"
                  onPointerDown={onPointerDown}
                  onPointerUp={(e) => endPress(e)}
                  onPointerCancel={(e) => endPress(e, true)}
                  onPointerLeave={(e) => press.current && endPress(e, true)}
                  onContextMenu={(e) => e.preventDefault()}
                  role="region"
                  aria-roledescription="story card"
                  aria-label={`Card ${index + 1} of ${total}: ${CARDS[index].title}`}
                >
                  <AnimatePresence initial={false} custom={dir} mode="popLayout">
                    <motion.div
                      key={index}
                      custom={dir}
                      className="absolute left-0 top-0 origin-top-left"
                      style={{ width: CARD_W, height: CARD_H, scale }}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, x: dir * 60 * scale }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, x: -dir * 60 * scale }}
                      transition={{ duration: reduced ? 0.15 : 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Card {...cardProps} theme={theme} themeIndex={themeIndex} index={index} active={true} still={false} />
                    </motion.div>
                  </AnimatePresence>
                  {(userPaused || holding) && !last && (
                    <div aria-hidden className="pointer-events-none absolute right-3 top-14 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold">
                      Paused
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <p className="sr-only" aria-live="polite">
            {`Card ${index + 1} of ${total}: ${CARDS[index].title}`}
          </p>

          {/* mobile toolbar */}
          <div className="relative z-20 flex items-center justify-between gap-3 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-2 lg:hidden">
            <button onClick={downloadCurrent} disabled={!!busy} aria-label="Download this card" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-50">
              <Icon d={I.download} />
            </button>
            <button onClick={() => setSheet(true)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white px-6 text-[16px] font-semibold text-ink">
              Share this story
            </button>
            <button onClick={() => setSheet(true)} aria-label="More options" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20">
              <Icon d={I.more} size={24} />
            </button>
          </div>
        </div>

        {/* ---------- desktop side panel ---------- */}
        <aside className="relative z-20 hidden w-[400px] shrink-0 flex-col gap-5 rounded-[28px] border border-white/10 bg-black/70 p-7 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl lg:flex">
          <div>
            <div className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/60">
              Card {index + 1} / {total}
            </div>
            <h1 className="mt-1 font-display text-[30px] font-extrabold leading-tight tracking-[-0.04em]">{CARDS[index].title}</h1>
            <p className="mt-1 text-[14px] text-white/70">
              @{stats.profile.username} · {stats.lite ? `${stats.lite.lifetimePosts.toLocaleString("en-US")} posts all time` : `${stats.totals.posts} posts`} · {stats.year}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {CARDS.map((c, i) => (
              <button key={c.id} onClick={() => go(i)} aria-current={i === index} className={`rounded-full border px-3 py-1.5 text-[13px] transition ${i === index ? "border-white bg-white/15" : "border-white/15 text-white/75 hover:border-white/40"}`}>
                {c.title}
              </button>
            ))}
          </div>
          <ActionButtons />
          {Unlock}
          <div className="space-y-2">
            <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/60">Card colours</div>
            {ThemePicker}
          </div>
          <div className="flex items-center justify-end gap-3">
            <button onClick={deleteData} className="flex items-center gap-1.5 text-[13px] text-white/70 underline-offset-4 hover:text-white hover:underline">
              <Icon d={I.trash} size={16} /> Delete my data
            </button>
          </div>
          <p className="text-[12px] text-white/45">Tap or use ← → to flip cards. Space pauses.</p>
        </aside>
      </div>

      {/* ---------- mobile sheet ---------- */}
      <AnimatePresence>
        {sheet && (
          <>
            <motion.div key="scrim" className="fixed inset-0 z-30 bg-black/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <motion.div
              key="sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Share and download"
              className="fixed inset-x-0 bottom-0 z-40 max-h-[85vh] overflow-y-auto rounded-t-[28px] border-t border-white/10 bg-[#17132a] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 lg:hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/20" />
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[20px] font-extrabold tracking-[-0.03em]">Share your wrap</h2>
                <button onClick={() => setSheet(false)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                  <Icon d={I.close} size={18} />
                </button>
              </div>
              <ActionButtons compact />
              {Unlock && <div className="mt-4">{Unlock}</div>}
              <div className="mt-5 space-y-2">
                <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/60">Card colours</div>
                {ThemePicker}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                <button onClick={deleteData} className="flex items-center gap-1.5 text-[13px] text-white/70 underline underline-offset-4">
                  <Icon d={I.trash} size={16} /> Delete my data
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* toast */}
      <AnimatePresence>
        {toast && (
          <motion.div role="status" className="fixed left-1/2 top-6 z-50 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-ink shadow-xl" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* off-screen export stage (still renders, no animation) */}
      {exporting && (
        <ExportPortal>
          {CARDS.map(({ id, Component }, i) => (
            <div key={id} ref={(el) => void (exportRefs.current[i] = el)} style={{ width: CARD_W, height: CARD_H }}>
              <Component {...cardProps} {...styleAt(i)} index={i} active still />
            </div>
          ))}
        </ExportPortal>
      )}
    </div>
  );
}

function ExportPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: CARD_W, pointerEvents: "none" }}>
      {children}
    </div>,
    document.body,
  );
}
