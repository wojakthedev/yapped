"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { GateError } from "@/lib/gate";
import { followIntent, OWNER } from "@/lib/owner";
import { meshBackground, THEMES } from "@/lib/themes";
import { Coil, GlossyChip, JellyStar, Ring, Sparkle } from "./decor";
import { Wordmark } from "./Logo";
import { VerifiedBadge } from "./story/kit";

const ERROR_TEXT: Record<GateError, string> = {
  denied: "You cancelled the X sign in. No worries, nothing was shared.",
  state: "That sign in link expired or was opened twice. Please connect again.",
  rate_limited: "Lots of people are yapping right now. Give it a minute and try again.",
  not_configured: "Sign in with X isn't switched on for this site yet. You can still try the demo.",
  capacity: "X isn't letting us read accounts right now. Please try again a bit later, or try the demo.",
  oauth: "X didn't accept that sign in. Please connect again.",
  x_error: "X had a hiccup on their side. Please try again in a moment.",
  reconnect: "Your X connection expired. Please connect again.",
};

export function XLogo({ size = 18, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden fill={color}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function Lock() {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden>
      <rect x="9" y="21" width="30" height="21" rx="6" fill="#fff" stroke="#0d0b14" strokeWidth="3" />
      <path d="M16 21v-5a8 8 0 0 1 16 0v5" fill="none" stroke="#0d0b14" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="24" cy="30.5" r="3" fill="#0d0b14" />
      <path d="M24 32v4" stroke="#0d0b14" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

type Props = {
  year: number;
  owner: string;
  configured: boolean;
  signedInAs: { name: string; username: string; canRecheck: boolean } | null;
  notFollowing: boolean;
  error: GateError | null;
  /** Visitor already passed the follow wall (yp_follow cookie). */
  unlocked?: boolean;
};

export function FollowGate({ year, owner, configured, signedInAs, notFollowing, error, unlocked = false }: Props) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [followed, setFollowed] = useState(unlocked && !notFollowing);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(error ? ERROR_TEXT[error] : null);
  const [mustReconnect, setMustReconnect] = useState(error === "reconnect" || Boolean(signedInAs && !signedInAs.canRecheck));
  const username = owner || OWNER.username;

  async function checkAgain() {
    setChecking(true);
    setNote(null);
    try {
      const res = await fetch("/api/follow/verify", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      const body = (await res.json().catch(() => ({}))) as { status?: string; error?: string };
      if (body.status === "ok" || body.status === "honor") {
        router.push("/wrap");
        return;
      }
      if (body.status === "no") setNote("Still not seeing the follow. X can take a few seconds to catch up, so give it a moment and check again.");
      else if (body.error === "reconnect" || body.error === "signed_out") {
        setMustReconnect(true);
        setNote(ERROR_TEXT.reconnect);
      } else if (body.error === "rate_limited") setNote("You've checked a lot in a short time. Wait a few minutes, then try again.");
      else if (body.error === "capacity") setNote(ERROR_TEXT.capacity);
      else setNote(ERROR_TEXT.x_error);
    } catch {
      setNote("Couldn't reach Yapped. Check your connection and try again.");
    } finally {
      setChecking(false);
    }
  }

  async function signOut() {
    await fetch("/api/data", { method: "DELETE" }).catch(() => null);
    router.refresh();
    setMustReconnect(false);
    setNote(null);
  }

  const recheckMode = Boolean(signedInAs) && notFollowing && !mustReconnect;

  return (
    <main className="relative min-h-[100dvh] overflow-hidden text-ink" style={{ background: meshBackground(THEMES.lilac, 9) }}>
      <div aria-hidden className="drift absolute -left-32 top-10 h-[460px] w-[460px] rounded-full" style={{ background: "radial-gradient(circle, #ff9ec0 0%, transparent 65%)" }} />
      <div aria-hidden className="drift absolute -right-40 bottom-0 h-[520px] w-[520px] rounded-full" style={{ background: "radial-gradient(circle, #8fc2ff 0%, transparent 65%)", animationDelay: "-9s" }} />

      <header className="relative z-10 mx-auto flex max-w-[1100px] items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Yapped home">
          <Wordmark size={22} />
        </Link>
        <Link href="/wrap?demo=1" className="rounded-full px-3 py-2 text-[14px] font-semibold hover:bg-white/60">
          See a demo
        </Link>
      </header>

      <div className="relative z-10 mx-auto flex max-w-[1100px] justify-center px-4 pb-16 pt-8 sm:pt-12">
        <div className="relative w-full max-w-[460px]">
          <JellyStar size={96} to="#ffb800" from="#ffe07a" className="float absolute -right-8 -top-10 z-20 hidden sm:block" style={{ ["--r" as string]: "16deg" }} />
          <Coil size={70} color="#ff3d6e" className="float absolute -left-12 bottom-24 z-20 hidden sm:block" style={{ animationDelay: "-3s" }} />
          <Ring size={70} color="#c8ff3d" className="float absolute -bottom-7 -right-6 z-0" style={{ animationDelay: "-1s" }} />

          <motion.section
            aria-labelledby="gate-title"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 160, damping: 20 }}
            className="relative z-10 overflow-hidden rounded-[30px] border-[2.5px] border-ink bg-[#0d0b14] px-6 pb-7 pt-12 text-white sm:px-8"
            style={{ boxShadow: "8px 8px 0 #ff3d6e" }}
          >
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full opacity-70 blur-2xl" style={{ background: "radial-gradient(circle, #5b3cff 0%, transparent 70%)" }} />
            <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full opacity-60 blur-2xl" style={{ background: "radial-gradient(circle, #ff3d6e 0%, transparent 70%)" }} />
            <div aria-hidden className="grain grain-dark" />

            <div className="relative">
              <div className="mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-[22px] border-[2.5px] border-white/90 bg-[#ffd23f] shadow-[0_10px_30px_-8px_rgba(255,210,63,0.6)]" style={{ transform: "rotate(-6deg)" }}>
                <Lock />
              </div>
              <h1 id="gate-title" className="mt-6 text-center font-display text-[30px] font-black leading-[1.02] tracking-[-0.05em] sm:text-[34px]">
                {recheckMode ? "Almost there" : "Follow to unlock"}
              </h1>
              <p className="mx-auto mt-3 max-w-[340px] text-center text-[15px] leading-relaxed text-white/70">
                {recheckMode
                  ? `Signed in as @${signedInAs?.username}, but we can't see the follow yet.`
                  : `Yapped is free. Follow the creator, then connect X so we can check and build your ${year} wrap.`}
              </p>

              {/* owner */}
              <div className="mt-6 flex items-start gap-3 rounded-[20px] border border-white/15 bg-white/[0.06] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={OWNER.avatar} alt="" width={52} height={52} className="h-[52px] w-[52px] shrink-0 rounded-full border-2 border-white/80 object-cover" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[16px] font-bold">
                    {OWNER.name} {OWNER.verified && <VerifiedBadge size={16} />}
                  </div>
                  <div className="text-[14px] text-white/55">@{username}</div>
                  <p className="mt-1.5 text-[13.5px] leading-snug text-white/80">{OWNER.bio}</p>
                </div>
              </div>

              {/* step 1 */}
              <a
                href={followIntent(username)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFollowed(true)}
                className="mt-5 flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-white text-[16px] font-bold text-[#0d0b14] transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <XLogo size={17} />
                Follow @{username}
                {followed && (
                  <svg viewBox="0 0 20 20" width="18" height="18" aria-label="opened">
                    <circle cx="10" cy="10" r="9" fill="#21c07a" />
                    <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </a>

              {/* step 2 */}
              {recheckMode ? (
                <button
                  type="button"
                  onClick={checkAgain}
                  disabled={checking}
                  className="mt-3 flex h-[54px] w-full items-center justify-center gap-2 rounded-full border-2 border-white bg-[#ff3d6e] text-[16px] font-bold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-70"
                >
                  {checking ? "Checking…" : "I followed, check again"}
                </button>
              ) : configured ? (
                <a
                  href="/api/auth/login"
                  className={`mt-3 flex h-[54px] w-full items-center justify-center gap-2 rounded-full border-2 text-[16px] font-bold transition-all hover:-translate-y-0.5 ${followed || mustReconnect ? "border-white bg-[#ff3d6e] text-white" : "border-white/30 bg-transparent text-white"}`}
                >
                  {mustReconnect ? "Reconnect X" : followed ? "Done, connect X to verify" : "Connect X to verify"}
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </a>
              ) : (
                <div className="mt-3 flex h-[54px] w-full items-center justify-center rounded-full border-2 border-dashed border-white/30 text-[14px] text-white/60">X sign in isn&apos;t set up yet</div>
              )}

              {note && (
                <p role="alert" className="mt-4 rounded-2xl border border-[#ffd23f]/40 bg-[#ffd23f]/10 px-4 py-3 text-[14px] leading-snug text-[#ffe9a3]">
                  {note}
                </p>
              )}

              <ul className="mt-5 space-y-1.5 text-[12.5px] text-white/55">
                <li>· Read-only access. We never post, like or follow for you.</li>
                <li>· Only your own account is read. Stats are deleted after 24 hours.</li>
              </ul>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[13px] text-white/60">
                {signedInAs ? (
                  <span>
                    @{signedInAs.username} ·{" "}
                    <button type="button" onClick={signOut} className="underline underline-offset-2 hover:text-white">
                      Not you? Sign out
                    </button>
                  </span>
                ) : (
                  <Link href="/privacy" className="underline underline-offset-2 hover:text-white">
                    How we use your data
                  </Link>
                )}
                <Link href="/wrap?demo=1" className="font-semibold text-white hover:underline">
                  Just looking? Try the demo
                </Link>
              </div>
            </div>
          </motion.section>

          <div className="relative z-10 mt-8 flex items-center justify-center gap-3 text-[13px] font-medium text-[#3d2a5c]">
            <GlossyChip shape="ball" color="#2f5bff" size={30}>
              1
            </GlossyChip>
            Follow
            <Sparkle size={12} color="#3d2a5c" />
            <GlossyChip shape="tile" color="#ff3d6e" size={30}>
              2
            </GlossyChip>
            Connect
            <Sparkle size={12} color="#3d2a5c" />
            <GlossyChip shape="ball" color="#8b5cff" size={30}>
              3
            </GlossyChip>
            Yap
          </div>
        </div>
      </div>
      <div aria-hidden className="grain" />
    </main>
  );
}
