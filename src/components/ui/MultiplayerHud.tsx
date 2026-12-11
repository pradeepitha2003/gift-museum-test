"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Armchair, MessageCircle, Send, X } from "lucide-react";
import type {
  LocalPlayerProfile,
  RemoteVisitor,
} from "@/hooks/useMuseumMultiplayer";

interface MultiplayerHudProps {
  profile: LocalPlayerProfile;
  remoteVisitors: RemoteVisitor[];
  isConnected: boolean;
  isNearBench: boolean;
  isSitting: boolean;
  isModalOpen: boolean;
  showCelebrationBanner: boolean;
  onToggleSit: () => void;
  onSendChat: (text: string) => void;
  onChatFocusChange: (focused: boolean) => void;
}

const QUICK_REACTIONS = ["❤️", "🥰", "✨"];

export default function MultiplayerHud({
  profile,
  remoteVisitors,
  isConnected,
  isNearBench,
  isSitting,
  isModalOpen,
  showCelebrationBanner,
  onToggleSit,
  onSendChat,
  onChatFocusChange,
}: MultiplayerHudProps) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [localToast, setLocalToast] = useState<{
    text: string;
    id: number;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isModalOpen) {
      onChatFocusChange(false);
    }
  }, [isModalOpen, onChatFocusChange]);

  const showToast = (text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setLocalToast({ text, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setLocalToast(null);
      toastTimerRef.current = null;
    }, 4000);
  };

  const triggerSend = (rawText: string) => {
    const clean = rawText.trim().slice(0, 80);
    if (!clean) return;
    onSendChat(clean);
    showToast(clean);
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.trim()) return;
    triggerSend(draft);
    setDraft("");
    inputRef.current?.blur();
    setIsChatOpen(false);
    onChatFocusChange(false);
  };

  const handleToggleChat = () => {
    setIsChatOpen((prev) => {
      const next = !prev;
      if (!next) {
        onChatFocusChange(false);
      } else {
        window.setTimeout(() => inputRef.current?.focus(), 40);
      }
      return next;
    });
  };

  // Presence label
  const totalCount = 1 + remoteVisitors.length;
  const allNames = [profile.name, ...remoteVisitors.map((v) => v.name)];
  let presenceLabel = "Just you here";
  if (totalCount === 2) {
    presenceLabel = `2 here • ${allNames[0]} & ${allNames[1]}`;
  } else if (totalCount > 2) {
    presenceLabel = `${totalCount} here • ${allNames[0]}, ${allNames[1]} +${totalCount - 2}`;
  }

  return (
    <>
      {/* Live Presence Pill (top-center, shifts cleanly if celebration banner is open) */}
      <div
        className={`pointer-events-none fixed z-10 flex justify-center transition-all duration-300 ${
          showCelebrationBanner
            ? "left-4 top-16 sm:left-6 sm:top-20"
            : "inset-x-4 top-16 md:left-1/2 md:right-auto md:top-6 md:-translate-x-1/2"
        }`}
      >
        <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#d4af37]/25 bg-[#160d12]/72 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#f2e6dc] shadow-[0_6px_22px_rgba(0,0,0,0.45)] backdrop-blur-md">
          <span className="relative flex h-2 w-2 shrink-0">
            {isConnected && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isConnected ? "bg-emerald-400" : "bg-[#d4af37]/75"
              }`}
            />
          </span>
          <span className="truncate">{presenceLabel}</span>
        </div>
      </div>

      {/* Sit on Bench / Stand Up Button (appears within 2.4m of center bench or while seated) */}
      {(isNearBench || isSitting) && !isModalOpen && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={onToggleSit}
            className="pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#f2d68d]/65 bg-gradient-to-r from-[#65162d]/92 to-[#4a0e1f]/92 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#fff6eb] shadow-[0_10px_28px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all hover:border-[#fff0c2] hover:brightness-110"
          >
            <Armchair className="h-3.5 w-3.5 text-[#f2d68d]" />
            <span>{isSitting ? "Stand Up" : "Sit on Bench"}</span>
          </button>
        </div>
      )}

      {/* Compact Floating Chat Bar (bottom-right) */}
      {!isModalOpen && (
        <div className="pointer-events-none fixed bottom-6 right-4 z-20 flex flex-col items-end gap-2 sm:right-6">
          {/* Brief local toast bubble */}
          {localToast && (
            <div
              key={localToast.id}
              className="max-w-[220px] rounded-2xl border border-[#f2d68d]/50 bg-[#2a101d]/92 px-3.5 py-1.5 text-xs text-[#fff6eb] shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md"
            >
              <span className="mr-1.5 text-[#e8cf86]">You:</span>
              <span className="break-words">{localToast.text}</span>
            </div>
          )}

          {/* Expandable text input */}
          {isChatOpen && (
            <form
              onSubmit={handleFormSubmit}
              className="pointer-events-auto flex w-64 items-center gap-1.5 rounded-full border border-[#d4af37]/45 bg-[#180c13]/92 p-1.5 pl-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.7)] backdrop-blur-md sm:w-72"
            >
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onFocus={() => onChatFocusChange(true)}
                onBlur={() => onChatFocusChange(false)}
                placeholder="Say something…"
                maxLength={80}
                aria-label="Send floating chat message"
                className="w-full bg-transparent text-xs text-[#fff5eb] placeholder:text-[#c7b3a8]/55 focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!draft.trim()}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#b83256] to-[#7a1836] text-[#fff6eb] transition-opacity hover:brightness-110 disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {/* Quick-tap reactions + chat toggle button */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#160d12]/75 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-md">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => triggerSend(emoji)}
                aria-label={`Send ${emoji} reaction`}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#24111b]/80 text-base transition-transform hover:scale-110 hover:bg-[#4a0e1f]/80 active:scale-95"
              >
                {emoji}
              </button>
            ))}

            <button
              type="button"
              onClick={handleToggleChat}
              aria-label={isChatOpen ? "Close chat input" : "Open chat input"}
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                isChatOpen
                  ? "border-[#f2d68d]/70 bg-[#65162d] text-[#fff6eb]"
                  : "border-[#d4af37]/40 bg-[#4a0e1f]/75 text-[#e8cf86] hover:border-[#f2d68d] hover:bg-[#65162d]"
              }`}
            >
              {isChatOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <MessageCircle className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
