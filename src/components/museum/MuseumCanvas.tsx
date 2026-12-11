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

interface MuseumCanvasProps {
  giftData: GiftData;
  joystickRef: MutableRefObject<JoystickVector>;
  isModalOpen: boolean;
  hasAnsweredYes: boolean;
  burstId: number;
  onSelectPhoto: (photo: MemoryPhoto, hasLoadedImage: boolean) => void;
  onCenterpieceInteract: () => void;
}

export default function MuseumCanvas({
  giftData,
  joystickRef,
  isModalOpen,
  hasAnsweredYes,
  burstId,
  onSelectPhoto,
  onCenterpieceInteract,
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

        <HeartBurst burstId={burstId} />

        <PlayerControls
          spawnPosition={spawnPosition}
          joystickRef={joystickRef}
          wasDraggingRef={wasDraggingRef}
          disabled={isModalOpen}
        />
      </Canvas>
    </div>
  );
}
