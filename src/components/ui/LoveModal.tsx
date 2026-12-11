"use client";

import { useEffect, useState } from "react";
import { Heart, Sparkles, X } from "lucide-react";
import type { CenterpieceContent } from "@/types/museum";
import { playRomanticChime } from "@/lib/romanticChime";

interface LoveModalProps {
  content: CenterpieceContent;
  onAccept: () => void;
  onClose: () => void;
}

const NO_NUDGE_OFFSETS: [number, number][] = [
  [0, 0],
  [8, -4],
  [-10, 5],
  [12, 6],
  [-12, -5],
  [10, 4],
];

export default function LoveModal({
  content,
  onAccept,
  onClose,
}: LoveModalProps) {
  const [noCount, setNoCount] = useState(0);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const maxNoSteps = content.noMessages.length;
  const isFinalStep = noCount >= maxNoSteps;

  const subtitle =
    noCount === 0
      ? "Every memory in this hall led up to this moment."
      : content.noMessages[Math.min(noCount - 1, maxNoSteps - 1)];

  // Smooth, mobile-safe growth for the Yes button (clamped cleanly for 375px viewports)
  const clampedStep = Math.min(noCount, maxNoSteps);
  const yesFontSizePx = 15 + clampedStep * 1.1; // 15px -> ~21.6px
  const yesPadX = 26 + clampedStep * 4; // 26px -> 50px
  const yesPadY = 12 + clampedStep * 2.2; // 12px -> ~25px
  const yesScale = 1 + clampedStep * 0.022; // subtle lift, max ~1.13

  // Gentle shrink + playful nudge for the No button
  const noScale = Math.max(0.84, 1 - clampedStep * 0.032);
  const [nudgeX, nudgeY] =
    NO_NUDGE_OFFSETS[Math.min(noCount, NO_NUDGE_OFFSETS.length - 1)];

  const handleYesClick = () => {
    playRomanticChime();
    onAccept();
  };

  const handleNoClick = () => {
    setNoCount((prev) => Math.min(prev + 1, maxNoSteps));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="love-modal-question"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d070a]/80 p-4 backdrop-blur-md"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-[#1c0f16]/95 px-6 py-9 text-center shadow-[0_28px_90px_rgba(0,0,0,0.8)] sm:px-9 sm:py-11"
      >
        {/* Subtle warm rose-gold top glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(232, 93, 117, 0.7) 0%, rgba(212, 175, 55, 0.25) 55%, rgba(28, 15, 22, 0) 100%)",
          }}
        />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close question modal"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#d4af37]/30 bg-[#160d12]/80 text-[#f6ece4] transition-colors hover:border-[#e8cf86] hover:bg-[#4a0e1f]"
        >
          <X className="h-4 w-4 text-[#e8cf86]" />
        </button>

        {/* Gently pulsing heart emblem */}
        <div className="relative z-10 mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#e8cf86]/45 bg-gradient-to-b from-[#6e1733]/90 to-[#3d0b1b]/90 shadow-[0_0_32px_rgba(232,93,117,0.35)]">
          <Heart className="h-8 w-8 animate-pulse fill-[#e85d75] text-[#f4b3be]" />
        </div>

        <p className="relative z-10 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.24em] text-[#e8cf86]/90">
          <Sparkles className="h-3 w-3 text-[#d4af37]" />
          <span>{content.eyebrow}</span>
        </p>

        <h2
          id="love-modal-question"
          className="relative z-10 mt-3 font-serif text-4xl font-medium italic tracking-tight text-[#fff5eb] sm:text-5xl"
        >
          {content.question}
        </h2>

        <div className="relative z-10 mx-auto my-5 h-px w-16 bg-gradient-to-r from-transparent via-[#d4af37]/75 to-transparent" />

        <p className="relative z-10 min-h-[3rem] px-1 text-sm leading-relaxed text-[#e8d9cf]/90 sm:text-base">
          {subtitle}
        </p>

        {/* Action buttons — wrap safely on 375px screens */}
        <div className="relative z-10 mt-7 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={handleYesClick}
            style={{
              fontSize: `${yesFontSizePx}px`,
              paddingLeft: `${yesPadX}px`,
              paddingRight: `${yesPadX}px`,
              paddingTop: `${yesPadY}px`,
              paddingBottom: `${yesPadY}px`,
              transform: `scale(${yesScale})`,
            }}
            className="max-w-full cursor-pointer rounded-full border border-[#f2d68d]/75 bg-gradient-to-r from-[#cf4b70] via-[#b22c52] to-[#871b3c] font-medium tracking-wide text-[#fff7ee] shadow-[0_10px_28px_rgba(207,75,112,0.45)] transition-all duration-300 hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8cf86]"
          >
            Yes
          </button>

          {isFinalStep ? (
            <button
              type="button"
              onClick={handleYesClick}
              className="cursor-pointer rounded-full border border-[#e8cf86]/70 bg-gradient-to-r from-[#b8892a] to-[#d4af37] px-6 py-3 text-sm font-semibold tracking-wide text-[#1f0f15] shadow-[0_8px_24px_rgba(212,175,55,0.35)] transition-all duration-300 hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2d68d]"
            >
              Yes! ♥
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNoClick}
              style={{
                transform: `translate(${nudgeX}px, ${nudgeY}px) scale(${noScale})`,
              }}
              className="cursor-pointer rounded-full border border-[#d4af37]/30 bg-[#160d12]/45 px-5 py-2.5 text-sm font-medium text-[#d9c8be]/85 transition-all duration-300 hover:border-[#d4af37]/60 hover:text-[#fff5eb] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/60"
            >
              No
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
