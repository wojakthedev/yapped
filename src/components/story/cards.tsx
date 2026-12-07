"use client";

import type { ReactNode } from "react";
import { CAPTIONS as c, compact, hourLabel, MONTHS, MONTHS_SHORT } from "@/lib/copy";
import { fmt } from "@/lib/stats/compute";
import type { TopPost } from "@/lib/stats/types";
import {
  Barcode,
  Bubble,
  Burst,
  Caption,
  Chevrons,
  Coil,
  GlossyChip,
  Glyph,
  JellyStar,
  PERSONALITY_GLYPH,
  Ring,
  RoundBadge,
  Sparkle,
  Spiral,
  Squiggle,
} from "../decor";
import { Avatar, CardFrame, CountUp, FitBox, Grow, Pop, VerifiedBadge, type CardProps } from "./kit";

const INK = "#0d0b14";

// ------------------------------------------------------------------ 1. Intro

/** Round SVG coordinates so server and client render identical attributes. */
const r2 = (n: number) => Math.round(n * 100) / 100;

export function IntroCard(p: CardProps) {
  const { stats, theme } = p;
  return (
    <CardFrame {...p}>
      <Ring size={96} color={theme.accent2} className="float absolute" style={{ right: -26, top: 58, ["--r" as string]: "20deg" }} />
      <Coil size={84} color={theme.accent} className="float absolute" style={{ right: 4, top: 330, animationDelay: "-2s" }} />
      <JellyStar size={150} from="#ffd1dc" to={theme.accent} className="float absolute" style={{ left: -44, bottom: 40, ["--r" as string]: "-16deg" }} />
      <Sparkle size={22} className="absolute" style={{ left: 40, top: 92 }} />
      <Sparkle size={14} color={theme.accent2} className="absolute" style={{ left: 300, top: 250 }} />
      <Sparkle size={18} className="absolute" style={{ left: 270, top: 520 }} />

      <div className="absolute inset-x-0 top-[66px] flex flex-col items-center">
        <Pop from="scale" delay={0.05}>
          <div className="relative flex h-[132px] w-[132px] items-center justify-center">
            <svg aria-hidden viewBox="0 0 132 132" className="spin-slow absolute inset-0">
              <circle cx="66" cy="66" r="62" fill="none" stroke={theme.ink} strokeWidth="2" strokeDasharray="4 6" />
            </svg>
            <Avatar src={stats.profile.avatarUrl} name={stats.profile.name} size={104} style={{ boxShadow: `0 0 0 3px #fff, 0 0 0 5.5px ${theme.dark ? theme.accent : INK}` }} />
          </div>
        </Pop>
        <Pop delay={0.18} rotate={-2} className="-mt-3">
          <div className="hard-shadow flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-3.5 py-1.5 text-ink">
            <span className="max-w-[190px] truncate font-display text-[13px] font-bold tracking-[-0.02em]">{stats.profile.name}</span>
            {stats.profile.verified && <VerifiedBadge size={14} />}
          </div>
        </Pop>
      </div>

      <div className="absolute inset-x-0 top-[262px] flex flex-col items-center">
        <Pop delay={0.3} rotate={-3}>
          <div className="font-condensed text-[60px] leading-none tracking-[0.02em]" style={{ color: theme.ink }}>
            YOUR
          </div>
        </Pop>
        <div className="mt-1 flex items-center">
          {[
            { d: "2", shape: "ball" as const, color: theme.accent2, r: -9 },
            { d: "0", shape: "tile" as const, color: theme.accent, r: 7 },
            { d: "2", shape: "ball" as const, color: "#ffc531", r: -5 },
            { d: "6", shape: "tile" as const, color: "#8b5cff", r: 10 },
          ].map((chip, i) => (
            <Pop key={i} from="drop" delay={0.42 + i * 0.09} className="-mx-[3px]">
              <GlossyChip shape={chip.shape} color={chip.color} size={76} rotate={chip.r}>
                {String(stats.year)[i] ?? chip.d}
              </GlossyChip>
            </Pop>
          ))}
        </div>
        <Pop delay={0.85} className="mt-2">
          <div className="font-display text-[44px] font-black leading-none tracking-[-0.05em]" style={{ color: theme.ink }}>
            yapped.
          </div>
        </Pop>
      </div>

      <Pop delay={1.0} className="absolute inset-x-6 top-[492px]">
        <Caption>{c.intro}</Caption>
      </Pop>
      <Pop from="scale" delay={1.2} className="absolute" style={{ right: 18, top: 548 }}>
        <Burst size={74} color="#ffd23f" rotate={12}>
          Tap to
          <br />
          start
        </Burst>
      </Pop>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 2. Numbers

function TicketShell({ children, bg, className = "", style }: { children: ReactNode; bg: string; className?: string; style?: React.CSSProperties }) {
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

export function NumbersCard(p: CardProps) {
  const { stats } = p;
  const t = stats.totals;
  const segs = [
    { label: "Original", v: t.originals, color: "#ffffff" },
    { label: "Replies", v: t.replies, color: "#ffd23f" },
    { label: "Quotes", v: t.quotes, color: "#7fd0ff" },
    { label: "Reposts", v: t.reposts, color: INK },
  ];
  const showViews = t.viewsCounted > 0;
  return (
    <CardFrame {...p}>
      <Sparkle size={20} className="absolute" style={{ left: 26, top: 96 }} />
      <Sparkle size={14} color={p.theme.accent} className="absolute" style={{ right: 34, top: 120 }} />
      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={p.theme.dark} shadow={p.theme.accent} size={24}>
            Your year
            <br />
            in numbers
          </Bubble>
        </Pop>
      </div>

      <Pop delay={0.15} rotate={-1.5} className="absolute left-[20px] right-[20px] top-[150px]">
        <TicketShell bg="linear-gradient(135deg, #ff6b88 0%, #ff2e58 70%)" className="px-5 pb-3.5 pt-4 text-white">
          <div className="flex items-center gap-3.5">
            <IconTile glyph="bubble" color="#ff2e58" />
            <div className="min-w-0">
              <div className="font-condensed text-[17px] uppercase leading-none tracking-[0.04em]">Posts this year</div>
              <CountUp value={t.posts} className="block font-condensed text-[54px] leading-[0.95]" style={{ textShadow: "2px 3px 0 #0d0b1455" }} />
            </div>
          </div>
          <div className="mt-2.5 flex h-[12px] w-full overflow-hidden rounded-full border-2 border-ink bg-white/30">
            {segs.map((s) =>
              s.v > 0 ? <Grow key={s.label} axis="x" delay={0.6} size={Math.max(4, (s.v / Math.max(1, t.posts)) * 270)} style={{ background: s.color, flexShrink: 0 }} /> : null,
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-2.5 font-mono text-[8.5px] uppercase tracking-[0.04em]">
            {segs.map((s) => (
              <span key={s.label} className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full border border-ink" style={{ background: s.color }} />
                {s.label} {fmt(s.v)}
              </span>
            ))}
          </div>
        </TicketShell>
      </Pop>

      <Pop delay={0.3} rotate={1.5} className="absolute left-[24px] right-[24px] top-[318px]">
        <TicketShell bg="linear-gradient(135deg, #ffe768 0%, #ffbf1f 80%)" className="flex items-center gap-3.5 px-5 py-3.5 text-ink">
          <IconTile glyph="heart" color="#ff2e58" />
          <div className="min-w-0">
            <div className="font-condensed text-[16px] uppercase leading-none tracking-[0.04em]">Likes received</div>
            <CountUp value={t.likes} delay={0.45} className="block font-condensed text-[46px] leading-[0.95]" />
          </div>
          <Barcode seed={`${stats.profile.username}-likes`} width={46} height={44} className="ml-auto opacity-80" />
        </TicketShell>
      </Pop>

      <Pop delay={0.45} rotate={-1} className="absolute left-[20px] right-[20px] top-[432px]">
        <TicketShell bg="linear-gradient(135deg, #b998ff 0%, #6f45ff 80%)" className="flex items-center gap-3.5 px-5 py-3.5 text-white">
          <IconTile glyph={showViews ? "eye" : "chat"} color="#6f45ff" />
          <div className="min-w-0">
            <div className="font-condensed text-[16px] uppercase leading-none tracking-[0.04em]">{showViews ? "Views on your posts" : "Replies received"}</div>
            <CountUp value={showViews ? t.views : t.repliesReceived} delay={0.6} format={(n) => (n >= 1_000_000 ? compact(n) : fmt(n))} className="block font-condensed text-[46px] leading-[0.95]" style={{ textShadow: "2px 3px 0 #0d0b1455" }} />
          </div>
          <Barcode seed={`${stats.profile.username}-views`} width={46} height={44} color="#fff" className="ml-auto opacity-80" />
        </TicketShell>
      </Pop>

      <div className="absolute inset-x-[20px] top-[548px] flex gap-2.5">
        <Pop delay={0.7} rotate={-2} className="flex-1">
          <div className="hard-shadow rounded-[14px] border-2 border-ink bg-white px-3 py-1.5 text-ink">
            <div className="font-mono text-[8.5px] uppercase tracking-[0.08em]">Followers</div>
            <div className="font-condensed text-[22px] leading-tight">{compact(stats.profile.followers)}</div>
          </div>
        </Pop>
        <Pop delay={0.8} rotate={2} className="flex-1">
          <div className="hard-shadow rounded-[14px] border-2 border-ink px-3 py-1.5 text-ink" style={{ background: "#c8ff3d" }}>
            <div className="font-mono text-[8.5px] uppercase tracking-[0.08em]">Longest streak</div>
            <div className="font-condensed text-[22px] leading-tight">{stats.streak ? `${stats.streak.days} day${stats.streak.days === 1 ? "" : "s"}` : "—"}</div>
          </div>
        </Pop>
      </div>
      <span className="sr-only">{c.numbers}</span>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 3. Busiest month

export function MonthCard(p: CardProps) {
  const { stats, theme } = p;
  const peak = stats.busiestMonth;
  const max = Math.max(1, ...stats.months);
  const activeMonths = stats.months.filter((m) => m > 0).length;
  const avg = activeMonths ? stats.totals.posts / activeMonths : 0;
  const ratio = peak && avg ? peak.count / avg : 0;
  return (
    <CardFrame {...p}>
      <div aria-hidden className="checker absolute left-0 top-[190px] h-[230px] w-[14px] opacity-80" style={{ ["--size" as string]: "7px" }} />
      <Sparkle size={18} className="absolute" style={{ right: 30, top: 100 }} />
      <JellyStar size={86} from="#d6fff0" to={theme.accent2} className="float absolute" style={{ right: -18, top: 470, ["--r" as string]: "18deg" }} />

      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={p.theme.dark} shadow={p.theme.accent} size={24} tail="right">
            Your busiest
            <br />
            month
          </Bubble>
        </Pop>
      </div>

      <Pop delay={0.15} rotate={-1} className="absolute left-[26px] right-[26px] top-[156px]">
        <div className="relative">
          <Spiral count={20} className="absolute -top-[11px] left-4 right-4 z-[2]" />
          <div className="relative overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-white px-5 pb-4 pt-5 text-ink" style={{ boxShadow: "5px 6px 0 #0d0b14" }}>
            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.08em]">
              <span>Peak month</span>
              <span>{peak ? `${fmt(peak.count)} posts` : "—"}</span>
            </div>
            <div className="mt-1 font-condensed uppercase leading-[0.9]" style={{ fontSize: peak && MONTHS[peak.index].length > 7 ? 58 : 68, color: INK }}>
              {peak ? MONTHS[peak.index] : "None yet"}
            </div>
            <Squiggle width={120} color={theme.accent} className="mt-1" />
            {ratio >= 1.2 && (
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em]">
                {ratio.toFixed(1)}x your monthly average
              </div>
            )}

            <div className="relative mt-4 flex h-[150px] items-end justify-between">
              {stats.months.map((m, i) => {
                const isPeak = peak?.index === i;
                return (
                  <div key={i} className="relative flex w-[17px] flex-col items-center justify-end">
                    {isPeak && (
                      <Pop from="scale" delay={1.0} className="absolute z-[2]" style={{ bottom: Math.max(6, (m / max) * 128) + 2 }}>
                        <Burst size={46} color="#ffd23f" rotate={-10} textSize={11}>
                          Peak
                        </Burst>
                      </Pop>
                    )}
                    <Grow
                      size={Math.max(4, (m / max) * 128)}
                      delay={0.35 + i * 0.04}
                      className="w-full rounded-t-[6px] border-2 border-ink"
                      style={{ background: isPeak ? theme.accent : `${theme.accent2}55` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[9px] uppercase">
              {MONTHS_SHORT.map((m) => (
                <span key={m} className="w-[17px] text-center">
                  {m[0]}
                </span>
              ))}
            </div>
            <div aria-hidden className="absolute bottom-0 right-0 h-0 w-0 border-b-[26px] border-l-[26px] border-b-[#bdf2dc] border-l-transparent" />
          </div>
        </div>
      </Pop>

      <Pop delay={1.1} className="absolute inset-x-7 top-[530px]">
        <Caption>{peak ? c.month(MONTHS[peak.index]) : c.monthEmpty}</Caption>
      </Pop>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 4. Time of day

export function RhythmCard(p: CardProps) {
  const { stats, theme } = p;
  const max = Math.max(1, ...stats.hours);
  const peak = stats.peakHour;
  const dark = Boolean(theme.dark);
  const cx = 130, cy = 130, inner = 50, span = 66;
  const night = stats.rhythm.id === "night-owl";
  const parts = [
    { label: "Morning", v: stats.dayparts.morning },
    { label: "Afternoon", v: stats.dayparts.afternoon },
    { label: "Evening", v: stats.dayparts.evening },
    { label: "Night", v: stats.dayparts.night },
  ];
  const glyph = ({ "night-owl": "moon", "early-bird": "sun", "lunch-break": "heart", "golden-hour": "sun", "prime-time": "star" } as Record<string, string>)[stats.rhythm.id] ?? "calendar";
  return (
    <CardFrame {...p}>
      {dark && Array.from({ length: 18 }, (_, i) => <Sparkle key={i} size={4 + ((i * 7) % 9)} color="#ffffff" className="absolute opacity-70" style={{ left: (i * 67) % 340 + 8, top: (i * 113) % 560 + 50 }} />)}
      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={p.theme.dark} shadow={p.theme.accent} size={24}>
            Your daily
            <br />
            rhythm
          </Bubble>
        </Pop>
      </div>

      <Pop from="scale" delay={0.15} className="absolute left-1/2 top-[150px] -ml-[130px]">
        <svg viewBox="0 0 260 260" width={260} height={260} role="img" aria-label={`Posts by hour. Peak at ${peak ? hourLabel(peak.hour) : "none"}`}>
          <circle cx={cx} cy={cy} r={inner + span + 8} fill={dark ? "#ffffff0d" : "#ffffff66"} stroke={dark ? "#ffffff33" : INK} strokeWidth="1.5" strokeDasharray="2 5" />
          {stats.hours.map((h, i) => {
            const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
            const len = 6 + (h / max) * span;
            const isPeak = peak?.hour === i;
            return (
              <line
                key={i}
                x1={r2(cx + Math.cos(a) * inner)}
                y1={r2(cy + Math.sin(a) * inner)}
                x2={r2(cx + Math.cos(a) * (inner + len))}
                y2={r2(cy + Math.sin(a) * (inner + len))}
                stroke={isPeak ? theme.accent : dark ? "#ffffffaa" : theme.accent2}
                strokeOpacity={isPeak ? 1 : 0.85}
                strokeWidth={isPeak ? 10 : 7}
                strokeLinecap="round"
              />
            );
          })}
          {[0, 6, 12, 18].map((h) => {
            const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
            return (
              <text key={h} x={r2(cx + Math.cos(a) * 124)} y={r2(cy + Math.sin(a) * 124 + 4)} textAnchor="middle" fill={dark ? "#fff" : INK} style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, fontWeight: 700 }}>
                {h === 0 ? "12A" : h === 12 ? "12P" : h < 12 ? `${h}A` : `${h - 12}P`}
              </text>
            );
          })}
          <circle cx={cx} cy={cy} r={inner - 6} fill={dark ? theme.paper : "#fff"} stroke={dark ? "#ffffff55" : INK} strokeWidth="2.5" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-condensed text-[30px] leading-none">{peak ? hourLabel(peak.hour) : "—"}</div>
          <div className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.1em] opacity-80">Peak hour</div>
        </div>
      </Pop>

      <Pop delay={0.55} rotate={-3} className="absolute inset-x-0 top-[424px] flex justify-center">
        <div className="flex items-center gap-2 rounded-[18px] border-[2.5px] border-ink bg-white px-4 py-1.5 text-ink" style={{ boxShadow: `4px 4px 0 ${dark ? theme.accent : INK}` }}>
          <Glyph name={glyph} size={34} color={dark ? "#5a3bff" : theme.accent2} />
          <span className="whitespace-nowrap font-condensed uppercase leading-none" style={{ fontSize: stats.rhythm.label.length <= 11 ? 34 : stats.rhythm.label.length <= 15 ? 29 : 25 }}>
            {stats.rhythm.label}
          </span>
        </div>
      </Pop>

      <div className="absolute inset-x-[18px] top-[498px] grid grid-cols-4 gap-2">
        {parts.map((part, i) => (
          <Pop key={part.label} delay={0.7 + i * 0.07}>
            <div className={`ticket-edge rounded-b-[10px] px-1 pb-1.5 pt-2.5 text-center ${dark ? "bg-white/10 text-white" : "bg-white text-ink"}`} style={{ border: dark ? "1.5px solid #ffffff33" : `2px solid ${INK}`, borderTop: "none" }}>
              <div className="font-mono text-[7.5px] uppercase tracking-[0.06em]">{part.label}</div>
              <div className="font-condensed text-[22px] leading-tight">{fmt(part.v)}</div>
            </div>
          </Pop>
        ))}
      </div>
      <Pop delay={1} className="absolute inset-x-6 top-[572px] text-center font-body text-[12.5px] font-medium leading-snug">
        {peak ? (night ? c.rhythmNight(hourLabel(peak.hour)) : c.rhythm(hourLabel(peak.hour))) : c.rhythmEmpty}
      </Pop>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 5. Top post

function postDate(iso: string) {
  const d = new Date(iso);
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function Stat({ glyph, value }: { glyph: string; value: number | null }) {
  if (value === null) return null;
  return (
    <span className="flex items-center gap-1">
      <Glyph name={glyph} size={16} color={INK} />
      <span className="font-mono text-[11px] font-bold">{compact(value)}</span>
    </span>
  );
}

export function TopPostCard(p: CardProps) {
  const { stats, theme } = p;
  const top = stats.topPost;
  return (
    <CardFrame {...p}>
      <Ring size={70} color={theme.accent} className="float absolute" style={{ left: -22, top: 380 }} />
      <Sparkle size={18} className="absolute" style={{ left: 30, top: 112 }} />
      <div className="absolute inset-x-0 top-[60px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={p.theme.dark} shadow={p.theme.accent} size={26}>Your top post</Bubble>
        </Pop>
      </div>

      {top ? (
        <>
          <Pop delay={0.15} rotate={-1.5} className="absolute left-[22px] right-[22px] top-[138px]">
            <div className="relative rounded-[22px] border-[2.5px] border-ink bg-white p-4 text-ink" style={{ boxShadow: `6px 6px 0 ${theme.dark ? theme.accent : INK}` }}>
              <div className="flex items-center gap-2.5">
                <Avatar src={stats.profile.avatarUrl} name={stats.profile.name} size={38} style={{ boxShadow: "0 0 0 2px #0d0b14" }} />
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1">
                    <span className="truncate font-body text-[14px] font-bold">{stats.profile.name}</span>
                    {stats.profile.verified && <VerifiedBadge size={13} />}
                  </div>
                  <div className="truncate font-mono text-[10px] opacity-70">
                    @{stats.profile.username} · {postDate(top.createdAt)}
                  </div>
                </div>
              </div>
              <p className="mt-3 line-clamp-6 whitespace-pre-line break-words font-body text-[16px] font-medium leading-[1.35]" dir="auto">
                {top.text || "(media post)"}
              </p>
              <div className="mt-3 flex items-center justify-between border-t-2 border-dashed border-ink/25 pt-2.5">
                <Stat glyph="heart" value={top.likes} />
                <Stat glyph="repeat" value={top.reposts} />
                <Stat glyph="chat" value={top.replies} />
                <Stat glyph="eye" value={top.views} />
              </div>
            </div>
          </Pop>
          <Pop from="scale" delay={0.55} className="absolute" style={{ right: 6, top: 112 }}>
            <Burst size={72} color="#ffd23f" rotate={14} textSize={24}>
              #1
            </Burst>
          </Pop>

          {stats.runnersUp.length > 0 && (
            <div className="absolute inset-x-[24px] top-[440px]">
              <Pop delay={0.7}>
                <div className="mb-1.5 flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.1em]">
                  Runners-up <Chevrons count={5} size={7} color={theme.ink} />
                </div>
              </Pop>
              {stats.runnersUp.slice(0, 3).map((r: TopPost, i) => (
                <Pop key={r.id} delay={0.8 + i * 0.08} from="left">
                  <div className="flex items-center gap-2 py-[5px]">
                    <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-ink bg-white font-condensed text-[13px] text-ink">{i + 2}</span>
                    <span className="min-w-0 flex-1 truncate font-body text-[13px] font-semibold" dir="auto">
                      {r.text || "(media post)"}
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] font-bold">♥ {compact(r.likes)}</span>
                  </div>
                </Pop>
              ))}
            </div>
          )}
        </>
      ) : (
        <Pop delay={0.2} className="absolute inset-x-8 top-[260px]">
          <Caption>{c.topPostEmpty}</Caption>
        </Pop>
      )}
      <span className="sr-only">{c.topPost}</span>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 6. Words

const ROT = [-4, 3, -2, 5, 0, -3, 2, -5, 4, 1, -1, 3, -4, 2];

export function WordsCard(p: CardProps) {
  const { stats, theme } = p;
  const words = stats.words.slice(0, 12);
  const maxCount = Math.max(1, ...words.map((w) => w.count));
  const colors = [theme.ink, theme.accent, theme.accent2, theme.soft];
  // The full circle has its own card now; keep the mini version only for older cached wraps.
  const hasCircle = stats.mentions.length > 0 && !(stats.circle && stats.circle.length > 0);
  const circleColors = [theme.accent, theme.accent2, "#ffb800"];
  // Keep hashtag pills on one row: take up to 3 while their text stays short enough.
  const tags: typeof stats.hashtags = [];
  let tagChars = 0;
  for (const h of stats.hashtags.slice(0, 3)) {
    if (tags.length > 0 && tagChars + h.text.length + 4 > 34) break;
    tags.push(h);
    tagChars += h.text.length + 4;
  }
  return (
    <CardFrame {...p}>
      <Sparkle size={16} className="absolute" style={{ left: 28, top: 110 }} />
      <Sparkle size={20} color={theme.accent} className="absolute" style={{ right: 30, top: 140 }} />
      <div className="absolute inset-x-0 top-[56px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={p.theme.dark} shadow={p.theme.accent} size={25} tail="right">
            Your
            <br />
            vocabulary
          </Bubble>
        </Pop>
      </div>

      <FitBox height={hasCircle ? 226 : 326} className="absolute inset-x-[16px] top-[150px]">
        {(k) => (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
            {words.length === 0 && <Caption>{c.wordsEmpty}</Caption>}
            {words.map((w, i) => {
              const size = Math.round((15 + Math.pow(w.count / maxCount, 0.75) * (hasCircle ? 28 : 34)) * k);
              const sticker = i === 0 || i === 4 || i === 9;
              const font = i < 3 ? "font-condensed uppercase" : i % 2 ? "font-display font-bold lowercase tracking-[-0.03em]" : "font-body font-bold";
              return (
                <Pop key={w.text} from="scale" delay={0.12 + i * 0.05} rotate={ROT[i % ROT.length]}>
                  <span
                    dir="auto"
                    className={`inline-block whitespace-nowrap leading-[1.05] ${font} ${sticker ? "rounded-[12px] border-2 border-ink bg-white px-2 py-0.5" : ""}`}
                    style={{ fontSize: sticker ? size * 0.85 : size, color: sticker ? INK : colors[i % colors.length], boxShadow: sticker ? "3px 3px 0 #0d0b14" : undefined }}
                    title={`${w.count} times`}
                  >
                    {w.text}
                  </span>
                </Pop>
              );
            })}
          </div>
        )}
      </FitBox>

      {tags.length > 0 && (
        <div className={`absolute inset-x-[14px] flex flex-nowrap justify-center gap-2 ${hasCircle ? "top-[388px]" : "top-[492px]"}`}>
          {tags.map((h, i) => (
            <Pop key={h.text} delay={0.75 + i * 0.07} rotate={[-4, 3, -2][i]}>
              <span className="inline-flex max-w-[200px] items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-ink px-3 py-1 font-display text-[12px] font-bold text-ink" style={{ background: ["#ffd23f", "#9ff0d0", "#ffb3d1"][i] }}>
                {h.text}
                <span className="font-mono text-[9.5px]">×{h.count}</span>
              </span>
            </Pop>
          ))}
        </div>
      )}

      {hasCircle && (
        <div className="absolute inset-x-[18px] top-[440px]">
          <Pop delay={0.9}>
            <div className="mb-2 text-center font-mono text-[9.5px] uppercase tracking-[0.12em]">Your circle · most mentioned</div>
          </Pop>
          <div className="flex items-start justify-center gap-3">
            {stats.mentions.slice(0, 3).map((m, i) => (
              <Pop key={m.text} from="drop" delay={1 + i * 0.1} className="flex w-[100px] flex-col items-center">
                <GlossyChip shape="ball" color={circleColors[i]} size={58} rotate={[-6, 4, -2][i]}>
                  {m.text.replace(/^@/, "")[0]?.toUpperCase()}
                </GlossyChip>
                <span className="mt-1.5 max-w-[100px] truncate rounded-full bg-ink px-2 py-0.5 font-mono text-[9.5px] text-white">{m.text}</span>
                <span className="mt-0.5 font-mono text-[9px] opacity-80">×{m.count}</span>
              </Pop>
            ))}
          </div>
        </div>
      )}
      <span className="sr-only">{c.words}</span>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 7. Personality

export function PersonalityCard(p: CardProps) {
  const { stats, theme } = p;
  const pers = stats.personality;
  const line = pers.line;
  const titleSize = pers.title.length > 12 ? 50 : 62;
  return (
    <CardFrame {...p}>
      <JellyStar size={92} from="#fff3b0" to="#ffb800" className="float absolute" style={{ left: -20, top: 150, ["--r" as string]: "-12deg" }} />
      <Coil size={70} color={theme.accent2} className="float absolute" style={{ right: 6, top: 300, animationDelay: "-3s" }} />
      <Sparkle size={20} className="absolute" style={{ right: 40, top: 120 }} />
      <Sparkle size={12} className="absolute" style={{ left: 60, top: 400 }} />

      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={p.theme.dark} shadow={p.theme.accent} size={22}>
            Your posting
            <br />
            personality
          </Bubble>
        </Pop>
      </div>

      <Pop from="scale" delay={0.2} rotate={-6} className="absolute left-1/2 top-[150px] -ml-[95px]">
        <RoundBadge size={190} text={`CERTIFIED ${pers.title.toUpperCase()} · YAPPED ${stats.year} · `} fill={theme.paper}>
          <div className="flex h-[96px] w-[96px] items-center justify-center rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff 0%, ${theme.blobs[1]} 60%)` }}>
            <Glyph name={PERSONALITY_GLYPH[pers.id]} size={66} color={theme.accent} />
          </div>
        </RoundBadge>
      </Pop>

      <Pop delay={0.45} className="absolute inset-x-4 top-[356px] text-center">
        <h2 className="font-condensed uppercase leading-[0.92] tracking-[0.01em]" style={{ fontSize: titleSize, color: theme.ink, textShadow: `3px 3px 0 ${theme.accent}` }}>
          {pers.title}
        </h2>
      </Pop>

      <Pop delay={0.7} className="absolute inset-x-7 top-[476px]">
        <Caption>{line}</Caption>
      </Pop>
      <Pop delay={0.9} className="absolute inset-x-8 top-[552px] text-center font-mono text-[9.5px] leading-snug" style={{ color: theme.soft }}>
        {pers.because}
      </Pop>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ 8. Summary

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="font-mono text-[8px] uppercase tracking-[0.1em] opacity-70">{label}</div>
      <div className="truncate font-condensed text-[24px] leading-[1.05]">{value}</div>
    </div>
  );
}

export function SummaryCard(p: CardProps) {
  const { stats, theme } = p;
  const t = stats.totals;
  const views = t.viewsCounted > 0;
  return (
    <CardFrame {...p}>
      <Sparkle size={18} className="absolute" style={{ left: 30, top: 100 }} />
      <Ring size={64} color="#ffd23f" className="float absolute" style={{ right: -14, top: 92 }} />
      <div className="absolute inset-x-0 top-[54px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={p.theme.dark} shadow={p.theme.accent} size={26}>That&apos;s a wrap</Bubble>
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
              <Cell label="Posts" value={fmt(t.posts)} />
              <Cell label="Likes received" value={compact(t.likes)} />
              <Cell label={views ? "Views" : "Replies received"} value={compact(views ? t.views : t.repliesReceived)} />
              <Cell label="Longest streak" value={stats.streak ? `${stats.streak.days}d` : "—"} />
              <Cell label="Busiest month" value={stats.busiestMonth ? MONTHS[stats.busiestMonth.index] : "—"} />
              <Cell label="Peak hour" value={stats.peakHour ? hourLabel(stats.peakHour.hour) : "—"} />
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-[12px] px-2.5 py-1.5" style={{ background: `${theme.blobs[0]}66` }}>
              <Glyph name={PERSONALITY_GLYPH[stats.personality.id]} size={26} color={theme.accent2} />
              <div className="min-w-0 leading-tight">
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] opacity-70">Personality</div>
                <div className="truncate font-display text-[14px] font-bold tracking-[-0.02em]">{stats.personality.title}</div>
              </div>
            </div>
            {(stats.words[0] || stats.hashtags[0]) && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {stats.words[0] && (
                  <span className="max-w-[120px] truncate rounded-full border-2 border-ink bg-[#ffd23f] px-2 py-0.5 font-body text-[11px] font-bold" dir="auto">
                    “{stats.words[0].text}”
                  </span>
                )}
                {stats.hashtags[0] && <span className="max-w-[120px] truncate rounded-full border-2 border-ink bg-[#9ff0d0] px-2 py-0.5 font-body text-[11px] font-bold">{stats.hashtags[0].text}</span>}
              </div>
            )}
            <div className="mt-3 flex items-end justify-between">
              <Barcode seed={stats.profile.username} width={96} height={22} />
              <span className="font-mono text-[9px] font-bold uppercase">{p.siteHost}</span>
            </div>
          </div>
        </div>
      </Pop>

      <Pop delay={0.6} className="absolute inset-x-7 top-[530px]">
        <Caption className="!text-[12.5px]">{stats.funFact}</Caption>
      </Pop>
      <span className="sr-only">{c.outro}</span>
    </CardFrame>
  );
}

// ------------------------------------------------------------------ Ranked posts (top 10)

function RankedPostsCard({ posts, metric, ...p }: CardProps & { posts: TopPost[]; metric: "likes" | "views" }) {
  const { stats, theme } = p;
  const [top, ...rest] = posts.flatMap((post) => {
    const count = post[metric];
    return count === null ? [] : [{ post, count }];
  });
  const isViews = metric === "views";
  const partialViews = isViews && stats.totals.viewsCounted < stats.totals.posts - stats.totals.reposts;
  const dark = Boolean(theme.dark);
  return (
    <CardFrame {...p}>
      <Sparkle size={18} className="absolute" style={{ left: 28, top: 100 }} />
      <div className="absolute inset-x-0 top-[52px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={theme.dark} shadow={theme.accent} size={22}>
            Your most
            <br />
            {isViews ? "viewed posts" : "liked posts"}
          </Bubble>
        </Pop>
      </div>

      {top ? (
        <>
          <Pop delay={0.15} rotate={-1.2} className="absolute left-[18px] right-[18px] top-[132px]">
            <div className="relative rounded-[20px] border-[2.5px] border-ink bg-white px-4 pb-3 pt-3.5 text-ink" style={{ boxShadow: `5px 5px 0 ${dark ? theme.accent : INK}` }}>
              <div className="flex items-end gap-2">
                <Glyph name={isViews ? "eye" : "heart"} size={30} color={isViews ? theme.accent2 : "#ff2e58"} />
                <CountUp value={top.count} format={isViews ? (n) => compact(Math.round(n)) : undefined} className="font-condensed text-[44px] leading-[0.9]" />
                <span className="mb-1 font-mono text-[9px] uppercase tracking-[0.08em]">{metric} · {postDate(top.post.createdAt)}</span>
              </div>
              <p className="mt-1.5 line-clamp-3 break-words font-body text-[13.5px] font-semibold leading-[1.3]" dir="auto">
                {top.post.text || "(media post)"}
              </p>
            </div>
          </Pop>
          <Pop from="scale" delay={0.5} className="absolute" style={{ right: 4, top: 112 }}>
            <Burst size={60} color="#ffd23f" rotate={14} textSize={20}>
              #1
            </Burst>
          </Pop>
          {partialViews && (
            <Pop delay={0.5} className="absolute inset-x-[18px] top-[267px]">
              <Caption dark={dark} className="!py-1 !text-[11px]">Among posts with view counts</Caption>
            </Pop>
          )}

          <div className="absolute inset-x-[18px] top-[300px]">
            {rest.slice(0, 9).map(({ post, count }, i) => (
              <Pop key={post.id} delay={0.55 + i * 0.06} from="left">
                <div className={`mb-[4px] flex h-[27px] items-center gap-2 rounded-[10px] px-2 ${dark ? "bg-white/10" : "bg-white/75"}`} style={{ border: dark ? "1px solid #ffffff2a" : `1.5px solid ${INK}` }}>
                  <span className="w-[16px] shrink-0 text-center font-mono text-[9.5px] font-bold opacity-70">{String(i + 2).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1 truncate font-body text-[11.5px] font-semibold" dir="auto">
                    {post.text || "(media post)"}
                  </span>
                  {isViews ? (
                    <span className="flex shrink-0 items-center gap-1 font-mono text-[10.5px] font-bold">
                      <Glyph name="eye" size={14} color={theme.ink} />
                      <span aria-hidden>{compact(count)}</span>
                      <span className="sr-only">{fmt(count)} views</span>
                    </span>
                  ) : (
                    <span className="shrink-0 font-mono text-[10.5px] font-bold">♥ {compact(count)}</span>
                  )}
                </div>
              </Pop>
            ))}
          </div>
        </>
      ) : (
        <Pop delay={0.2} className="absolute inset-x-8 top-[260px]">
          <Caption>{isViews && stats.topPost ? "X didn’t return view counts for these posts." : c.topPostEmpty}</Caption>
        </Pop>
      )}
      {!isViews && <span className="sr-only">{c.topPost}</span>}
    </CardFrame>
  );
}

export function MostLikedCard(p: CardProps) {
  const { mostLiked, topPost, runnersUp } = p.stats;
  const posts = mostLiked && mostLiked.length > 0 ? mostLiked : topPost ? [topPost, ...runnersUp] : [];
  return <RankedPostsCard {...p} posts={posts} metric="likes" />;
}

export function MostViewedCard(p: CardProps) {
  return <RankedPostsCard {...p} posts={p.stats.mostViewed ?? []} metric="views" />;
}

// ------------------------------------------------------------------ Circle (top 10 people)

export function InnerCircleCard(p: CardProps) {
  const { stats, theme } = p;
  const people = (stats.circle && stats.circle.length > 0 ? stats.circle : stats.mentions).slice(0, 10);
  const cx = 180, cy = 338, rx = 122, ry = 142;
  const colors = [theme.accent, theme.accent2, "#ffc531", "#8b5cff", "#3ddc97", "#ff8a3d", "#2fb7ff", "#ff5fa2", "#c8ff3d", "#ffd23f"];
  return (
    <CardFrame {...p}>
      <Sparkle size={16} className="absolute" style={{ left: 26, top: 112 }} />
      <div className="absolute inset-x-0 top-[52px] flex justify-center">
        <Pop from="scale">
          <Bubble dark={theme.dark} shadow={theme.accent} size={24} tail="right">
            Your
            <br />
            circle
          </Bubble>
        </Pop>
      </div>

      {people.length === 0 ? (
        <Pop delay={0.2} className="absolute inset-x-8 top-[280px]">
          <Caption>You kept to yourself this year. Mysterious.</Caption>
        </Pop>
      ) : (
        <>
          <svg aria-hidden viewBox="0 0 360 640" className="absolute inset-0" width={360} height={640}>
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={theme.ink} strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 6" />
            {people.map((_, i) => {
              const a = (i / people.length) * Math.PI * 2 - Math.PI / 2;
              return <line key={i} x1={cx} y1={cy} x2={r2(cx + Math.cos(a) * rx)} y2={r2(cy + Math.sin(a) * ry)} stroke={theme.ink} strokeOpacity="0.15" strokeWidth="1" />;
            })}
          </svg>

          <Pop from="scale" delay={0.1} className="absolute" style={{ left: cx - 40, top: cy - 40 }}>
            <Avatar src={stats.profile.avatarUrl} name={stats.profile.name} size={80} style={{ boxShadow: `0 0 0 3px #fff, 0 0 0 5.5px ${theme.dark ? theme.accent : INK}` }} />
          </Pop>

          {people.map((m, i) => {
            const a = (i / people.length) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(a) * rx;
            const y = cy + Math.sin(a) * ry;
            const handle = m.text.replace(/^@/, "");
            return (
              <Pop key={m.text} from="scale" delay={0.25 + i * 0.07} className="absolute flex w-[96px] flex-col items-center" style={{ left: r2(x - 48), top: r2(y - 22) }}>
                <div className="relative">
                  <GlossyChip shape="ball" color={colors[i % colors.length]} size={44} rotate={((i * 37) % 14) - 7}>
                    {handle[0]?.toUpperCase()}
                  </GlossyChip>
                  <span className="absolute -right-1.5 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-[1.5px] border-ink bg-white px-0.5 font-mono text-[9px] font-bold text-ink">{i + 1}</span>
                </div>
                <span className="mt-0.5 max-w-[96px] truncate rounded-full bg-ink px-1.5 py-[1px] font-mono text-[8.5px] text-white">@{handle}</span>
              </Pop>
            );
          })}

          <Pop delay={1} className="absolute inset-x-7 top-[548px]">
            <Caption className="!text-[12.5px]">{`The people you talked to most in ${stats.year}. #1 is @${people[0].text.replace(/^@/, "")}, ${people[0].count} times.`}</Caption>
          </Pop>
        </>
      )}
    </CardFrame>
  );
}

export const CARDS = [
  { id: "intro", title: "Intro", Component: IntroCard },
  { id: "numbers", title: "Your year in numbers", Component: NumbersCard },
  { id: "busiest-month", title: "Busiest month", Component: MonthCard },
  { id: "daily-rhythm", title: "Daily rhythm", Component: RhythmCard },
  { id: "most-liked", title: "Most liked posts", Component: MostLikedCard },
  { id: "vocabulary", title: "Vocabulary", Component: WordsCard },
  { id: "circle", title: "Your circle", Component: InnerCircleCard },
  { id: "personality", title: "Personality", Component: PersonalityCard },
  { id: "most-viewed", title: "Most viewed posts", Component: MostViewedCard, themeIndex: 9 },
  { id: "summary", title: "Summary", Component: SummaryCard, themeIndex: 8 },
] as const;
