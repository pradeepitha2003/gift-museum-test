import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { valentineDemoGift } from "@/data/valentineDemo";

export default function HomePage() {
  const { museumTitle, subtitle, theme, recipientName } = valentineDemoGift;

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-[#160d12] px-6 py-16 text-[#f6ece4]">
      {/* Warm velvet & candlelight backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(122, 24, 52, 0.45) 0%, rgba(31, 20, 26, 0.72) 48%, rgba(22, 13, 18, 1) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(212, 175, 55, 0.35) 0%, rgba(74, 14, 31, 0) 70%)",
        }}
      />

      {/* Subtle architectural gallery frame */}
      <section className="relative z-10 flex w-full max-w-xl flex-col items-center rounded-2xl border border-[#d4af37]/25 bg-[#1f141a]/75 px-8 py-14 text-center shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-md sm:px-14 sm:py-16">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#4a0e1f]/50 px-4 py-1.5 text-xs uppercase tracking-[0.26em] text-[#e8cf86]">
          <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
          <span>Private Exhibition</span>
        </div>

        <p className="font-serif text-base italic tracking-wide text-[#d4af37]/85">
          Curated for {recipientName}
        </p>

        <h1 className="mt-3 font-serif text-5xl font-medium tracking-tight text-[#fbf3ea] sm:text-6xl">
          {museumTitle}
        </h1>

        <div className="my-6 h-px w-20 bg-gradient-to-r from-transparent via-[#d4af37]/70 to-transparent" />

        <p className="max-w-md text-base leading-relaxed text-[#dfd0c6]/85 sm:text-lg">
          {subtitle}
        </p>

        <p className="mt-2 text-sm text-[#c7b3a8]/65">{theme.tagline}</p>

        <div className="mt-10 flex w-full flex-col items-center justify-center gap-3.5 sm:w-auto sm:flex-row">
          <Link
            href="/create"
            className="group inline-flex w-full items-center justify-center gap-3 rounded-full border border-[#e8cf86]/70 bg-gradient-to-b from-[#7a1b37] to-[#4a0e1f] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#fdf4e3] shadow-[0_10px_32px_rgba(74,14,31,0.65)] transition-all duration-300 hover:border-[#f5de9a] hover:from-[#8f2142] hover:to-[#5a1226] hover:shadow-[0_12px_36px_rgba(212,175,55,0.28)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] sm:w-auto"
          >
            <Sparkles className="h-4 w-4 text-[#e8cf86]" />
            <span>Create Your Own Museum</span>
          </Link>

          <Link
            href="/museum"
            className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[#d4af37]/35 bg-[#160d12]/65 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#e8cf86] transition-all duration-300 hover:border-[#e8cf86]/75 hover:bg-[#4a0e1f]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] sm:w-auto"
          >
            <span>Walk Through Demo</span>
            <ArrowRight className="h-4 w-4 text-[#e8cf86] transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </section>
    </main>
  );
}
