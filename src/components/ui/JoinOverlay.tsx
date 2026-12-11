"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import type { GiftData } from "@/types/museum";

export interface JoinSelection {
  name: string;
  color: string;
}

interface JoinOverlayProps {
  giftData: GiftData;
  onJoin: (selection: JoinSelection) => void;
}

const ACCENT_COLORS: Array<{ id: string; label: string; hex: string }> = [
  { id: "rose", label: "Rose", hex: "#e11d48" },
  { id: "gold", label: "Gold", hex: "#d4af37" },
  { id: "pearl", label: "Pearl", hex: "#f8fafc" },
];

export default function JoinOverlay({ giftData, onJoin }: JoinOverlayProps) {
  const quickNames = Array.from(
    new Set(
      [giftData.recipientName, giftData.senderName]
        .map((n) => n.trim())
        .filter(Boolean)
    )
  );

  const [name, setName] = useState(quickNames[0] ?? "Guest");
  const [selectedColor, setSelectedColor] = useState(ACCENT_COLORS[0].hex);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim() || quickNames[0] || "Guest";
    onJoin({ name: trimmed.slice(0, 24), color: selectedColor });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-overlay-heading"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d070a]/72 p-4 backdrop-blur-md"
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-[#1c0f16]/95 px-6 py-8 text-center shadow-[0_28px_90px_rgba(0,0,0,0.82)] sm:px-8 sm:py-10"
      >
        {/* Warm candlelight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(225, 29, 72, 0.55) 0%, rgba(212, 175, 55, 0.25) 55%, rgba(28, 15, 22, 0) 100%)",
          }}
        />

        <div className="relative z-10 inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#4a0e1f]/55 px-3.5 py-1 text-[11px] uppercase tracking-[0.22em] text-[#e8cf86]">
          <Sparkles className="h-3 w-3 text-[#d4af37]" />
          <span>{giftData.museumTitle}</span>
        </div>

        <h1
          id="join-overlay-heading"
          className="relative z-10 mt-4 font-serif text-3xl font-medium italic text-[#fff5eb] sm:text-4xl"
        >
          Who is entering the museum?
        </h1>

        <p className="relative z-10 mt-2 text-xs text-[#dfd0c6]/75 sm:text-sm">
          Pick your name to walk through the gallery together in real time.
        </p>

        {/* 1-tap quick-select pills */}
        {quickNames.length > 0 && (
          <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {quickNames.map((quickName) => {
              const isSelected = name.trim() === quickName;
              return (
                <button
                  key={quickName}
                  type="button"
                  onClick={() => setName(quickName)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition-all sm:text-sm ${
                    isSelected
                      ? "border-[#f2d68d] bg-gradient-to-r from-[#7a1b37] to-[#4a0e1f] text-[#fff6eb] shadow-[0_6px_20px_rgba(122,27,55,0.5)]"
                      : "border-[#d4af37]/30 bg-[#140a0f]/75 text-[#dfd0c6] hover:border-[#e8cf86]/65 hover:text-[#fff5eb]"
                  }`}
                >
                  <Heart
                    className={`h-3 w-3 ${
                      isSelected
                        ? "fill-[#e85d75] text-[#f4b3be]"
                        : "text-[#d4af37]/70"
                    }`}
                  />
                  <span>{quickName}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Optional custom name input */}
        <div className="relative z-10 mt-5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Or type your name…"
            maxLength={24}
            aria-label="Your display name"
            className="w-full rounded-xl border border-[#d4af37]/30 bg-[#13090e]/85 px-4 py-2.5 text-center text-sm text-[#fff5eb] placeholder:text-[#c7b3a8]/45 focus:border-[#e8cf86] focus:outline-none"
          />
        </div>

        {/* 3 accent color dots */}
        <div className="relative z-10 mt-5 flex flex-col items-center gap-2">
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#e8cf86]/80">
            Avatar Accent
          </span>
          <div className="flex items-center justify-center gap-4">
            {ACCENT_COLORS.map((swatch) => {
              const active = selectedColor === swatch.hex;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => setSelectedColor(swatch.hex)}
                  aria-label={`Choose ${swatch.label} accent color`}
                  aria-pressed={active}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all ${
                    active
                      ? "border-[#f2d68d] bg-[#4a0e1f]/65 text-[#fff6eb]"
                      : "border-[#d4af37]/20 bg-[#140a0f]/60 text-[#c7b3a8]/80 hover:border-[#d4af37]/50"
                  }`}
                >
                  <span
                    style={{ backgroundColor: swatch.hex }}
                    className={`h-3.5 w-3.5 rounded-full shadow-sm ${
                      active ? "ring-2 ring-[#fff5eb]/80 ring-offset-1 ring-offset-[#1c0f16]" : ""
                    }`}
                  />
                  <span>{swatch.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Enter button */}
        <button
          type="submit"
          className="group relative z-10 mt-7 inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#f2d68d]/75 bg-gradient-to-r from-[#b83256] via-[#8f1f40] to-[#65162d] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#fff6eb] shadow-[0_12px_32px_rgba(143,31,64,0.55)] transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8cf86]"
        >
          <span>Enter Museum</span>
          <ArrowRight className="h-4 w-4 text-[#f2d68d] transition-transform duration-300 group-hover:translate-x-1" />
        </button>
      </form>
    </div>
  );
}
