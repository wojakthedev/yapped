"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { demoStats } from "@/lib/stats/demo";
import { themeForCard } from "@/lib/themes";
import { CARDS } from "./story/cards";
import { CARD_H, CARD_W } from "./story/kit";

const FAN = [
  { card: 3, rotate: -9, x: -150, y: 30, z: 1 },
  { card: 0, rotate: 0, x: 0, y: 0, z: 3 },
  { card: 6, rotate: 9, x: 150, y: 30, z: 2 },
];

/** A fan of three live demo cards for the hero. */
export function HeroCards({ year }: { year: number }) {
  const stats = useMemo(() => demoStats(year), [year]);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setActive(true), 350);
    return () => clearTimeout(t);
  }, []);
  const scale = 0.62;
  return (
    <div className="relative mx-auto h-[440px] w-full max-w-[560px] sm:h-[460px]" aria-label="Example story cards" role="img">
      {FAN.map((f, i) => {
        const { Component } = CARDS[f.card];
        return (
          <motion.div
            key={f.card}
            className="absolute left-1/2 top-1/2 overflow-hidden rounded-[20px] shadow-[0_30px_70px_-18px_rgba(0,0,0,0.8)] ring-1 ring-white/20"
            style={{ width: CARD_W * scale, height: CARD_H * scale, zIndex: f.z, marginLeft: (-CARD_W * scale) / 2, marginTop: (-CARD_H * scale) / 2 }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 80, rotate: 0, x: 0 }}
            animate={{ opacity: 1, y: f.y, rotate: f.rotate, x: f.x }}
            transition={{ type: "spring", stiffness: 120, damping: 16, delay: 0.15 + i * 0.12 }}
            whileHover={reduced ? undefined : { y: f.y - 14, rotate: f.rotate * 0.6, transition: { type: "spring", stiffness: 300, damping: 20 } }}
          >
            <div style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <Component stats={stats} theme={themeForCard(f.card, "mixed", { nightOwl: true })} index={f.card} total={CARDS.length} active={active} still={false} siteHost="yapped.site" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
