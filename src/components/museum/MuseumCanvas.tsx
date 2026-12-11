"use client";

import { useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas } from "@react-three/fiber";
import type { GiftData, MemoryPhoto } from "@/types/museum";
import MuseumRoom from "@/components/museum/MuseumRoom";
import PhotoFrame from "@/components/museum/PhotoFrame";
import CenterpieceScreen from "@/components/museum/CenterpieceScreen";
import HeartBurst from "@/components/museum/HeartBurst";
import PlayerControls from "@/components/museum/PlayerControls";
import type { JoystickVector } from "@/components/museum/PlayerControls";
import VisitorAvatar from "@/components/museum/VisitorAvatar";
import type {
  PlayerPose,
  PoseBroadcastPayload,
  RemoteVisitor,
} from "@/hooks/useMuseumMultiplayer";

interface MuseumCanvasProps {
  giftData: GiftData;
  joystickRef: MutableRefObject<JoystickVector>;
  localPoseRef: MutableRefObject<PlayerPose>;
  remoteVisitors: RemoteVisitor[];
  remotePosesRef: MutableRefObject<Record<string, PoseBroadcastPayload>>;
  isModalOpen: boolean;
  pauseKeyboard: boolean;
  isSitting: boolean;
  hasAnsweredYes: boolean;
  burstId: number;
  onSelectPhoto: (photo: MemoryPhoto, hasLoadedImage: boolean) => void;
  onCenterpieceInteract: () => void;
  onStandUp: () => void;
  onNearBenchChange: (isNear: boolean) => void;
}

export default function MuseumCanvas({
  giftData,
  joystickRef,
  localPoseRef,
  remoteVisitors,
  remotePosesRef,
  isModalOpen,
  pauseKeyboard,
  isSitting,
  hasAnsweredYes,
  burstId,
  onSelectPhoto,
  onCenterpieceInteract,
  onStandUp,
  onNearBenchChange,
}: MuseumCanvasProps) {
  const wasDraggingRef = useRef(false);
  const { theme, memories, centerpiece } = giftData;
  const { palette, spawnPosition } = theme;

  return (
    <div className="h-full w-full touch-none select-none">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: spawnPosition, fov: 58, near: 0.1, far: 40 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        className="h-full w-full"
      >
        <color attach="background" args={[palette.background]} />
        <fog attach="fog" args={[palette.background, 10.5, 23]} />

        <MuseumRoom theme={theme} />

        {memories.map((photo) => (
          <PhotoFrame
            key={photo.id}
            photo={photo}
            trimColor={palette.trimColor}
            isModalOpen={isModalOpen}
            wasDraggingRef={wasDraggingRef}
            onSelect={onSelectPhoto}
          />
        ))}

        <CenterpieceScreen
          content={centerpiece}
          trimColor={palette.trimColor}
          hasAnsweredYes={hasAnsweredYes}
          isModalOpen={isModalOpen}
          wasDraggingRef={wasDraggingRef}
          onInteract={onCenterpieceInteract}
        />

        {remoteVisitors.map((visitor) => (
          <VisitorAvatar
            key={visitor.id}
            visitor={visitor}
            remotePosesRef={remotePosesRef}
          />
        ))}

        <HeartBurst burstId={burstId} />

        <PlayerControls
          spawnPosition={spawnPosition}
          joystickRef={joystickRef}
          wasDraggingRef={wasDraggingRef}
          localPoseRef={localPoseRef}
          disabled={isModalOpen}
          pauseKeyboard={pauseKeyboard}
          isSitting={isSitting}
          onStandUp={onStandUp}
          onNearBenchChange={onNearBenchChange}
        />
      </Canvas>
    </div>
  );
}
