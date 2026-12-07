import Link from "next/link";
import { cookies } from "next/headers";
import { AdSlot } from "@/components/AdSlot";
import { Bubble, Burst, GlossyChip, Glyph, Ring, RoundBadge, Sparkle, Squiggle } from "@/components/decor";
import { XLogo } from "@/components/FollowGate";
import { FollowWall } from "@/components/FollowWall";
import { HeroCards } from "@/components/HeroCards";
import { Mark, Wordmark } from "@/components/Logo";
import { config } from "@/lib/config";
import { UNLOCK_COOKIE } from "@/lib/gate";
import { OWNER } from "@/lib/owner";
import { meshBackground, THEMES } from "@/lib/themes";

export const dynamic = "force-dynamic";

const TYPES = ["Night Owl", "Reply Guy", "Thread Wizard", "Meme Lord", "Hot Take Machine", "Quote Sniper", "Early Bird", "Streak Demon", "Silent Observer", "Main Character"];

const INSIDE = [
  { n: "01", t: "Your year in numbers", d: "Posts, likes, views and your longest streak.", g: "bubble", c: "#ff3d6e" },
  { n: "02", t: "Your busiest month", d: "The month you basically lived on the timeline.", g: "calendar", c: "#1d9bf0" },
  { n: "03", t: "Your posting hours", d: "A 24-hour clock of when you actually post.", g: "moon", c: "#7856ff" },
  { n: "04", t: "Your top post", d: "The one that hit different, plus runners-up.", g: "heart", c: "#f91880" },
  { n: "05", t: "Your vocabulary", d: "Words, hashtags and the people you tag most.", g: "chat", c: "#00ba7c" },
  { n: "06", t: "Your personality", d: "Night Owl? Reply Guy? The data decides.", g: "star", c: "#ffb800" },
];

/** Sign-in link. A plain <a>, not <Link>, so the OAuth route is never prefetched. */
function ConnectX({ size = "lg", className = "" }: { size?: "sm" | "lg"; className?: string }) {
  const lg = size === "lg";
  return (
    <a
      href="/api/auth/login"
      className={`group inline-flex items-center gap-2.5 rounded-full bg-white font-bold text-black transition-transform hover:-translate-y-0.5 ${lg ? "h-14 pl-6 pr-2 text-[17px]" : "h-10 px-4 text-[14px]"} ${className}`}
      style={lg ? { boxShadow: "5px 5px 0 #1d9bf0" } : undefined}
    >
      <XLogo size={lg ? 18 : 14} />
      Connect X
      {lg && (
        <span className="ml-1 flex h-10 w-10 items-center justify-center rounded-full bg-black text-white transition-transform group-hover:translate-x-0.5">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      )}
    </a>
  );
}

function Cta({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <ConnectX />
      <Link href="/wrap?demo=1" className="inline-flex h-14 items-center rounded-full border border-white/30 px-6 text-[16px] font-semibold text-white transition hover:border-white hover:bg-white/5">
        See a demo
      </Link>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden>
      <circle cx="10" cy="10" r="9" fill="#1d9bf0" />
      <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const { year } = config();
  const unlocked = (await cookies()).get(UNLOCK_COOKIE)?.value === "1";
  return (
    <div className="bg-black text-white">
      {/* ---------------- hero ---------------- */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="drift absolute -left-48 top-24 h-[560px] w-[560px] rounded-full opacity-60" style={{ background: "radial-gradient(circle, #1d9bf0 0%, transparent 65%)" }} />
        <div aria-hidden className="drift absolute -right-40 -top-24 h-[600px] w-[600px] rounded-full opacity-50" style={{ background: "radial-gradient(circle, #7856ff 0%, transparent 65%)", animationDelay: "-7s" }} />
        <div aria-hidden className="drift absolute -bottom-64 left-1/3 h-[520px] w-[520px] rounded-full opacity-40" style={{ background: "radial-gradient(circle, #f91880 0%, transparent 65%)", animationDelay: "-12s" }} />
        <div aria-hidden className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)", backgroundSize: "56px 56px", maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, #000 30%, transparent 80%)" }} />

        <header className="relative z-10 mx-auto flex max-w-[1200px] items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" aria-label="Yapped home">
            <Wordmark size={22} color="#fff" />
          </Link>
          <nav className="flex items-center gap-1 text-[14px] font-semibold sm:gap-2">
            <Link href="/privacy" className="hidden rounded-full px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white sm:inline-block">
              Privacy
            </Link>
            <Link href="/wrap?demo=1" className="rounded-full px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white">
              Demo
            </Link>
            <ConnectX size="sm" />
          </nav>
        </header>

        {deleted === "1" && (
          <div role="status" className="relative z-10 mx-auto mt-1 w-fit rounded-full bg-[#00ba7c] px-4 py-2 text-[14px] font-semibold text-white">
            Done. Your wrap and cached stats were deleted.
          </div>
        )}

        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-8 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-14">
          <div>
            <Bubble size={20} dark shadow="#1d9bf0" className="-rotate-3">
              Your {year} recap is here
            </Bubble>
            <h1 className="mt-10 font-display text-[clamp(46px,8.2vw,100px)] font-black leading-[0.94] tracking-[-0.055em]">
              Your year
              <br />
              on <span className="inline-flex translate-y-[0.06em] items-center rounded-[0.18em] bg-white px-[0.12em] text-black">X</span>,{" "}
              <span className="relative inline-block whitespace-nowrap">
                yapped.
                <Squiggle stretch weight={7} color="#f91880" className="absolute -bottom-[0.2em] left-[2%] h-[0.2em] w-[92%]" />
              </span>
            </h1>
            <p className="mt-12 max-w-[520px] text-[18px] leading-relaxed text-white/70 sm:text-[19px]">
              Up to 10 story cards about your posting year, from your busiest month and 2 AM habit to your top post and the posting personality you can&apos;t deny.
            </p>
            <Cta className="mt-8" />
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] font-medium text-white/65">
              {["Read-only access", "Never posts for you", "Stats deleted after 24h"].map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <Check />
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <Ring size={96} color="#1d9bf0" className="float absolute -right-2 bottom-4 z-10" style={{ animationDelay: "-2s" }} />
            <Sparkle size={28} className="absolute left-4 top-2 z-10" />
            <Sparkle size={16} color="#f91880" className="absolute bottom-10 left-10 z-10" />
            <HeroCards year={year} />
          </div>
        </div>
        <div aria-hidden className="grain grain-dark" />
      </section>

      {/* ---------------- marquee ---------------- */}
      <div className="relative overflow-hidden bg-white py-4 text-black" aria-hidden>
        <div className="marquee flex w-max whitespace-nowrap font-condensed text-[34px] uppercase leading-none tracking-[0.02em]">
          {[...TYPES, ...TYPES].map((t, i) => (
            <span key={i} className="flex items-center gap-8 pr-8">
              {t}
              <Sparkle size={22} color={["#1d9bf0", "#f91880", "#7856ff", "#000000"][i % 4]} />
            </span>
          ))}
        </div>
      </div>

      {/* ---------------- inside ---------------- */}
      <section className="relative overflow-hidden px-5 py-24 text-ink sm:px-8" style={{ background: meshBackground(THEMES.peach, 4) }}>
        <div className="relative z-10 mx-auto max-w-[1100px]">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Bubble size={16} shadow="#1d9bf0">
                Up to 10 cards
              </Bubble>
              <h2 className="mt-7 font-display text-[clamp(34px,5vw,60px)] font-black leading-[0.95] tracking-[-0.05em]">
                What&apos;s in
                <br />
                your wrap
              </h2>
            </div>
            <p className="max-w-[360px] text-[16px] text-[#5b3340]">Built only from your own posts this year. If something can&apos;t be computed honestly, you get a different fun fact instead.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INSIDE.map((item, i) => (
              <div
                key={item.n}
                className="ticket relative flex items-center gap-4 rounded-[18px] border-[2.5px] border-ink bg-white px-5 py-5 transition-transform hover:-translate-y-1"
                style={{ transform: `rotate(${[-1.2, 0.8, -0.6, 1, -0.9, 0.7][i]}deg)`, boxShadow: "5px 5px 0 #0d0b14" }}
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] border-2 border-ink" style={{ background: `${item.c}22` }}>
                  <Glyph name={item.g} size={36} color={item.c} />
                </div>
                <div>
                  <div className="font-mono text-[11px] tracking-[0.12em] text-[#5b3340]">CARD {item.n}</div>
                  <div className="font-display text-[17px] font-bold leading-tight tracking-[-0.03em]">{item.t}</div>
                  <p className="mt-0.5 text-[13px] leading-snug text-[#5b3340]">{item.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden className="grain" />
      </section>

      {/* ---------------- how ---------------- */}
      <section className="relative overflow-hidden px-5 py-24 sm:px-8">
        <div aria-hidden className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(ellipse, #1d9bf0 0%, transparent 70%)" }} />
        <div className="relative z-10 mx-auto max-w-[1100px]">
          <h2 className="text-center font-display text-[clamp(34px,5vw,60px)] font-black leading-[0.95] tracking-[-0.05em]">Three taps. That&apos;s it.</h2>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { chip: "1", color: "#1d9bf0", title: `Follow @${OWNER.username}`, body: "Yapped is free. All it asks is a follow for the person who built it." },
              { chip: "2", color: "#f91880", title: "Connect X", body: "Read-only sign in with X. Nothing is ever posted, liked or followed for you." },
              { chip: "3", color: "#7856ff", title: "Get your cards", body: "Flip through your story, then download the PNGs and share them anywhere." },
            ].map((s, i) => (
              <div key={s.chip} className="relative rounded-[24px] border border-white/10 bg-[#0e0f12] p-6 pt-11">
                <GlossyChip shape={i === 1 ? "tile" : "ball"} color={s.color} size={60} rotate={[-8, 6, -4][i]} className="absolute -top-7 left-6">
                  {s.chip}
                </GlossyChip>
                <h3 className="font-display text-[21px] font-extrabold tracking-[-0.04em]">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/60">{s.body}</p>
              </div>
            ))}
          </div>
          <AdSlot id="landing-mid" className="mt-14" />
        </div>
        <div aria-hidden className="grain grain-dark" />
      </section>

      {/* ---------------- privacy promise ---------------- */}
      <section className="relative overflow-hidden px-5 py-24 text-black sm:px-8" style={{ background: meshBackground(THEMES.sky, 6) }}>
        <div className="relative z-10 mx-auto grid max-w-[1100px] items-center gap-12 md:grid-cols-[1fr_1.1fr]">
          <div className="relative mx-auto h-[280px] w-[300px] md:mx-0">
            <RoundBadge text="read only · private · gone in 24h · " size={230} fill="#ffffff" className="absolute left-0 top-0">
              <Glyph name="eye" size={70} color="#1d9bf0" />
            </RoundBadge>
            <Burst size={128} color="#000000" rotate={-10} textSize={24} className="absolute bottom-0 right-0 [&_span]:!text-white">
              Only
              <br />
              you
            </Burst>
            <Sparkle size={26} color="#f91880" className="absolute right-10 top-4" />
          </div>
          <div>
            <h2 className="font-display text-[clamp(30px,4.4vw,52px)] font-black leading-[0.98] tracking-[-0.05em]">Your wrap is yours. Nobody else can open it.</h2>
            <ul className="mt-6 space-y-3 text-[16px] leading-relaxed text-black/70">
              <li>Yapped only ever reads the account you signed in with. There is no way to look up someone else.</li>
              <li>Raw posts are never stored. The computed stats are kept for 24 hours, then they&apos;re gone.</li>
              <li>Your X access is revoked as soon as your wrap is ready. Hit &ldquo;Delete my data&rdquo; anytime.</li>
            </ul>
            <Link href="/privacy" className="mt-6 inline-block font-semibold underline decoration-2 underline-offset-4">
              Read the privacy page
            </Link>
          </div>
        </div>
        <div aria-hidden className="grain" />
      </section>

      {/* ---------------- final cta ---------------- */}
      <section className="relative overflow-hidden px-5 py-28 text-center sm:px-8">
        <div aria-hidden className="absolute bottom-[-280px] left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full opacity-45 blur-3xl" style={{ background: "radial-gradient(ellipse, #7856ff 0%, #f91880 40%, transparent 70%)" }} />
        <div className="relative z-10 mx-auto flex max-w-[800px] flex-col items-center">
          <div className="flex">
            {String(year)
              .split("")
              .map((d, i) => (
                <GlossyChip key={i} shape={i % 2 ? "tile" : "ball"} color={["#1d9bf0", "#f91880", "#ffb800", "#7856ff"][i]} size={70} rotate={[-8, 7, -4, 9][i]} className="-mx-[3px]">
                  {d}
                </GlossyChip>
              ))}
          </div>
          <h2 className="mt-9 font-display text-[clamp(34px,5.4vw,66px)] font-black leading-[0.95] tracking-[-0.05em]">Ready to see what you yapped about?</h2>
          <Cta className="mt-10 justify-center" />
        </div>
        <div aria-hidden className="grain grain-dark" />
      </section>

      {/* ---------------- footer ---------------- */}
      <footer className="border-t border-white/10 px-5 py-12 sm:px-8">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-[380px]">
            <Wordmark size={22} color="#fff" />
            <p className="mt-3 text-[14px] text-white/55">
              Made by{" "}
              <a href={`https://x.com/${OWNER.username}`} target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4">
                @{OWNER.username}
              </a>
              . Yapped is an independent project and is not affiliated with, endorsed by or sponsored by X Corp.
            </p>
          </div>
          <nav className="flex gap-6 text-[14px] text-white/70">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/wrap?demo=1" className="hover:text-white">
              Demo
            </Link>
          </nav>
        </div>
        <AdSlot id="landing-footer" className="mt-10" />
        <div className="mx-auto mt-10 flex max-w-[1100px] items-center gap-2 text-[12px] text-white/40">
          <Mark size={16} /> © {year} Yapped
        </div>
      </footer>

      {!unlocked && <FollowWall year={year} />}
    </div>
  );
}
