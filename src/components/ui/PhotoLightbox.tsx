"use client";

import { useEffect } from "react";
import { Calendar, Heart, X } from "lucide-react";
import type { MemoryPhoto } from "@/types/museum";

interface PhotoLightboxProps {
  photo: MemoryPhoto | null;
  hasLoadedImage: boolean;
  onClose: () => void;
}

export default function PhotoLightbox({
  photo,
  hasLoadedImage,
  onClose,
}: PhotoLightboxProps) {
  useEffect(() => {
    if (!photo) return;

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
  }, [photo, onClose]);

  if (!photo) return null;

  const [gradientStart, gradientEnd] = photo.accentGradient;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-memory-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d070a]/80 p-4 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-[#d4af37]/35 bg-[#1b1016]/95 shadow-[0_28px_90px_rgba(0,0,0,0.78)]"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close memory lightbox"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#d4af37]/35 bg-[#160d12]/80 text-[#f6ece4] backdrop-blur-sm transition-colors hover:border-[#e8cf86] hover:bg-[#4a0e1f]"
        >
          <X className="h-4 w-4 text-[#e8cf86]" />
        </button>

        {/* Framed photo or styled romantic placeholder */}
        <div className="p-4 pb-0 sm:p-5 sm:pb-0">
          <div className="flex items-center justify-center overflow-hidden rounded-xl border border-[#d4af37]/40 bg-[#12080d]">
            {hasLoadedImage && photo.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo.imageUrl}
                alt={photo.title}
                crossOrigin="anonymous"
                className="max-h-[58vh] w-full object-contain"
              />
            ) : (
              <div
                style={{
                  background: `linear-gradient(135deg, ${gradientStart} 0%, ${gradientEnd} 100%)`,
                }}
                className="relative flex aspect-[4/3] w-full flex-col items-center justify-center px-6 text-center"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 45%, rgba(255, 232, 198, 0.14) 0%, rgba(18, 9, 14, 0.62) 100%)",
                  }}
                />
                <div className="pointer-events-none absolute inset-3 rounded-lg border border-[#d4af37]/55" />
                <div className="pointer-events-none absolute inset-4.5 rounded-md border border-[#e8cf86]/25" />

                <Heart className="relative z-10 mb-3 h-6 w-6 text-[#e8cf86]/85" />
                <p className="relative z-10 text-xs uppercase tracking-[0.26em] text-[#ebd38f]">
                  {photo.date}
                </p>
                <p className="relative z-10 mt-2 max-w-xs font-serif text-2xl italic text-[#fbf3ea] sm:text-3xl">
                  {photo.title}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Memory caption & note */}
        <div className="px-6 pb-7 pt-5 sm:px-7">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/25 bg-[#4a0e1f]/45 px-3 py-1 text-xs uppercase tracking-[0.2em] text-[#e8cf86]">
            <Calendar className="h-3 w-3 text-[#d4af37]" />
            <span>{photo.date}</span>
          </div>

          <h2
            id="lightbox-memory-title"
            className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#fbf3ea]"
          >
            {photo.title}
          </h2>

          <div className="my-4 h-px w-16 bg-gradient-to-r from-[#d4af37]/75 to-transparent" />

          <p className="text-base leading-relaxed text-[#e5d8cf]/90">
            {photo.note}
          </p>
        </div>
      </div>
    </div>
  );
}
