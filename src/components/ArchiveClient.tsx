"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ArchiveError, readArchive } from "@/lib/archive";
import { computeStats } from "@/lib/stats/compute";
import type { RawProfile, WrapStats } from "@/lib/stats/types";
import { meshBackground, THEMES } from "@/lib/themes";
import { Bubble, Caption } from "./decor";
import { Wordmark } from "./Logo";
import { StoryViewer } from "./story/StoryViewer";

type Phase = { kind: "idle" } | { kind: "reading"; name: string } | { kind: "error"; message: string };

const STEPS = [
  "On X, open Settings → Your account → Download an archive of your data.",
  "Confirm your password. X emails you when it's ready (usually within 24 hours).",
  "Download the .zip and drop it here. It's read on your device and never uploaded.",
];

export function ArchiveClient({ uid, profile, year, siteUrl }: { uid: string; profile: RawProfile; year: number; siteUrl: string }) {
  const [stats, setStats] = useState<WrapStats | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const handle = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      if (!/\.zip$/i.test(file.name)) {
        setPhase({ kind: "error", message: "Please choose the .zip file X sent you (not a single file from inside it)." });
        return;
      }
      setPhase({ kind: "reading", name: file.name });
      try {
        const { account, posts } = await readArchive(file);
        if (!account) {
          setPhase({ kind: "error", message: "This archive is missing data/account.js, so we can't confirm it's yours." });
          return;
        }
        if (account.accountId !== uid) {
          setPhase({ kind: "error", message: `This archive belongs to @${account.username}. You're signed in as @${profile.username}, and you can only wrap your own account.` });
          return;
        }
        const s = computeStats({
          profile,
          posts,
          year,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          cap: posts.length,
          capped: false,
          repostsIncluded: true,
          avatarUrl: profile.profile_image_url ?? null,
          source: "archive",
        });
        if (s.totals.posts === 0) {
          setPhase({ kind: "error", message: `No posts from ${year} in this archive. If you requested it a while ago, download a fresh one.` });
          return;
        }
        setStats(s);
      } catch (err) {
        setPhase({ kind: "error", message: err instanceof ArchiveError ? err.message : "Couldn't read that archive. Make sure it's the .zip X sent you." });
      }
    },
    [uid, profile, year],
  );

  if (stats) return <StoryViewer stats={stats} siteUrl={siteUrl} demo={false} />;

  const reading = phase.kind === "reading";
  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center overflow-hidden px-5 pb-16 pt-24 text-ink" style={{ background: meshBackground(THEMES.lemon, 3) }}>
      <Link href="/wrap" className="absolute left-5 top-5">
        <Wordmark size={18} />
      </Link>

      <Bubble size={26}>
        Unlock your
        <br />
        full wrap
      </Bubble>
      <Caption className="mt-8 max-w-[460px]">Your X archive has every post you made, with likes and reposts. We use it to build your most liked posts, your circle and your year in numbers. Free.</Caption>

      <div
        role="button"
        tabIndex={0}
        aria-label="Choose your X archive zip"
        aria-busy={reading}
        onClick={() => !reading && input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !reading && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!reading) void handle(e.dataTransfer.files[0]);
        }}
        className={`hard-shadow mt-8 flex w-full max-w-[460px] cursor-pointer flex-col items-center rounded-[24px] border-[2.5px] border-dashed border-ink px-6 py-10 text-center transition ${drag ? "bg-white" : "bg-white/70 hover:bg-white"}`}
      >
        <div className="font-condensed text-[30px] uppercase leading-none">{reading ? "Reading your archive…" : "Drop your archive .zip"}</div>
        <div className="mt-2 font-body text-[14px] font-medium opacity-75">{reading ? phase.name : "or tap to choose it"}</div>
        <input
          ref={input}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => {
            void handle(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {phase.kind === "error" && (
        <p role="alert" className="mt-4 max-w-[460px] rounded-[14px] border-2 border-ink bg-[#ffb3c1] px-4 py-3 text-center font-body text-[14px] font-semibold">
          {phase.message}
        </p>
      )}

      <ol className="mt-10 w-full max-w-[460px] space-y-3">
        {STEPS.map((s, i) => (
          <li key={i} className="flex gap-3 rounded-[16px] border-2 border-ink bg-white px-4 py-3 font-body text-[14px] font-medium" style={{ boxShadow: "3px 3px 0 #0d0b14" }}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink font-condensed text-[15px] text-white">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <a href="https://x.com/settings/download_your_data" target="_blank" rel="noopener noreferrer" className="hard-shadow mt-6 rounded-full border-2 border-ink bg-ink px-6 py-3 font-semibold text-white">
        Request my archive on X
      </a>
      <p className="mt-6 max-w-[460px] text-center font-mono text-[11px] uppercase tracking-[0.06em] opacity-70">Only data/account.js and data/tweets.js are read. Photos, DMs and everything else in the zip are skipped.</p>
      <div aria-hidden className="grain" />
    </main>
  );
}
