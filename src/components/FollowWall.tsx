"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { UNLOCK_COOKIE } from "@/lib/gate";
import { followIntent, OWNER } from "@/lib/owner";
import { XLogo } from "./FollowGate";
import { Wordmark } from "./Logo";
import { VerifiedBadge } from "./story/kit";


/**
 * Full-screen "follow to unlock" wall shown over the site until the visitor has opened the follow
 * page on X. This is the honour-system step; the real follow check happens on the server after
 * "Connect X".
 */
export function FollowWall({ year }: { year: number }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [followed, setFollowed] = useState(false);
  const enterRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (followed) enterRef.current?.focus();
  }, [followed]);

  function enter() {
    const secure = location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${UNLOCK_COOKIE}=1; max-age=${60 * 60 * 24 * 365}; path=/; samesite=lax${secure}`;
    setOpen(false);
    router.refresh();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/75 px-4 py-8 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="wall-title">
      <motion.section
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 170, damping: 20 }}
        className="relative w-full max-w-[420px] overflow-hidden rounded-[28px] border border-white/12 bg-[#08080a] px-6 pb-6 pt-8 text-white shadow-[0_40px_120px_-20px_rgba(29,155,240,0.35)] sm:px-8"
      >
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full opacity-70 blur-3xl" style={{ background: "radial-gradient(circle, #1d9bf0 0%, transparent 70%)" }} />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full opacity-50 blur-3xl" style={{ background: "radial-gradient(circle, #ff3d6e 0%, transparent 70%)" }} />
        <div aria-hidden className="grain grain-dark" />

        <div className="relative">
          <div className="flex items-center justify-between">
            <Wordmark size={18} color="#fff" />
            <span className="rounded-full border border-white/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">{year} recap</span>
          </div>

          <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-[20px] bg-white text-black" style={{ transform: "rotate(-6deg)", boxShadow: "5px 5px 0 #1d9bf0" }}>
            <svg viewBox="0 0 48 48" width="32" height="32" aria-hidden>
              <rect x="9" y="21" width="30" height="21" rx="6" fill="currentColor" />
              <path d="M16 21v-5a8 8 0 0 1 16 0v5" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="24" cy="30.5" r="3" fill="#fff" />
              <path d="M24 32v4" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <h1 id="wall-title" className="mt-5 font-display text-[32px] font-black leading-[1] tracking-[-0.05em]">
            Follow to unlock
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/65">Yapped is free. Follow the creator on X to open the site and get your {year} wrap.</p>

          <div className="mt-6 flex items-center gap-3 rounded-[18px] border border-white/10 bg-white/[0.05] p-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={OWNER.avatar} alt="" width={52} height={52} className="h-[52px] w-[52px] shrink-0 rounded-full object-cover ring-2 ring-white/80" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[16px] font-bold">
                {OWNER.name} {OWNER.verified && <VerifiedBadge size={16} />}
              </div>
              <div className="text-[14px] text-[#1d9bf0]">@{OWNER.username}</div>
              <p className="mt-0.5 truncate text-[13px] text-white/60">{OWNER.bio}</p>
            </div>
          </div>

          <a
            href={followIntent(OWNER.username)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setFollowed(true)}
            className="mt-5 flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-white text-[16px] font-bold text-black transition-transform hover:-translate-y-0.5"
          >
            <XLogo size={17} />
            Follow @{OWNER.username}
            {followed && (
              <svg viewBox="0 0 20 20" width="18" height="18" aria-label="opened">
                <circle cx="10" cy="10" r="9" fill="#00ba7c" />
                <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </a>
          <button
            ref={enterRef}
            type="button"
            onClick={enter}
            disabled={!followed}
            className="mt-3 flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#1d9bf0] text-[16px] font-bold text-white transition hover:bg-[#1a8cd8] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
          >
            {followed ? "I followed, let me in" : "Follow first to continue"}
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>

          <p className="mt-5 text-center text-[12px] leading-relaxed text-white/45">
            We check the follow again when you connect X. Not affiliated with X Corp.{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-white">
              Privacy
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-white">
              Terms
            </Link>
          </p>
        </div>
      </motion.section>
    </div>
  );
}
