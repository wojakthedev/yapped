import Link from "next/link";
import type { ReactNode } from "react";
import { meshBackground, THEMES, type ThemeId } from "@/lib/themes";
import { Bubble } from "./decor";
import { Wordmark } from "./Logo";

export function LegalPage({ title, kicker, updated, theme = "sky", children }: { title: string; kicker: string; updated: string; theme?: ThemeId; children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-[#fbfaf7] text-ink">
      <section className="relative overflow-hidden" style={{ background: meshBackground(THEMES[theme], 3) }}>
        <header className="relative z-10 mx-auto flex max-w-[860px] items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" aria-label="Yapped home">
            <Wordmark size={22} />
          </Link>
          <Link href="/start" className="rounded-full border-2 border-ink bg-white px-4 py-2 text-[14px] font-semibold hover:bg-[#ffd23f]">
            Get my wrap
          </Link>
        </header>
        <div className="relative z-10 mx-auto max-w-[860px] px-5 pb-14 pt-10 sm:px-8">
          <Bubble size={16} className="-rotate-2">
            {kicker}
          </Bubble>
          <h1 className="mt-7 font-display text-[clamp(40px,7vw,72px)] font-black leading-[0.95] tracking-[-0.05em]">{title}</h1>
          <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.12em] text-[#2b3a55]">Last updated {updated}</p>
        </div>
        <div aria-hidden className="grain" />
      </section>
      <article className="legal mx-auto max-w-[760px] px-5 py-14 text-[16.5px] leading-[1.7] text-[#22202b] sm:px-8">{children}</article>
      <footer className="border-t-2 border-ink bg-ink px-5 py-8 text-[13px] text-white/60 sm:px-8">
        <div className="mx-auto flex max-w-[760px] flex-wrap justify-between gap-4">
          <span>Yapped is not affiliated with, endorsed by or sponsored by X Corp.</span>
          <span className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/" className="hover:text-white">
              Home
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
