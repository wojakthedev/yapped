"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { LOADING_LINES as lines } from "@/lib/copy";
import { AdSlot } from "./AdSlot";
import { GlossyChip, JellyStar, Ring, Sparkle } from "./decor";
import { Wordmark } from "./Logo";

export function LoadingScreen({ year, demo }: { year: number; demo?: boolean }) {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % lines.length), 2100);
    return () => clearInterval(t);
  }, [lines.length]);

  const chips = [
    { shape: "ball" as const, color: "#1d9bf0", r: -8 },
    { shape: "tile" as const, color: "#f91880", r: 6 },
    { shape: "ball" as const, color: "#ffc531", r: -4 },
    { shape: "tile" as const, color: "#7856ff", r: 9 },
  ];

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-black px-6 text-white">
      <div aria-hidden className="drift absolute -left-40 top-10 h-[520px] w-[520px] rounded-full opacity-50" style={{ background: "radial-gradient(circle, #1d9bf0 0%, transparent 65%)" }} />
      <div aria-hidden className="drift absolute -right-40 bottom-0 h-[520px] w-[520px] rounded-full opacity-45" style={{ background: "radial-gradient(circle, #f91880 0%, transparent 65%)", animationDelay: "-8s" }} />
      <JellyStar size={170} to="#ff3d6e" className="float absolute -left-12 bottom-10" style={{ ["--r" as string]: "-14deg" }} />
      <Ring size={120} color="#1d9bf0" className="float absolute -right-8 top-16" />
      <Sparkle size={26} className="absolute left-[18%] top-[20%]" />
      <Sparkle size={18} color="#f91880" className="absolute right-[22%] top-[70%]" />

      <div className="relative z-[1] flex flex-col items-center text-center">
        <Wordmark size={22} color="#fff" />
        <div className="mt-10 flex" aria-hidden>
          {chips.map((c, n) => (
            <motion.div
              key={n}
              className="-mx-1"
              animate={reduced ? undefined : { y: [0, -26, 0] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: n * 0.12, ease: "easeInOut" }}
            >
              <GlossyChip shape={c.shape} color={c.color} size={78} rotate={c.r}>
                {String(year)[n]}
              </GlossyChip>
            </motion.div>
          ))}
        </div>
        <h1 className="mt-10 font-display text-[28px] font-black leading-tight tracking-[-0.04em] sm:text-[36px]">
          {demo ? "Building the demo wrap" : "Wrapping your year"}
        </h1>
        <div className="mt-4 h-[56px] w-full max-w-[420px]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.p
              key={i}
              className="inline-block rounded-[14px] bg-white px-4 py-2.5 text-[16px] font-medium text-black"
              initial={{ opacity: 0, y: 10, rotate: -1 }}
              animate={{ opacity: 1, y: 0, rotate: -1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {lines[i]}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="mt-6 h-2 w-56 overflow-hidden rounded-full bg-white/15">
          <motion.div
            className="h-full rounded-full bg-[linear-gradient(90deg,#1d9bf0,#7856ff,#f91880)]"
            initial={{ width: "8%" }}
            animate={{ width: "92%" }}
            transition={{ duration: demo ? 2 : 14, ease: [0.2, 0.7, 0.3, 1] }}
          />
        </div>
      </div>
      <AdSlot id="loading" className="absolute bottom-6 left-1/2 -translate-x-1/2 px-6" />
      <div aria-hidden className="grain grain-dark" />
    </main>
  );
}
