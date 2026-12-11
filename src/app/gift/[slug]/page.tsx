import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, HeartOff, Sparkles } from "lucide-react";
import MuseumExperience from "@/components/museum/MuseumExperience";
import {
  getSupabaseClientOrNull,
  giftRowToGiftData,
} from "@/lib/supabase";
import type { GiftRecordRow } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Private Memory Museum",
  description: "A private 3D memory gallery.",
  robots: {
    index: false,
    follow: false,
  },
};

interface GiftPageProps {
  params: Promise<{ slug: string }>;
}

function MuseumNotFoundScreen({ reason }: { reason?: string }) {
  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-[#160d12] px-6 py-16 text-[#f6ece4]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(122, 24, 52, 0.38) 0%, rgba(31, 20, 26, 0.78) 50%, rgba(22, 13, 18, 1) 100%)",
        }}
      />

      <section className="relative z-10 flex w-full max-w-md flex-col items-center rounded-2xl border border-[#d4af37]/30 bg-[#1f141a]/80 px-8 py-12 text-center shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-md">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#d4af37]/35 bg-[#4a0e1f]/60">
          <HeartOff className="h-6 w-6 text-[#e8cf86]" />
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.24em] text-[#e8cf86]/90">
          <Sparkles className="h-3 w-3 text-[#d4af37]" />
          <span>Private Exhibition</span>
        </p>

        <h1 className="mt-3 font-serif text-4xl font-medium text-[#fbf3ea]">
          Museum Not Found
        </h1>

        <div className="my-5 h-px w-16 bg-gradient-to-r from-transparent via-[#d4af37]/70 to-transparent" />

        <p className="text-sm leading-relaxed text-[#dfd0c6]/85">
          {reason ??
            "We couldn't find a private gallery at this link. Please double-check the URL or create a new memory museum."}
        </p>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/60 bg-gradient-to-b from-[#65162d] to-[#4a0e1f] px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-[#fdf4e3] transition-colors hover:border-[#e8cf86] hover:from-[#7a1b37] hover:to-[#5a1226]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#e8cf86]" />
            <span>Return Home</span>
          </Link>

          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#160d12]/65 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-[#e8cf86] transition-colors hover:border-[#e8cf86]/70 hover:bg-[#4a0e1f]/40"
          >
            <span>Create a Museum</span>
          </Link>
        </div>
      </section>
    </main>
  );
}

async function GiftMuseumLoader({ params }: GiftPageProps) {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug).trim();

  if (!cleanSlug) {
    return <MuseumNotFoundScreen />;
  }

  const supabase = getSupabaseClientOrNull();
  if (!supabase) {
    return (
      <MuseumNotFoundScreen reason="Gallery storage is not configured yet. Please check your Supabase environment variables." />
    );
  }

  let giftRow: GiftRecordRow | null = null;

  try {
    const { data, error } = await supabase
      .from("gifts")
      .select(
        "id, slug, theme_id, museum_title, recipient_name, sender_name, centerpiece, photos, created_at"
      )
      .eq("slug", cleanSlug)
      .maybeSingle<GiftRecordRow>();

    if (!error && data) {
      giftRow = data;
    }
  } catch {
    giftRow = null;
  }

  if (!giftRow) {
    return <MuseumNotFoundScreen />;
  }

  const giftData = giftRowToGiftData(giftRow);
  return <MuseumExperience giftData={giftData} roomId={cleanSlug} />;
}

export default function GiftSlugPage({ params }: GiftPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-[#160d12] text-sm uppercase tracking-[0.24em] text-[#e8cf86]/80">
          Opening Private Gallery…
        </div>
      }
    >
      <GiftMuseumLoader params={params} />
    </Suspense>
  );
}
