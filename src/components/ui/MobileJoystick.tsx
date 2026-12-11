"use client";

import { useEffect, useRef, useState } from "react";
import type { MutableRefObject, PointerEvent as ReactPointerEvent } from "react";
import type { JoystickVector } from "@/components/museum/PlayerControls";

interface MobileJoystickProps {
  joystickRef: MutableRefObject<JoystickVector>;
  disabled?: boolean;
}

const MAX_RADIUS = 34;

export default function MobileJoystick({
  joystickRef,
  disabled = false,
}: MobileJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isActive, setIsActive] = useState(false);

  const resetStick = () => {
    activePointerIdRef.current = null;
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
    setKnobOffset({ x: 0, y: 0 });
    setIsActive(false);
  };

  useEffect(() => {
    if (disabled) {
      activePointerIdRef.current = null;
      joystickRef.current.x = 0;
      joystickRef.current.y = 0;
    }
  }, [disabled, joystickRef]);

  const updateFromClientPos = (clientX: number, clientY: number) => {
    const baseEl = baseRef.current;
    if (!baseEl) return;

    const rect = baseEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const distance = Math.hypot(dx, dy);

    if (distance > MAX_RADIUS) {
      const scale = MAX_RADIUS / distance;
      dx *= scale;
      dy *= scale;
    }

    setKnobOffset({ x: dx, y: dy });
    // Screen Y grows downward; invert so pushing up = positive forward (+y)
    joystickRef.current.x = dx / MAX_RADIUS;
    joystickRef.current.y = -dy / MAX_RADIUS;
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    activePointerIdRef.current = event.pointerId;
    setIsActive(true);
    updateFromClientPos(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (activePointerIdRef.current !== event.pointerId) return;

    event.stopPropagation();
    updateFromClientPos(event.clientX, event.clientY);
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;

    event.stopPropagation();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    resetStick();
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Virtual movement joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={`pointer-events-auto relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border transition-opacity duration-200 backdrop-blur-md ${
        disabled
          ? "pointer-events-none opacity-30"
          : isActive
            ? "border-[#e8cf86]/70 bg-[#4a0e1f]/55 opacity-95"
            : "border-[#d4af37]/35 bg-[#160d12]/55 opacity-80 hover:opacity-95"
      }`}
    >
      {/* Subtle concentric guide ring */}
      <div className="pointer-events-none h-16 w-16 rounded-full border border-[#d4af37]/15" />

      {/* Cardinal dot hints */}
      <span className="pointer-events-none absolute top-2.5 h-1 w-1 rounded-full bg-[#d4af37]/50" />
      <span className="pointer-events-none absolute bottom-2.5 h-1 w-1 rounded-full bg-[#d4af37]/50" />
      <span className="pointer-events-none absolute left-2.5 h-1 w-1 rounded-full bg-[#d4af37]/50" />
      <span className="pointer-events-none absolute right-2.5 h-1 w-1 rounded-full bg-[#d4af37]/50" />

      {/* Movable velvet & gold thumbstick */}
      <div
        style={{
          transform: `translate3d(${disabled ? 0 : knobOffset.x}px, ${disabled ? 0 : knobOffset.y}px, 0)`,
        }}
        className="pointer-events-none absolute flex h-11 w-11 items-center justify-center rounded-full border border-[#e8cf86]/75 bg-gradient-to-b from-[#6b1630] to-[#3f0b1a] shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
      >
        <div className="h-3.5 w-3.5 rounded-full bg-[#d4af37]/80" />
      </div>
    </div>
  );
}
