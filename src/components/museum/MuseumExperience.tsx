"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Heart, Sparkles, X } from "lucide-react";
import type { GiftData, MemoryPhoto } from "@/types/museum";
import type { JoystickVector } from "@/components/museum/PlayerControls";
import MobileJoystick from "@/components/ui/MobileJoystick";
import PhotoLightbox from "@/components/ui/PhotoLightbox";
import LoveModal from "@/components/ui/LoveModal";
import JoinOverlay from "@/components/ui/JoinOverlay";
import type { JoinSelection } from "@/components/ui/JoinOverlay";
import MultiplayerHud from "@/components/ui/MultiplayerHud";
import { useMuseumMultiplayer } from "@/hooks/useMuseumMultiplayer";
import type {
  LocalPlayerProfile,
  PlayerPose,
} from "@/hooks/useMuseumMultiplayer";
import { playRomanticChime } from "@/lib/romanticChime";

const MuseumCanvas = dynamic(
  () => import("@/components/museum/MuseumCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#160d12] text-sm uppercase tracking-[0.24em] text-[#e8cf86]/80">
        Preparing Gallery…
      </div>
    ),
  }
);

interface SelectedMemory {
  photo: MemoryPhoto;
  hasLoadedImage: boolean;
}

interface MuseumExperienceProps {
  giftData: GiftData;
  roomId: string;
}

function createVisitorId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function MuseumExperience({
  giftData,
  roomId,
}: MuseumExperienceProps) {
  const joystickRef = useRef<JoystickVector>({ x: 0, y: 0 });
  const localPoseRef = useRef<PlayerPose>({
    x: giftData.theme.spawnPosition[0],
    z: giftData.theme.spawnPosition[2],
    yaw: 0,
    isMoving: false,
    isSitting: false,
  });

  const [profile, setProfile] = useState<LocalPlayerProfile | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<SelectedMemory | null>(
    null
  );
  const [isLoveModalOpen, setIsLoveModalOpen] = useState(false);
  const [hasAnsweredYes, setHasAnsweredYes] = useState(false);
  const [burstId, setBurstId] = useState(0);
  const [showCelebrationBanner, setShowCelebrationBanner] = useState(false);
  const [celebrationByName, setCelebrationByName] = useState<string | null>(
    null
  );
  const [isNearBench, setIsNearBench] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [isChatFocused, setIsChatFocused] = useState(false);

  const handleRemoteCelebrate = useCallback((byName: string) => {
    playRomanticChime();
    setIsLoveModalOpen(false);
    setHasAnsweredYes(true);
    setBurstId((prev) => prev + 1);
    setCelebrationByName(byName);
    setShowCelebrationBanner(true);
  }, []);

  const {
    remoteVisitors,
    remotePosesRef,
    isConnected,
    sendChat,
    broadcastCelebrate,
  } = useMuseumMultiplayer({
    roomId,
    profile,
    localPoseRef,
    onRemoteCelebrate: handleRemoteCelebrate,
  });

  const handleJoin = useCallback((selection: JoinSelection) => {
    setProfile({
      id: createVisitorId(),
      name: selection.name,
      color: selection.color,
    });
  }, []);

  const handleSelectPhoto = useCallback(
    (photo: MemoryPhoto, hasLoadedImage: boolean) => {
      setSelectedMemory({ photo, hasLoadedImage });
    },
    []
  );

  const handleCloseLightbox = useCallback(() => {
    setSelectedMemory(null);
  }, []);

  const handleCenterpieceInteract = useCallback(() => {
    if (!hasAnsweredYes) {
      setIsLoveModalOpen(true);
    } else {
      playRomanticChime();
      setBurstId((prev) => prev + 1);
      setCelebrationByName(null);
      setShowCelebrationBanner(true);
      broadcastCelebrate();
    }
  }, [hasAnsweredYes, broadcastCelebrate]);

  const handleAcceptLove = useCallback(() => {
    setIsLoveModalOpen(false);
    setHasAnsweredYes(true);
    setBurstId((prev) => prev + 1);
    setCelebrationByName(null);
    setShowCelebrationBanner(true);
    broadcastCelebrate();
  }, [broadcastCelebrate]);

  const handleCloseLoveModal = useCallback(() => {
    setIsLoveModalOpen(false);
  }, []);

  const handleReplayHearts = useCallback(() => {
    playRomanticChime();
    setBurstId((prev) => prev + 1);
    broadcastCelebrate();
  }, [broadcastCelebrate]);

  const handleToggleSit = useCallback(() => {
    setIsSitting((prev) => !prev);
  }, []);

  const handleStandUp = useCallback(() => {
    setIsSitting(false);
  }, []);

  const isModalOpen =
    profile === null || selectedMemory !== null || isLoveModalOpen;
  const { centerpiece } = giftData;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#160d12]">
      <MuseumCanvas
        giftData={giftData}
        joystickRef={joystickRef}
        localPoseRef={localPoseRef}
        remoteVisitors={remoteVisitors}
        remotePosesRef={remotePosesRef}
        isModalOpen={isModalOpen}
        pauseKeyboard={isChatFocused}
        isSitting={isSitting}
        hasAnsweredYes={hasAnsweredYes}
        burstId={burstId}
        onSelectPhoto={handleSelectPhoto}
        onCenterpieceInteract={handleCenterpieceInteract}
        onStandUp={handleStandUp}
        onNearBenchChange={setIsNearBench}
      />

      {/* Entry Name Picker before walking around */}
      {profile === null && (
        <JoinOverlay giftData={giftData} onJoin={handleJoin} />
      )}

      {/* Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-4 sm:p-6">
        <Link
          href="/"
          className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#160d12]/70 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#f6ece4] backdrop-blur-md transition-colors hover:border-[#d4af37]/70 hover:bg-[#4a0e1f]/70"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#d4af37]" />
          <span>Back</span>
        </Link>

        <div className="flex min-w-0 items-center gap-2">
          {hasAnsweredYes && !showCelebrationBanner && (
            <button
              type="button"
              onClick={handleReplayHearts}
              className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#e8cf86]/50 bg-[#5c142c]/80 px-3.5 py-2 text-xs font-medium tracking-wide text-[#fff4e6] backdrop-blur-md transition-colors hover:border-[#f3da95] hover:bg-[#731a38]"
            >
              <Heart className="h-3.5 w-3.5 fill-[#e85d75] text-[#f4b3be]" />
              <span className="hidden sm:inline">Replay Hearts</span>
            </button>
          )}
          <div className="truncate rounded-full border border-[#d4af37]/20 bg-[#160d12]/65 px-4 py-2 text-xs uppercase tracking-[0.2em] text-[#e8cf86]/90 backdrop-blur-md">
            {giftData.museumTitle}
          </div>
        </div>
      </div>

      {/* Live Presence, Sit-on-Bench & Compact Floating Chat HUD */}
      {profile !== null && (
        <MultiplayerHud
          profile={profile}
          remoteVisitors={remoteVisitors}
          isConnected={isConnected}
          isNearBench={isNearBench}
          isSitting={isSitting}
          isModalOpen={isModalOpen}
          showCelebrationBanner={hasAnsweredYes && showCelebrationBanner}
          onToggleSit={handleToggleSit}
          onSendChat={sendChat}
          onChatFocusChange={setIsChatFocused}
        />
      )}

      {/* Dismissible Romantic Celebration Banner (top-center HUD) */}
      {hasAnsweredYes && showCelebrationBanner && (
        <div className="pointer-events-none fixed inset-x-4 top-28 z-20 flex justify-center md:top-5">
          <div className="pointer-events-auto relative flex w-full max-w-md flex-col items-center rounded-2xl border border-[#e8cf86]/45 bg-[#220e18]/88 px-5 py-3.5 text-center shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => setShowCelebrationBanner(false)}
              aria-label="Dismiss celebration banner"
              className="absolute right-3 top-3 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#d4af37]/25 bg-[#160d12]/70 text-[#e8d9cf] transition-colors hover:border-[#e8cf86] hover:bg-[#4a0e1f]"
            >
              <X className="h-3.5 w-3.5 text-[#e8cf86]" />
            </button>

            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-[#ebd38f]">
              <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>{centerpiece.yesHeading}</span>
              <Heart className="h-3.5 w-3.5 fill-[#e85d75] text-[#f4b3be]" />
            </div>

            {celebrationByName && (
              <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-[#f4b3be]">
                {celebrationByName} celebrated!
              </p>
            )}

            <p className="mt-1.5 pr-4 text-xs leading-relaxed text-[#f2e5dc]/90 sm:text-sm">
              {centerpiece.yesSubtext}
            </p>

            <button
              type="button"
              onClick={handleReplayHearts}
              className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e8cf86]/50 bg-gradient-to-r from-[#9e264a] to-[#6b1530] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#fff6eb] transition-all hover:border-[#f5de9a] hover:brightness-110"
            >
              <Heart className="h-3 w-3 fill-[#f4b3be] text-[#f4b3be]" />
              <span>Replay Hearts</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom-left virtual joystick (works with both touch and mouse) */}
      <div className="pointer-events-none fixed bottom-6 left-5 z-10 sm:left-6">
        <MobileJoystick joystickRef={joystickRef} disabled={isModalOpen} />
      </div>

      {/* Bottom-center subtle controls hint (hidden on narrow mobile to keep joystick & chat clear) */}
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-10 hidden -translate-x-1/2 md:flex">
        <div className="rounded-full border border-[#d4af37]/20 bg-[#160d12]/65 px-4 py-2 text-center text-xs tracking-wide text-[#e8dbd2]/85 backdrop-blur-md">
          WASD / Joystick to walk &bull; Drag to look &bull; Tap any frame
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      <PhotoLightbox
        photo={selectedMemory?.photo ?? null}
        hasLoadedImage={selectedMemory?.hasLoadedImage ?? false}
        onClose={handleCloseLightbox}
      />

      {/* Interactive "Do you love me?" Modal */}
      {isLoveModalOpen && (
        <LoveModal
          content={centerpiece}
          onAccept={handleAcceptLove}
          onClose={handleCloseLoveModal}
        />
      )}
    </main>
  );
}
