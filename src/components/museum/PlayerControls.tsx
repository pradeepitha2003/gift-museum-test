"use client";

import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export interface JoystickVector {
  x: number; // -1 (left) to +1 (right)
  y: number; // -1 (backward) to +1 (forward)
}

interface PlayerControlsProps {
  spawnPosition: [number, number, number];
  joystickRef: MutableRefObject<JoystickVector>;
  wasDraggingRef: MutableRefObject<boolean>;
  disabled: boolean;
}

const MOVE_SPEED = 3.1; // meters per second
const LOOK_SENSITIVITY = 0.0032; // radians per pixel
const MAX_PITCH = Math.PI / 3; // +/- 60 degrees
const DRAG_THRESHOLD_PX = 6;

const MIN_X = -4.1;
const MAX_X = 4.1;
const MIN_Z = -6.9;
const MAX_Z = 7.1;

const BENCH_HALF_X = 1.35;
const BENCH_HALF_Z = 0.85;

function clampWithCollisions(
  x: number,
  z: number,
  prevX: number,
  prevZ: number
): [number, number] {
  let clampedX = THREE.MathUtils.clamp(x, MIN_X, MAX_X);
  let clampedZ = THREE.MathUtils.clamp(z, MIN_Z, MAX_Z);

  // Prevent walking through the center velvet bench (|x| < 1.35 and |z| < 0.85)
  if (Math.abs(clampedX) < BENCH_HALF_X && Math.abs(clampedZ) < BENCH_HALF_Z) {
    const overlapX = BENCH_HALF_X - Math.abs(clampedX);
    const overlapZ = BENCH_HALF_Z - Math.abs(clampedZ);

    if (overlapX < overlapZ) {
      const signX = clampedX === 0 ? (prevX >= 0 ? 1 : -1) : Math.sign(clampedX);
      clampedX = signX * BENCH_HALF_X;
    } else {
      const signZ = clampedZ === 0 ? (prevZ >= 0 ? 1 : -1) : Math.sign(clampedZ);
      clampedZ = signZ * BENCH_HALF_Z;
    }
  }

  return [clampedX, clampedZ];
}

export default function PlayerControls({
  spawnPosition,
  joystickRef,
  wasDraggingRef,
  disabled,
}: PlayerControlsProps) {
  const gl = useThree((state) => state.gl);

  const keysRef = useRef<Set<string>>(new Set());
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const initializedRef = useRef(false);

  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  // Clear active movement/drag state when a modal opens
  useEffect(() => {
    if (disabled) {
      keysRef.current.clear();
      dragStateRef.current.pointerId = null;
    }
  }, [disabled]);

  // Keyboard listeners (WASD + Arrow keys)
  useEffect(() => {
    const isMovementKey = (code: string) =>
      code === "KeyW" ||
      code === "KeyA" ||
      code === "KeyS" ||
      code === "KeyD" ||
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (disabled) return;
      if (isMovementKey(event.code)) {
        event.preventDefault();
        keysRef.current.add(event.code);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.code);
    };

    const handleBlur = () => {
      keysRef.current.clear();
      dragStateRef.current.pointerId = null;
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [disabled]);

  // Drag-to-look listeners on the WebGL canvas (no PointerLock)
  useEffect(() => {
    const domElement = gl.domElement;

    const handlePointerDown = (event: PointerEvent) => {
      if (disabled) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (dragStateRef.current.pointerId !== null) return;

      wasDraggingRef.current = false;
      dragStateRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
      };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (disabled) return;
      const state = dragStateRef.current;
      if (state.pointerId !== event.pointerId) return;

      const totalDist = Math.hypot(
        event.clientX - state.startX,
        event.clientY - state.startY
      );
      if (totalDist > DRAG_THRESHOLD_PX) {
        wasDraggingRef.current = true;
      }

      const dx = event.clientX - state.lastX;
      const dy = event.clientY - state.lastY;
      state.lastX = event.clientX;
      state.lastY = event.clientY;

      targetYawRef.current += dx * LOOK_SENSITIVITY;
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * LOOK_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH
      );
    };

    const handlePointerUpOrCancel = (event: PointerEvent) => {
      const state = dragStateRef.current;
      if (state.pointerId !== event.pointerId) return;
      state.pointerId = null;

      // Reset drag flag after click event finishes propagating
      if (wasDraggingRef.current) {
        requestAnimationFrame(() => {
          wasDraggingRef.current = false;
        });
      }
    };

    domElement.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUpOrCancel);
    window.addEventListener("pointercancel", handlePointerUpOrCancel);

    return () => {
      domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUpOrCancel);
      window.removeEventListener("pointercancel", handlePointerUpOrCancel);
    };
  }, [gl, disabled, wasDraggingRef]);

  useFrame((state, rawDelta) => {
    const cam = state.camera;
    const delta = Math.min(rawDelta, 0.05);

    if (!initializedRef.current) {
      initializedRef.current = true;
      cam.position.set(spawnPosition[0], spawnPosition[1], spawnPosition[2]);
      cam.rotation.set(0, 0, 0, "YXZ");
    }

    // Smooth camera orientation damping
    const lookLerp = 1 - Math.exp(-16 * delta);
    yawRef.current = THREE.MathUtils.lerp(
      yawRef.current,
      targetYawRef.current,
      lookLerp
    );
    pitchRef.current = THREE.MathUtils.lerp(
      pitchRef.current,
      targetPitchRef.current,
      lookLerp
    );

    cam.rotation.set(pitchRef.current, yawRef.current, 0, "YXZ");

    if (disabled) return;

    const keys = keysRef.current;
    let forwardInput = 0;
    let strafeInput = 0;

    if (keys.has("KeyW") || keys.has("ArrowUp")) forwardInput += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) forwardInput -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) strafeInput += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) strafeInput -= 1;

    // Combine with virtual joystick vector
    const joy = joystickRef.current;
    forwardInput += joy.y;
    strafeInput += joy.x;

    const inputLength = Math.hypot(forwardInput, strafeInput);
    if (inputLength < 0.01) return;

    if (inputLength > 1) {
      forwardInput /= inputLength;
      strafeInput /= inputLength;
    }

    const sinYaw = Math.sin(yawRef.current);
    const cosYaw = Math.cos(yawRef.current);

    // Camera forward = (-sinYaw, 0, -cosYaw), right = (cosYaw, 0, -sinYaw)
    const moveX = (-sinYaw * forwardInput + cosYaw * strafeInput) * MOVE_SPEED * delta;
    const moveZ = (-cosYaw * forwardInput - sinYaw * strafeInput) * MOVE_SPEED * delta;

    const prevX = cam.position.x;
    const prevZ = cam.position.z;
    const [nextX, nextZ] = clampWithCollisions(
      prevX + moveX,
      prevZ + moveZ,
      prevX,
      prevZ
    );

    cam.position.set(nextX, spawnPosition[1], nextZ);
  });

  return null;
}
