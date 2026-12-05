"use client";

import type { ReactNode } from "react";
import { compact, MONTHS } from "@/lib/copy";
import { fmt } from "@/lib/stats/compute";
import type { LiteData } from "@/lib/stats/types";
import { Barcode, Bubble, Caption, Coil, GlossyChip, Glyph, JellyStar, PERSONALITY_GLYPH, Ring, Sparkle, Spiral, Squiggle } from "../decor";
import { IntroCard, PersonalityCard } from "./cards";
import { Avatar, CardFrame, CountUp, Pop, VerifiedBadge, type CardProps } from "./kit";

// The free "Lite" wrap: six cards built only from the profile (no post reads).

const INK = "#0d0b14";
const EMPTY: LiteData = { lifetimePosts: 0, likesGiven: 0, listed: 0, daysOnX: null, postsPerDay: null, joinedYear: null, ratio: 0 };
const liteOf = (p: CardProps) => p.stats.lite ?? EMPTY;

function Ticket({ children, bg, className = "", style }: { children: ReactNode; bg: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`ticket relative overflow-hidden rounded-[14px] ${className}`} style={{ background: bg, ...style }}>
      <div aria-hidden className="checker absolute inset-y-0 right-0 w-[46px] opacity-[0.12]" style={{ ["--size" as string]: "10px", ["--c1" as string]: "#fff" }} />
      {children}
    </div>
  );
}

function IconTile({ glyph, color }: { glyph: string; color: string }) {
  return (
    <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-[16px] border-2 border-ink bg-white" style={{ boxShadow: "2px 3px 0 #0d0b14" }}>
      <Glyph name={glyph} size={38} color={color} />
    </div>
  );
}

// ------------------------------------------------------------------ 2. Time on X

export function AgeCard(p: CardProps) {
  const { stats, theme } = p;
  const l = liteOf(p);
  const years = stats.profile.accountAgeYears ?? 0;
  const joined = stats.profile.joinedAt ? new Date(stats.profile.joinedAt) : null;
  const digits = String(Math.floor(years));
  const decimal = String(years.toFixed(1)).split(".")[1] ?? "0";
  return (
    <CardFrame {...p}>
      <Ring size={84} color={theme.accent2} className="float absolute" style={{ right: -22, top: 120 }} />
      <JellyStar size={96} from="#fff3b0" to={theme.accent} className="float absolute" style={{ left: -28, top: 470, ["--r" as string]: "-14deg" }} />
      <Sparkle size={18} className="absolute" style={{ left: 34, top: 108 }} />
      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={theme.dark} shadow={theme.accent} size={24}>
            You&apos;ve been
            <br />
            yapping for
          </Bubble>
        </Pop>
      </div>

      <div className="absolute inset-x-0 top-[170px] flex items-end justify-center">
        {[...digits, ".", decimal].map((ch, i) =>
          ch === "." ? (
            <Pop key={i} delay={0.3} className="mx-0.5 font-condensed text-[64px] leading-none" style={{ color: theme.ink }}>
              .
            </Pop>
          ) : (
            <Pop key={i} from="drop" delay={0.15 + i * 0.1} className="-mx-[2px]">
              <GlossyChip shape={i % 2 ? "ball" : "tile"} color={[theme.accent, "#ffc531", theme.accent2, "#8b5cff"][i % 4]} size={92} rotate={[-8, 6, -4, 9][i % 4]}>
                {ch}
              </GlossyChip>
            </Pop>
          ),
        )}
      </div>
      <Pop delay={0.6} className="absolute inset-x-0 top-[280px] text-center">
        <div className="font-condensed text-[46px] uppercase leading-none tracking-[0.02em]" style={{ color: theme.ink }}>
          years
        </div>
      </Pop>

      <Pop delay={0.75} rotate={-1.5} className="absolute left-[30px] right-[30px] top-[356px]">
        <div className="relative">
          <Spiral count={16} className="absolute -top-[11px] left-4 right-4 z-[2]" />
          <div className="rounded-[18px] border-[2.5px] border-ink bg-white px-5 pb-3.5 pt-5 text-ink" style={{ boxShadow: "5px 6px 0 #0d0b14" }}>
            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.08em]">
              <span>Joined X</span>
              <span>{l.daysOnX ? `${fmt(l.daysOnX)} days ago` : ""}</span>
            </div>
            <div className="mt-1 font-condensed text-[42px] uppercase leading-[0.95]">{joined ? `${MONTHS[joined.getUTCMonth()]} ${joined.getUTCFullYear()}` : "A while ago"}</div>
            <Squiggle width={110} color={theme.accent} className="mt-1" />
          </div>
        </div>
      </Pop>

      <Pop delay={1} className="absolute inset-x-7 top-[532px]">
        <Caption>{years >= 10 ? "A true OG. You remember the old timeline." : years >= 3 ? "Long enough to see every app redesign." : "Still new here, and already yapping."}</Caption>
      </Pop>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 3. Lifetime numbers

export function LifetimeCard(p: CardProps) {
  const { stats, theme } = p;
  const l = liteOf(p);
  return (
    <CardFrame {...p}>
      <Sparkle size={20} className="absolute" style={{ left: 26, top: 96 }} />
      <Sparkle size={14} color={theme.accent} className="absolute" style={{ right: 34, top: 120 }} />
      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={theme.dark} shadow={theme.accent} size={24}>
            Your lifetime
            <br />
            yap count
          </Bubble>
        </Pop>
      </div>

      <Pop delay={0.15} rotate={-1.5} className="absolute left-[20px] right-[20px] top-[150px]">
        <Ticket bg="linear-gradient(135deg, #ff6b88 0%, #ff2e58 70%)" className="flex items-center gap-3.5 px-5 py-4 text-white">
          <IconTile glyph="bubble" color="#ff2e58" />
          <div className="min-w-0">
            <div className="font-condensed text-[17px] uppercase leading-none tracking-[0.04em]">Posts, all time</div>
            <CountUp value={l.lifetimePosts} className="block font-condensed text-[54px] leading-[0.95]" style={{ textShadow: "2px 3px 0 #0d0b1455" }} />
          </div>
        </Ticket>
      </Pop>

      <Pop delay={0.3} rotate={1.5} className="absolute left-[24px] right-[24px] top-[280px]">
        <Ticket bg="linear-gradient(135deg, #ffe768 0%, #ffbf1f 80%)" className="flex items-center gap-3.5 px-5 py-3.5 text-ink">
          <IconTile glyph="heart" color="#ff2e58" />
          <div className="min-w-0">
            <div className="font-condensed text-[16px] uppercase leading-none tracking-[0.04em]">Likes you gave</div>
            <CountUp value={l.likesGiven} delay={0.45} className="block font-condensed text-[46px] leading-[0.95]" />
          </div>
          <Barcode seed={`${stats.profile.username}-likes`} width={46} height={44} className="ml-auto opacity-80" />
        </Ticket>
      </Pop>

      <Pop delay={0.45} rotate={-1} className="absolute left-[20px] right-[20px] top-[396px]">
        <Ticket bg="linear-gradient(135deg, #b998ff 0%, #6f45ff 80%)" className="flex items-center gap-3.5 px-5 py-3.5 text-white">
          <IconTile glyph="bolt" color="#6f45ff" />
          <div className="min-w-0">
            <div className="font-condensed text-[16px] uppercase leading-none tracking-[0.04em]">Posts per day</div>
            <div className="font-condensed text-[46px] leading-[0.95]" style={{ textShadow: "2px 3px 0 #0d0b1455" }}>
              {l.postsPerDay ?? "—"}
            </div>
          </div>
          <Barcode seed={`${stats.profile.username}-ppd`} width={46} height={44} color="#fff" className="ml-auto opacity-80" />
        </Ticket>
      </Pop>

      <div className="absolute inset-x-[20px] top-[520px] flex gap-2.5">
        <Pop delay={0.7} rotate={-2} className="flex-1">
          <div className="hard-shadow rounded-[14px] border-2 border-ink bg-white px-3 py-1.5 text-ink">
            <div className="font-mono text-[8.5px] uppercase tracking-[0.08em]">On lists</div>
            <div className="font-condensed text-[22px] leading-tight">{fmt(l.listed)}</div>
          </div>
        </Pop>
        <Pop delay={0.8} rotate={2} className="flex-1">
          <div className="hard-shadow rounded-[14px] border-2 border-ink px-3 py-1.5 text-ink" style={{ background: "#c8ff3d" }}>
            <div className="font-mono text-[8.5px] uppercase tracking-[0.08em]">Likes per post</div>
            <div className="font-condensed text-[22px] leading-tight">{l.lifetimePosts ? (l.likesGiven / l.lifetimePosts).toFixed(1) : "—"}</div>
          </div>
        </Pop>
      </div>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 4. Circle

export function CircleCard(p: CardProps) {
  const { stats, theme } = p;
  const l = liteOf(p);
  const { followers, following } = stats.profile;
  const max = Math.max(1, followers, following);
  const size = (n: number) => 96 + Math.sqrt(n / max) * 70;
  return (
    <CardFrame {...p}>
      <Coil size={76} color={theme.accent2} className="float absolute" style={{ right: 4, top: 470, animationDelay: "-2s" }} />
      <Sparkle size={18} className="absolute" style={{ left: 30, top: 110 }} />
      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={theme.dark} shadow={theme.accent} size={24} tail="right">
            Your
            <br />
            circle
          </Bubble>
        </Pop>
      </div>

      <div className="absolute inset-x-0 top-[170px] flex items-center justify-center gap-3">
        {[
          { label: "Followers", v: followers, color: theme.accent, r: -6 },
          { label: "Following", v: following, color: "#ffc531", r: 5 },
        ].map((b, i) => (
          <Pop key={b.label} from="drop" delay={0.2 + i * 0.15} className="flex flex-col items-center">
            <div
              className="flex items-center justify-center rounded-full border-[2.5px] border-ink font-condensed leading-none text-ink"
              style={{ width: size(b.v), height: size(b.v), background: `radial-gradient(circle at 35% 30%, #fff 0%, ${b.color} 65%)`, boxShadow: "4px 5px 0 #0d0b14", fontSize: size(b.v) * 0.3, transform: `rotate(${b.r}deg)` }}
            >
              {compact(b.v)}
            </div>
            <span className="mt-2.5 rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white">{b.label}</span>
          </Pop>
        ))}
      </div>

      <Pop delay={0.8} rotate={-1.5} className="absolute left-[28px] right-[28px] top-[418px]">
        <div className="hard-shadow flex items-center gap-3 rounded-[16px] border-2 border-ink bg-white px-4 py-2.5 text-ink">
          <span className="font-condensed text-[44px] leading-none" style={{ color: theme.dark ? INK : theme.accent2 }}>
            {l.ratio >= 1 ? `${l.ratio >= 100 ? Math.round(l.ratio) : l.ratio}x` : "1:1"}
          </span>
          <span className="font-mono text-[10px] uppercase leading-snug tracking-[0.06em]">
            {l.ratio >= 1 ? "followers for every account you follow" : "you follow more people than follow you"}
          </span>
        </div>
      </Pop>

      <Pop delay={1} className="absolute inset-x-7 top-[536px]">
        <Caption>{l.ratio >= 10 ? "People tune in for you. Keep posting." : l.ratio >= 1 ? "A healthy two-way timeline." : "You're the one keeping everyone's notifications busy."}</Caption>
      </Pop>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 6. Summary

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="font-mono text-[8px] uppercase tracking-[0.1em] opacity-70">{label}</div>
      <div className="truncate font-condensed text-[24px] leading-[1.05]">{value}</div>
    </div>
  );
}

export function LiteSummaryCard(p: CardProps) {
  const { stats, theme } = p;
  const l = liteOf(p);
  return (
    <CardFrame {...p}>
      <Sparkle size={18} className="absolute" style={{ left: 30, top: 100 }} />
      <Ring size={64} color="#ffd23f" className="float absolute" style={{ right: -14, top: 92 }} />
      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={theme.dark} shadow={theme.accent} size={26}>That&apos;s a wrap</Bubble>
        </Pop>
      </div>

      <Pop delay={0.15} rotate={-1.2} className="absolute left-[16px] right-[16px] top-[128px]">
        <div className="flex overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-white text-ink" style={{ boxShadow: `6px 6px 0 ${theme.dark ? theme.accent : INK}` }}>
          <div className="relative flex w-[54px] shrink-0 items-center justify-center overflow-hidden" style={{ background: theme.accent }}>
            <div aria-hidden className="checker absolute inset-x-0 top-0 h-[64px] opacity-90" style={{ ["--size" as string]: "9px", ["--c1" as string]: "#fff" }} />
            <div aria-hidden className="checker absolute inset-x-0 bottom-0 h-[64px] opacity-90" style={{ ["--size" as string]: "9px", ["--c1" as string]: "#fff" }} />
            <span className="relative -rotate-90 whitespace-nowrap font-condensed text-[46px] leading-none text-white" style={{ WebkitTextStroke: "2px #0d0b14", paintOrder: "stroke fill" }}>
              {stats.year}
            </span>
          </div>
          <div className="w-0 border-l-[2.5px] border-dashed border-ink" />
          <div className="min-w-0 flex-1 px-3.5 pb-3 pt-3">
            <div className="flex items-center gap-2">
              <Avatar src={stats.profile.avatarUrl} name={stats.profile.name} size={40} style={{ boxShadow: "0 0 0 2px #0d0b14" }} />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1">
                  <span className="truncate font-body text-[14px] font-bold">{stats.profile.name}</span>
                  {stats.profile.verified && <VerifiedBadge size={12} />}
                </div>
                <div className="truncate font-mono text-[10px] opacity-70">@{stats.profile.username}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t-2 border-dashed border-ink/25 pt-2.5">
              <Cell label="Posts, all time" value={compact(l.lifetimePosts)} />
              <Cell label="Likes given" value={compact(l.likesGiven)} />
              <Cell label="Followers" value={compact(stats.profile.followers)} />
              <Cell label="Following" value={compact(stats.profile.following)} />
              <Cell label="On X since" value={l.joinedYear ? String(l.joinedYear) : "—"} />
              <Cell label="Posts / day" value={l.postsPerDay !== null ? String(l.postsPerDay) : "—"} />
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-[12px] px-2.5 py-1.5" style={{ background: `${theme.blobs[0]}66` }}>
              <Glyph name={PERSONALITY_GLYPH[stats.personality.id]} size={26} color={theme.accent2} />
              <div className="min-w-0 leading-tight">
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] opacity-70">Your vibe</div>
                <div className="truncate font-display text-[14px] font-bold tracking-[-0.02em]">{stats.personality.title}</div>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <Barcode seed={stats.profile.username} width={96} height={22} />
              <span className="font-mono text-[9px] font-bold uppercase">{p.siteHost}</span>
            </div>
          </div>
        </div>
      </Pop>

      <Pop delay={0.6} className="absolute inset-x-7 top-[500px]">
        <Caption className="!text-[12.5px]">{stats.funFact}</Caption>
      </Pop>
    </CardFrame>
  );
}

export const LITE_CARDS = [
  { id: "intro", title: "Intro", Component: IntroCard },
  { id: "time-on-x", title: "Your time on X", Component: AgeCard },
  { id: "lifetime", title: "Lifetime yap count", Component: LifetimeCard },
  { id: "circle", title: "Your circle", Component: CircleCard },
  { id: "vibe", title: "Your vibe", Component: PersonalityCard },
  { id: "summary", title: "Summary", Component: LiteSummaryCard },
] as const;
