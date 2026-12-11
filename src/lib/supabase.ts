import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { valentineDemoGift, valentineTheme } from "@/data/valentineDemo";
import type {
  CenterpieceContent,
  GiftData,
  MemoryPhoto,
  WallSide,
} from "@/types/museum";

export const GIFT_PHOTO_BUCKET = "gift-photos";

export interface StoredPhotoEntry {
  slotIndex: number;
  title: string;
  date: string;
  note: string;
  imageUrl?: string | null;
}

export interface StoredCenterpiece {
  question?: string;
  promptLabel?: string;
  yesHeading?: string;
  yesSubtext?: string;
  noMessages?: string[];
  eyebrow?: string;
  yesLabel?: string;
  replayLabel?: string;
}

export interface GiftRecordRow {
  id?: string;
  slug: string;
  theme_id: string;
  museum_title: string;
  recipient_name: string;
  sender_name: string;
  centerpiece: StoredCenterpiece | null;
  photos: StoredPhotoEntry[] | null;
  created_at?: string;
}

const SLOT_LAYOUT: Array<{
  wall: WallSide;
  position: [number, number, number];
  accentGradient: [string, string];
  defaultTitle: string;
  defaultDate: string;
  defaultNote: string;
}> = valentineDemoGift.memories.map((mem) => ({
  wall: mem.wall,
  position: mem.position,
  accentGradient: mem.accentGradient,
  defaultTitle: mem.title,
  defaultDate: mem.date,
  defaultNote: mem.note,
}));

function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  if (!rawUrl) return "";
  return rawUrl
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  return Boolean(url && key);
}

export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
    );
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}

export function getSupabaseClientOrNull(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  return getSupabaseClient();
}

export function giftRowToGiftData(row: GiftRecordRow): GiftData {
  const defaultCenterpiece = valentineDemoGift.centerpiece;
  const rawCenterpiece = row.centerpiece ?? {};
  const rawPhotos = Array.isArray(row.photos) ? row.photos : [];

  const centerpiece: CenterpieceContent = {
    eyebrow: rawCenterpiece.eyebrow?.trim() || defaultCenterpiece.eyebrow,
    question: rawCenterpiece.question?.trim() || defaultCenterpiece.question,
    promptLabel:
      rawCenterpiece.promptLabel?.trim() || defaultCenterpiece.promptLabel,
    yesLabel: rawCenterpiece.yesLabel?.trim() || defaultCenterpiece.yesLabel,
    noMessages:
      Array.isArray(rawCenterpiece.noMessages) &&
      rawCenterpiece.noMessages.length > 0
        ? rawCenterpiece.noMessages
        : defaultCenterpiece.noMessages,
    yesHeading:
      rawCenterpiece.yesHeading?.trim() || defaultCenterpiece.yesHeading,
    yesSubtext:
      rawCenterpiece.yesSubtext?.trim() || defaultCenterpiece.yesSubtext,
    replayLabel:
      rawCenterpiece.replayLabel?.trim() || defaultCenterpiece.replayLabel,
  };

  const memories: MemoryPhoto[] = SLOT_LAYOUT.map((slot, index) => {
    const stored =
      rawPhotos.find((entry) => entry.slotIndex === index) ?? rawPhotos[index];

    const title = stored?.title?.trim() || `Memory ${index + 1}`;
    const date = stored?.date?.trim() || "Timeless Moment";
    const note =
      stored?.note?.trim() ||
      "A cherished moment preserved inside this private gallery.";
    const imageUrl = stored?.imageUrl?.trim() || undefined;

    return {
      id: `${row.slug}-memory-${index + 1}`,
      title,
      date,
      note,
      imageUrl,
      accentGradient: slot.accentGradient,
      wall: slot.wall,
      position: slot.position,
    };
  });

  const recipientName = row.recipient_name?.trim() || "Someone Special";
  const senderName = row.sender_name?.trim() || "Yours Always";
  const museumTitle = row.museum_title?.trim() || "The Museum of Us";

  return {
    id: row.id ?? row.slug,
    recipientName,
    senderName,
    museumTitle,
    subtitle: `Curated for ${recipientName} by ${senderName}.`,
    theme: valentineTheme,
    memories,
    centerpiece,
  };
}
