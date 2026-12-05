"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { followIntent, OWNER } from "@/lib/owner";
import { XLogo } from "./FollowGate";
import { VerifiedBadge } from "./story/kit";

const HIDE_KEY = "yp_followcard_hidden";
const HIDE_FOR_MS = 3 * 24 * 60 * 60 * 1000;

/** Floating "follow me on X" card, bottom right. Dismissing it hides it for 3 days. */
export function FollowCard({ delayMs = 2500 }: { delayMs?: number }) {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hiddenAt = Number(localStorage.getItem(HIDE_KEY) ?? 0);
    if (Date.now() - hiddenAt < HIDE_FOR_MS) return;
    const t = setTimeout(() => setShow(true), delayMs);
    return () => clearTimeout(t);
  }, [delayMs]);

  function close() {
    localStorage.setItem(HIDE_KEY, String(Date.now()));
    setShow(false);
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.aside
          aria-label={`Follow @${OWNER.username} on X`}
          className="fixed inset-x-3 bottom-3 z-[70] rounded-[26px] border border-black/5 bg-white p-4 text-black sm:p-5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.45)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[340px]"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
        >
          <button type="button" onClick={close} aria-label="Close" className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full text-black/50 transition hover:bg-black/5 hover:text-black">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={OWNER.avatar} alt="" width={56} height={56} className="h-11 w-11 rounded-full object-cover sm:h-14 sm:w-14" />
          <div className="mt-3 flex items-center gap-1.5 text-[14.5px]">
            <span className="font-bold">{OWNER.name}</span>
            {OWNER.verified && <VerifiedBadge size={15} />}
            <span className="text-[#1d9bf0]">@{OWNER.username}</span>
          </div>
          <div className="mt-0.5 hidden font-mono text-[11.5px] text-black/55 sm:block">{OWNER.bio}</div>

          <h2 className="mt-2 font-display text-[18px] sm:mt-3 sm:text-[21px] font-extrabold leading-[1.12] tracking-[-0.04em]">Get the next free AI tool first.</h2>
          <p className="mt-1.5 hidden text-[14px] leading-snug text-black/65 sm:block">New builds, AI tools and vibe coding tips, posted on X.</p>

          <a
            href={followIntent(OWNER.username)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex h-11 w-full sm:mt-4 sm:h-12 items-center justify-center gap-2 rounded-full bg-black text-[15px] font-bold text-white transition hover:bg-black/85"
          >
            <XLogo size={15} /> Follow @{OWNER.username}
          </a>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
