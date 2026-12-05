"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { demoLiteStats, demoStats } from "@/lib/stats/demo";
import type { WrapStats } from "@/lib/stats/types";
import { meshBackground, THEMES } from "@/lib/themes";
import { Bubble, Caption } from "./decor";
import { LoadingScreen } from "./LoadingScreen";
import { Wordmark } from "./Logo";
import { StoryViewer } from "./story/StoryViewer";

type ErrorCode = "reconnect" | "capacity" | "rate_limited" | "x_rate_limited" | "x_error" | "not_configured" | "network";

const MESSAGES: Record<ErrorCode, { title: string; body: string; action: "reconnect" | "retry" | "demo" }> = {
  reconnect: { title: "Your session timed out", body: "For your privacy we only keep X access for a short time. Reconnect to finish your wrap.", action: "reconnect" },
  capacity: { title: "We're at capacity today", body: "Every wrap costs us real API credits, so there's a daily cap. Come back tomorrow, or peek at the demo.", action: "demo" },
  rate_limited: { title: "Slow down, speedrunner", body: "Too many tries in a short time. Give it a few minutes.", action: "retry" },
  x_rate_limited: { title: "X is catching its breath", body: "X's API asked us to slow down. Try again in a few minutes.", action: "retry" },
  x_error: { title: "X didn't answer", body: "Something went wrong talking to X. It's not you. Try again?", action: "retry" },
  not_configured: { title: "Not set up yet", body: "This site isn't connected to X yet. The demo works though.", action: "demo" },
  network: { title: "Connection hiccup", body: "We couldn't reach the server. Check your connection and retry.", action: "retry" },
};

export function WrapClient({ demo, lite = false, year, siteUrl }: { demo: boolean; lite?: boolean; year: number; siteUrl: string }) {
  const [stats, setStats] = useState<WrapStats | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [attempt, setAttempt] = useState(0);
  const started = useRef(-1);

  useEffect(() => {
    if (started.current === attempt) return;
    started.current = attempt;
    setError(null);
    const minDelay = new Promise((r) => setTimeout(r, demo ? 2200 : 3200));

    if (demo) {
      const s = lite ? demoLiteStats(year) : demoStats(year);
      minDelay.then(() => setStats(s));
      return;
    }

    (async () => {
      try {
        const res = await fetch("/api/wrap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
        });
        const data = (await res.json().catch(() => ({}))) as { stats?: WrapStats; error?: string };
        await minDelay;
        if (res.ok && data.stats) {
          setStats(data.stats);
          return;
        }
        if (data.error === "signed_out" || data.error === "not_following") {
          window.location.replace(data.error === "not_following" ? "/start?status=not_following" : "/start");
          return;
        }
        setError((data.error as ErrorCode) in MESSAGES ? (data.error as ErrorCode) : "x_error");
      } catch {
        await minDelay;
        setError("network");
      }
    })();
  }, [attempt, demo, lite, year]);

  if (stats) return <StoryViewer stats={stats} siteUrl={siteUrl} demo={demo} />;
  if (!error) return <LoadingScreen year={year} demo={demo} />;

  const m = MESSAGES[error];
  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center text-ink" style={{ background: meshBackground(THEMES.peach, 2) }}>
      <Link href="/" className="absolute left-5 top-5">
        <Wordmark size={18} />
      </Link>
      <Bubble size={28}>{m.title}</Bubble>
      <Caption className="mt-10 max-w-[420px]">{m.body}</Caption>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {m.action === "reconnect" && (
          <a href="/api/auth/login" className="hard-shadow rounded-full border-2 border-ink bg-ink px-6 py-3 font-semibold text-white">
            Reconnect X
          </a>
        )}
        {m.action === "retry" && (
          <button onClick={() => setAttempt((a) => a + 1)} className="hard-shadow rounded-full border-2 border-ink bg-ink px-6 py-3 font-semibold text-white">
            Try again
          </button>
        )}
        <Link href="/wrap?demo=1" className="hard-shadow rounded-full border-2 border-ink bg-white px-6 py-3 font-semibold">
          See the demo
        </Link>
      </div>
      <div aria-hidden className="grain" />
    </main>
  );
}
