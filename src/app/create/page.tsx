"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Heart,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { valentineDemoGift } from "@/data/valentineDemo";
import { compressImageFile } from "@/lib/imageCompression";
import {
  GIFT_PHOTO_BUCKET,
  getSupabaseClient,
} from "@/lib/supabase";
import type { StoredPhotoEntry } from "@/lib/supabase";

interface MemorySlotForm {
  slotIndex: number;
  wallLabel: string;
  file: File | null;
  previewUrl: string | null;
  title: string;
  date: string;
  note: string;
}

interface CreatedGiftSummary {
  slug: string;
  shareUrl: string;
  qrDataUrl: string;
  museumTitle: string;
  recipientName: string;
  senderName: string;
}

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function generateUrlSafeSlug(length = 12): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return result;
}

function createInitialSlots(): MemorySlotForm[] {
  return valentineDemoGift.memories.map((mem, idx) => ({
    slotIndex: idx,
    wallLabel:
      mem.wall === "left"
        ? `Left Wall • Frame ${idx + 1}`
        : `Right Wall • Frame ${idx + 1}`,
    file: null,
    previewUrl: null,
    title: "",
    date: "",
    note: "",
  }));
}

async function generateDownloadableQrCardPng(
  summary: CreatedGiftSummary
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1180;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return summary.qrDataUrl;
  }

  // Deep burgundy-plum velvet background gradient
  const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bg.addColorStop(0, "#240a14");
  bg.addColorStop(0.5, "#4a0e1f");
  bg.addColorStop(1, "#190c12");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle warm gold radial highlight behind QR
  const radial = ctx.createRadialGradient(450, 560, 80, 450, 560, 430);
  radial.addColorStop(0, "rgba(212, 175, 55, 0.22)");
  radial.addColorStop(1, "rgba(22, 13, 18, 0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Double brushed-gold border
  ctx.strokeStyle = "rgba(212, 175, 55, 0.8)";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.strokeStyle = "rgba(232, 207, 134, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, canvas.width - 104, canvas.height - 104);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Top eyebrow
  ctx.fillStyle = "#e8cf86";
  ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("PRIVATE 3D MEMORY EXHIBITION", 450, 118);

  // Recipient subtitle
  ctx.fillStyle = "rgba(246, 236, 228, 0.85)";
  ctx.font = 'italic 400 28px "Palatino Linotype", Georgia, serif';
  ctx.fillText(`Curated for ${summary.recipientName}`, 450, 168);

  // Museum Title
  ctx.fillStyle = "#fff7ee";
  ctx.font = '500 54px "Palatino Linotype", Georgia, serif';
  const titleText =
    summary.museumTitle.length > 26
      ? `${summary.museumTitle.slice(0, 25)}…`
      : summary.museumTitle;
  ctx.fillText(titleText, 450, 240);

  // Gold hairline divider
  ctx.fillStyle = "rgba(212, 175, 55, 0.78)";
  ctx.fillRect(365, 294, 170, 2);

  // Warm ivory frame around the scannable QR code
  const qrBoxSize = 520;
  const qrBoxX = (canvas.width - qrBoxSize) / 2;
  const qrBoxY = 342;
  ctx.fillStyle = "#fdf6ec";
  ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 6;
  ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

  // Draw QR code image cleanly inside the ivory frame
  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not render QR image."));
    img.src = summary.qrDataUrl;
  });
  ctx.drawImage(qrImg, qrBoxX + 24, qrBoxY + 24, qrBoxSize - 48, qrBoxSize - 48);

  // Scan instructions
  ctx.fillStyle = "#f6ece4";
  ctx.font = '500 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("Scan to walk through your private gallery", 450, 945);

  ctx.fillStyle = "#e8cf86";
  ctx.font = 'italic 400 30px "Palatino Linotype", Georgia, serif';
  ctx.fillText(`With love, ${summary.senderName}`, 450, 1020);

  ctx.fillStyle = "rgba(246, 236, 228, 0.45)";
  ctx.font = '400 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(summary.shareUrl, 450, 1088);

  return canvas.toDataURL("image/png");
}

export default function CreateMuseumPage() {
  const [museumTitle, setMuseumTitle] = useState("The Museum of Us");
  const [recipientName, setRecipientName] = useState("");
  const [senderName, setSenderName] = useState("");

  const [question, setQuestion] = useState(
    valentineDemoGift.centerpiece.question
  );
  const [yesHeading, setYesHeading] = useState(
    valentineDemoGift.centerpiece.yesHeading
  );
  const [yesSubtext, setYesSubtext] = useState(
    valentineDemoGift.centerpiece.yesSubtext
  );

  const [slots, setSlots] = useState<MemorySlotForm[]>(createInitialSlots);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdGift, setCreatedGift] = useState<CreatedGiftSummary | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [isDownloadingQr, setIsDownloadingQr] = useState(false);

  const previewUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const uploadedPhotoCount = slots.filter((slot) => slot.file !== null).length;

  const handleSlotFileChange = (
    slotIndex: number,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    previewUrlsRef.current.add(previewUrl);

    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.slotIndex !== slotIndex) return slot;
        if (slot.previewUrl) {
          URL.revokeObjectURL(slot.previewUrl);
          previewUrlsRef.current.delete(slot.previewUrl);
        }
        return { ...slot, file, previewUrl };
      })
    );
    setErrorMessage(null);
  };

  const handleRemoveSlotPhoto = (slotIndex: number) => {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.slotIndex !== slotIndex) return slot;
        if (slot.previewUrl) {
          URL.revokeObjectURL(slot.previewUrl);
          previewUrlsRef.current.delete(slot.previewUrl);
        }
        return { ...slot, file: null, previewUrl: null };
      })
    );
  };

  const handleSlotFieldChange = (
    slotIndex: number,
    field: "title" | "date" | "note",
    value: string
  ) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.slotIndex === slotIndex ? { ...slot, [field]: value } : slot
      )
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (uploadedPhotoCount < 1) {
      setErrorMessage(
        "Please add at least 1 photo to one of the 6 memory frames (empty slots automatically show styled romantic cards)."
      );
      return;
    }

    setIsSubmitting(true);
    setStatusMessage("Connecting to gallery storage…");

    try {
      const supabase = getSupabaseClient();
      const slug = generateUrlSafeSlug(12);
      const photosPayload: StoredPhotoEntry[] = [];

      let uploadedSoFar = 0;

      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        let publicImageUrl: string | null = null;

        if (slot.file) {
          uploadedSoFar += 1;
          setStatusMessage(
            `Compressing & uploading photo ${uploadedSoFar} of ${uploadedPhotoCount}…`
          );

          const compressed = await compressImageFile(slot.file, 1024, 0.82);
          const storagePath = `${slug}/memory-${i + 1}.${compressed.extension}`;

          const { error: uploadError } = await supabase.storage
            .from(GIFT_PHOTO_BUCKET)
            .upload(storagePath, compressed.blob, {
              contentType: compressed.contentType,
              cacheControl: "31536000",
              upsert: true,
            });

          if (uploadError) {
            throw new Error(
              `Photo ${i + 1} upload failed: ${uploadError.message}`
            );
          }

          const { data: publicUrlData } = supabase.storage
            .from(GIFT_PHOTO_BUCKET)
            .getPublicUrl(storagePath);

          publicImageUrl = publicUrlData.publicUrl;
        }

        photosPayload.push({
          slotIndex: i,
          title: slot.title.trim() || `Memory ${i + 1}`,
          date: slot.date.trim() || "Timeless Moment",
          note:
            slot.note.trim() ||
            "A cherished moment preserved inside this private gallery.",
          imageUrl: publicImageUrl,
        });
      }

      setStatusMessage("Saving your private museum…");

      const cleanTitle = museumTitle.trim() || "The Museum of Us";
      const cleanRecipient = recipientName.trim() || "My Favorite Person";
      const cleanSender = senderName.trim() || "Yours Always";

      const { error: insertError } = await supabase.from("gifts").insert({
        slug,
        theme_id: "valentine",
        museum_title: cleanTitle,
        recipient_name: cleanRecipient,
        sender_name: cleanSender,
        centerpiece: {
          eyebrow: valentineDemoGift.centerpiece.eyebrow,
          question: question.trim() || valentineDemoGift.centerpiece.question,
          promptLabel: "Tap to Answer",
          yesLabel: valentineDemoGift.centerpiece.yesLabel,
          noMessages: valentineDemoGift.centerpiece.noMessages,
          yesHeading:
            yesHeading.trim() || valentineDemoGift.centerpiece.yesHeading,
          yesSubtext:
            yesSubtext.trim() || valentineDemoGift.centerpiece.yesSubtext,
          replayLabel: valentineDemoGift.centerpiece.replayLabel,
        },
        photos: photosPayload,
      });

      if (insertError) {
        throw new Error(`Could not save museum: ${insertError.message}`);
      }

      setStatusMessage("Generating your QR keepsake card…");

      const shareUrl = `${window.location.origin}/gift/${slug}`;
      const qrDataUrl = await QRCode.toDataURL(shareUrl, {
        width: 520,
        margin: 2,
        errorCorrectionLevel: "M",
        color: {
          dark: "#4a0e1f",
          light: "#fdf6ec",
        },
      });

      setCreatedGift({
        slug,
        shareUrl,
        qrDataUrl,
        museumTitle: cleanTitle,
        recipientName: cleanRecipient,
        senderName: cleanSender,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your museum.";
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
      setStatusMessage(null);
    }
  };

  const handleCopyLink = async () => {
    if (!createdGift) return;
    try {
      await navigator.clipboard.writeText(createdGift.shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard API is unavailable
    }
  };

  const handleDownloadQrCard = async () => {
    if (!createdGift) return;
    setIsDownloadingQr(true);
    try {
      const pngDataUrl = await generateDownloadableQrCardPng(createdGift);
      const link = document.createElement("a");
      link.href = pngDataUrl;
      link.download = `museum-qr-${createdGift.slug}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloadingQr(false);
    }
  };

  const handleResetBuilder = () => {
    setCreatedGift(null);
    setCopied(false);
    setErrorMessage(null);
    setSlots((prev) => {
      prev.forEach((s) => {
        if (s.previewUrl) {
          URL.revokeObjectURL(s.previewUrl);
          previewUrlsRef.current.delete(s.previewUrl);
        }
      });
      return createInitialSlots();
    });
  };

  return (
    <main className="relative min-h-dvh overflow-x-hidden bg-[#160d12] px-4 py-8 text-[#f6ece4] sm:px-6 sm:py-12">
      {/* Ambient velvet candlelight backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(122, 24, 52, 0.42) 0%, rgba(31, 20, 26, 0.78) 46%, rgba(22, 13, 18, 1) 100%)",
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-4xl">
        {/* Header Bar */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#1f141a]/80 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#f6ece4] backdrop-blur-md transition-colors hover:border-[#d4af37]/70 hover:bg-[#4a0e1f]/70"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#d4af37]" />
            <span>Home</span>
          </Link>

          <Link
            href="/museum"
            className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/25 bg-[#1f141a]/70 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#e8cf86] backdrop-blur-md transition-colors hover:border-[#e8cf86]/70 hover:bg-[#4a0e1f]/50"
          >
            <span>Preview Demo Hall</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        {createdGift ? (
          /* Success Screen: Share Link + QR Card + Open Museum */
          <section className="mx-auto max-w-2xl rounded-2xl border border-[#d4af37]/35 bg-[#1f141a]/85 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.68)] backdrop-blur-md sm:p-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#e8cf86]/50 bg-gradient-to-b from-[#6e1733] to-[#3f0b1b] shadow-[0_0_32px_rgba(232,93,117,0.35)]">
              <Heart className="h-7 w-7 fill-[#e85d75] text-[#f4b3be]" />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#4a0e1f]/50 px-3.5 py-1 text-[11px] uppercase tracking-[0.24em] text-[#e8cf86]">
              <Sparkles className="h-3 w-3 text-[#d4af37]" />
              <span>Private Link Generated</span>
            </div>

            <h1 className="mt-4 font-serif text-4xl font-medium text-[#fff5eb] sm:text-5xl">
              Your Museum is Ready!
            </h1>

            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#dfd0c6]/85 sm:text-base">
              Share this private link or printable QR keepsake card with{" "}
              <span className="text-[#f2d68d]">{createdGift.recipientName}</span>.
              It stays unlisted from search engines.
            </p>

            {/* Shareable URL + Copy button */}
            <div className="mt-7 flex flex-col gap-2.5 rounded-xl border border-[#d4af37]/30 bg-[#140a0f]/85 p-3 sm:flex-row sm:items-center">
              <input
                type="text"
                readOnly
                value={createdGift.shareUrl}
                aria-label="Shareable museum link"
                className="w-full truncate bg-transparent px-2 py-1.5 text-center font-mono text-xs text-[#f6ece4] focus:outline-none sm:text-left sm:text-sm"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#e8cf86]/60 bg-[#4a0e1f] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#fff6eb] transition-colors hover:bg-[#66142c]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#e8cf86]" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#e8cf86]" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>

            {/* Scannable Velvet & Gold QR Card */}
            <div className="mx-auto mt-7 max-w-xs rounded-2xl border border-[#d4af37]/45 bg-gradient-to-b from-[#3d0c1c] to-[#1a0d13] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#e8cf86]">
                Scan to Enter
              </p>
              <p className="mt-1 font-serif text-xl italic text-[#fff5eb]">
                {createdGift.museumTitle}
              </p>

              <div className="mt-4 overflow-hidden rounded-xl border-2 border-[#d4af37]/75 bg-[#fdf6ec] p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={createdGift.qrDataUrl}
                  alt={`QR code for ${createdGift.museumTitle}`}
                  className="mx-auto h-52 w-52"
                />
              </div>

              <p className="mt-3 font-serif text-sm italic text-[#e8cf86]/90">
                With love, {createdGift.senderName}
              </p>
            </div>

            {/* Primary Actions */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href={`/gift/${createdGift.slug}`}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[#f2d68d]/70 bg-gradient-to-r from-[#b83256] via-[#8f1f40] to-[#65162d] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#fff6eb] shadow-[0_10px_30px_rgba(143,31,64,0.5)] transition-all hover:brightness-110 sm:w-auto"
              >
                <span>Open Museum Now</span>
                <ArrowRight className="h-4 w-4 text-[#f2d68d]" />
              </Link>

              <button
                type="button"
                onClick={handleDownloadQrCard}
                disabled={isDownloadingQr}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#d4af37]/45 bg-[#160d12]/70 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#e8cf86] transition-colors hover:border-[#e8cf86] hover:bg-[#4a0e1f]/50 disabled:opacity-60 sm:w-auto"
              >
                <Download className="h-4 w-4" />
                <span>
                  {isDownloadingQr ? "Preparing PNG…" : "Download QR Card (PNG)"}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetBuilder}
              className="mt-6 cursor-pointer text-xs uppercase tracking-[0.18em] text-[#c7b3a8]/70 underline-offset-4 transition-colors hover:text-[#e8cf86] hover:underline"
            >
              Create Another Museum
            </button>
          </section>
        ) : (
          /* Gift Builder Form */
          <>
            <div className="mb-8 text-center">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#4a0e1f]/50 px-4 py-1.5 text-xs uppercase tracking-[0.24em] text-[#e8cf86]">
                <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
                <span>No Account Needed</span>
              </div>
              <h1 className="font-serif text-4xl font-medium tracking-tight text-[#fff5eb] sm:text-5xl">
                Curate Your Private Museum
              </h1>
              <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[#dfd0c6]/80 sm:text-base">
                Add up to 6 cherished photos, write your notes, and personalize
                the centerpiece question. We&apos;ll build a private 3D hall and
                scannable QR card in seconds.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Section 1: Museum Details */}
              <section className="rounded-2xl border border-[#d4af37]/25 bg-[#1f141a]/80 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-7">
                <h2 className="font-serif text-2xl font-medium text-[#fbf3ea]">
                  1. Museum Details
                </h2>
                <p className="mt-1 text-xs text-[#c7b3a8]/75 sm:text-sm">
                  Personalize the gallery nameplate and dedication.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <label className="block sm:col-span-1">
                    <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#e8cf86]/90">
                      Museum Title
                    </span>
                    <input
                      type="text"
                      value={museumTitle}
                      onChange={(e) => setMuseumTitle(e.target.value)}
                      placeholder="The Museum of Us"
                      maxLength={60}
                      className="w-full rounded-xl border border-[#d4af37]/25 bg-[#140a0f]/80 px-3.5 py-2.5 text-sm text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#e8cf86]/90">
                      Recipient Name
                    </span>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="e.g. Maya"
                      maxLength={40}
                      className="w-full rounded-xl border border-[#d4af37]/25 bg-[#140a0f]/80 px-3.5 py-2.5 text-sm text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#e8cf86]/90">
                      Your Name
                    </span>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="e.g. Alex"
                      maxLength={40}
                      className="w-full rounded-xl border border-[#d4af37]/25 bg-[#140a0f]/80 px-3.5 py-2.5 text-sm text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none"
                    />
                  </label>
                </div>
              </section>

              {/* Section 2: Centerpiece Screen */}
              <section className="rounded-2xl border border-[#d4af37]/25 bg-[#1f141a]/80 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-7">
                <h2 className="font-serif text-2xl font-medium text-[#fbf3ea]">
                  2. Far-Wall Centerpiece Screen
                </h2>
                <p className="mt-1 text-xs text-[#c7b3a8]/75 sm:text-sm">
                  The glowing finale display at the end of the hall—answering
                  &ldquo;Yes&rdquo; launches the 3D heart burst.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#e8cf86]/90">
                      Interactive Question
                    </span>
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="Do you love me?"
                      maxLength={70}
                      className="w-full rounded-xl border border-[#d4af37]/25 bg-[#140a0f]/80 px-3.5 py-2.5 text-sm text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#e8cf86]/90">
                      Celebration Heading
                    </span>
                    <input
                      type="text"
                      value={yesHeading}
                      onChange={(e) => setYesHeading(e.target.value)}
                      placeholder="Forever & Always"
                      maxLength={50}
                      className="w-full rounded-xl border border-[#d4af37]/25 bg-[#140a0f]/80 px-3.5 py-2.5 text-sm text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#e8cf86]/90">
                      Celebration Message
                    </span>
                    <textarea
                      rows={2}
                      value={yesSubtext}
                      onChange={(e) => setYesSubtext(e.target.value)}
                      placeholder="Thank you for being my favorite adventure…"
                      maxLength={180}
                      className="w-full resize-none rounded-xl border border-[#d4af37]/25 bg-[#140a0f]/80 px-3.5 py-2.5 text-sm text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none"
                    />
                  </label>
                </div>
              </section>

              {/* Section 3: 6 Framed Memory Slots */}
              <section className="rounded-2xl border border-[#d4af37]/25 bg-[#1f141a]/80 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-[#fbf3ea]">
                      3. Gallery Memory Frames
                    </h2>
                    <p className="mt-1 text-xs text-[#c7b3a8]/75 sm:text-sm">
                      Upload 1 to 6 photos (automatically resized for crisp,
                      fast 3D loading). Empty frames become romantic velvet
                      title cards.
                    </p>
                  </div>
                  <span className="rounded-full border border-[#d4af37]/30 bg-[#4a0e1f]/55 px-3 py-1 text-xs text-[#e8cf86]">
                    {uploadedPhotoCount} / 6 photos added
                  </span>
                </div>

                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  {slots.map((slot) => (
                    <div
                      key={slot.slotIndex}
                      className="flex flex-col rounded-xl border border-[#d4af37]/20 bg-[#150c11]/85 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-[0.2em] text-[#e8cf86]/90">
                          {slot.wallLabel}
                        </span>
                        {slot.previewUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveSlotPhoto(slot.slotIndex)
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#e88a9a] transition-colors hover:text-[#ffb4c1]"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      {/* Image Picker + Thumbnail Preview */}
                      <label className="group relative flex aspect-[16/10] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#d4af37]/35 bg-[#1d1117] transition-colors hover:border-[#e8cf86]/70">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleSlotFileChange(slot.slotIndex, e)
                          }
                          className="sr-only"
                        />
                        {slot.previewUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={slot.previewUrl}
                            alt={`Memory ${slot.slotIndex + 1} preview`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 px-4 text-center">
                            <ImagePlus className="h-6 w-6 text-[#d4af37]/80 transition-transform group-hover:scale-110" />
                            <span className="text-xs font-medium text-[#ebd8cc]">
                              Tap to choose a photo
                            </span>
                            <span className="text-[11px] text-[#c7b3a8]/55">
                              Optional • Portrait or landscape
                            </span>
                          </div>
                        )}
                      </label>

                      <div className="mt-3.5 space-y-2.5">
                        <div className="grid grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            value={slot.title}
                            onChange={(e) =>
                              handleSlotFieldChange(
                                slot.slotIndex,
                                "title",
                                e.target.value
                              )
                            }
                            placeholder={`Memory ${slot.slotIndex + 1} Title`}
                            maxLength={50}
                            className="col-span-2 rounded-lg border border-[#d4af37]/20 bg-[#11080d] px-3 py-2 text-xs text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none sm:text-sm"
                          />
                          <input
                            type="text"
                            value={slot.date}
                            onChange={(e) =>
                              handleSlotFieldChange(
                                slot.slotIndex,
                                "date",
                                e.target.value
                              )
                            }
                            placeholder="Date"
                            maxLength={24}
                            className="rounded-lg border border-[#d4af37]/20 bg-[#11080d] px-3 py-2 text-xs text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none sm:text-sm"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={slot.note}
                          onChange={(e) =>
                            handleSlotFieldChange(
                              slot.slotIndex,
                              "note",
                              e.target.value
                            )
                          }
                          placeholder="Write a short sweet note about this moment…"
                          maxLength={220}
                          className="w-full resize-none rounded-lg border border-[#d4af37]/20 bg-[#11080d] px-3 py-2 text-xs text-[#fff5eb] placeholder:text-[#c7b3a8]/40 focus:border-[#e8cf86] focus:outline-none sm:text-sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Validation / Error Banner */}
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#e85d75]/50 bg-[#4a0e1f]/70 px-4 py-3 text-sm text-[#ffdce2]"
                >
                  {errorMessage}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex flex-col items-center gap-3 pb-6">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-[#f2d68d]/70 bg-gradient-to-r from-[#b83256] via-[#8f1f40] to-[#65162d] px-9 py-4 text-sm font-medium uppercase tracking-[0.2em] text-[#fff6eb] shadow-[0_14px_40px_rgba(143,31,64,0.55)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[#f2d68d]" />
                      <span>{statusMessage ?? "Creating Museum…"}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-[#f2d68d]" />
                      <span>Generate Private Museum</span>
                    </>
                  )}
                </button>
                <p className="text-xs text-[#c7b3a8]/65">
                  Private links are unlisted from search engines and ready to
                  share instantly.
                </p>
              </div>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
