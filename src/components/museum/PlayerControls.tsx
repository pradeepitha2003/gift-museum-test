"use client";

import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { PlayerPose } from "@/hooks/useMuseumMultiplayer";

export interface JoystickVector {
  x: number; // -1 (left) to +1 (right)
  y: number; // -1 (backward) to +1 (forward)
}

interface PlayerControlsProps {
  spawnPosition: [number, number, number];
  joystickRef: MutableRefObject<JoystickVector>;
  wasDraggingRef: MutableRefObject<boolean>;
  localPoseRef: MutableRefObject<PlayerPose>;
  disabled: boolean;
  pauseKeyboard: boolean;
  isSitting: boolean;
  onStandUp: () => void;
  onNearBenchChange: (isNear: boolean) => void;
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
const BENCH_INTERACT_RADIUS = 2.4;
const SEATED_EYE_Y = 1.24;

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
  localPoseRef,
  disabled,
  pauseKeyboard,
  isSitting,
  onStandUp,
  onNearBenchChange,
}: PlayerControlsProps) {
  const gl = useThree((state) => state.gl);

  const keysRef = useRef<Set<string>>(new Set());
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const initializedRef = useRef(false);
  const wasSittingRef = useRef(false);
  const seatPosRef = useRef<{ x: number; z: number; standZ: number }>({
    x: -0.45,
    z: 0.02,
    standZ: 1.12,
  });
  const wasNearBenchRef = useRef(false);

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

  // Clear active movement/drag state when a modal opens or chat input focuses
  useEffect(() => {
    if (disabled) {
      keysRef.current.clear();
      dragStateRef.current.pointerId = null;
    }
  }, [disabled]);

  useEffect(() => {
    if (pauseKeyboard) {
      keysRef.current.clear();
    }
  }, [pauseKeyboard]);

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
      if (disabled || pauseKeyboard) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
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
  }, [disabled, pauseKeyboard]);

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

    // Handle transition into or out of sitting on the center bench
    if (isSitting && !wasSittingRef.current) {
      wasSittingRef.current = true;
      const seatX = cam.position.x < 0 ? -0.45 : 0.45;
      const standZ = cam.position.z < 0 ? -1.12 : 1.12;
      seatPosRef.current = { x: seatX, z: 0.02, standZ };
    } else if (!isSitting && wasSittingRef.current) {
      wasSittingRef.current = false;
      // Step cleanly outside the bench collision zone
      const [safeX, safeZ] = clampWithCollisions(
        seatPosRef.current.x,
        seatPosRef.current.standZ,
        seatPosRef.current.x,
        seatPosRef.current.standZ
      );
      cam.position.set(safeX, spawnPosition[1], safeZ);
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

    let isMovingNow = false;

    if (!disabled) {
      const keys = keysRef.current;
      let forwardInput = 0;
      let strafeInput = 0;

      if (!pauseKeyboard) {
        if (keys.has("KeyW") || keys.has("ArrowUp")) forwardInput += 1;
        if (keys.has("KeyS") || keys.has("ArrowDown")) forwardInput -= 1;
        if (keys.has("KeyD") || keys.has("ArrowRight")) strafeInput += 1;
        if (keys.has("KeyA") || keys.has("ArrowLeft")) strafeInput -= 1;
      }

      // Combine with virtual joystick vector
      const joy = joystickRef.current;
      forwardInput += joy.y;
      strafeInput += joy.x;

      const inputLength = Math.hypot(forwardInput, strafeInput);

      if (isSitting) {
        if (inputLength > 0.18) {
          // Moving the joystick or pressing WASD releases sitting cleanly
          onStandUp();
        } else {
          // Smoothly glide camera to seated eye-level on the velvet bench
          const sitLerp = 1 - Math.exp(-7 * delta);
          const nextX = THREE.MathUtils.lerp(
            cam.position.x,
            seatPosRef.current.x,
            sitLerp
          );
          const nextY = THREE.MathUtils.lerp(
            cam.position.y,
            SEATED_EYE_Y,
            sitLerp
          );
          const nextZ = THREE.MathUtils.lerp(
            cam.position.z,
            seatPosRef.current.z,
            sitLerp
          );
          cam.position.set(nextX, nextY, nextZ);
        }
      } else if (inputLength >= 0.01) {
        isMovingNow = true;
        if (inputLength > 1) {
          forwardInput /= inputLength;
          strafeInput /= inputLength;
        }

        const sinYaw = Math.sin(yawRef.current);
        const cosYaw = Math.cos(yawRef.current);

        // Camera forward = (-sinYaw, 0, -cosYaw), right = (cosYaw, 0, -sinYaw)
        const moveX =
          (-sinYaw * forwardInput + cosYaw * strafeInput) * MOVE_SPEED * delta;
        const moveZ =
          (-cosYaw * forwardInput - sinYaw * strafeInput) * MOVE_SPEED * delta;

        const prevX = cam.position.x;
        const prevZ = cam.position.z;
        const [nextX, nextZ] = clampWithCollisions(
          prevX + moveX,
          prevZ + moveZ,
          prevX,
          prevZ
        );

        const nextY = THREE.MathUtils.lerp(
          cam.position.y,
          spawnPosition[1],
          1 - Math.exp(-10 * delta)
        );
        cam.position.set(nextX, nextY, nextZ);
      } else if (Math.abs(cam.position.y - spawnPosition[1]) > 0.002) {
        const nextY = THREE.MathUtils.lerp(
          cam.position.y,
          spawnPosition[1],
          1 - Math.exp(-10 * delta)
        );
        cam.position.set(cam.position.x, nextY, cam.position.z);
      }
    }

    // Check proximity to center velvet bench (0, 0, 0) within 2.4m
    const distToBench = Math.hypot(cam.position.x, cam.position.z);
    const isNearBench = distToBench <= BENCH_INTERACT_RADIUS;
    if (isNearBench !== wasNearBenchRef.current) {
      wasNearBenchRef.current = isNearBench;
      onNearBenchChange(isNearBench);
    }

    // Emit live local pose into ref (zero React re-renders!)
    localPoseRef.current.x = cam.position.x;
    localPoseRef.current.z = cam.position.z;
    localPoseRef.current.yaw = yawRef.current;
    localPoseRef.current.isMoving = isMovingNow;
    localPoseRef.current.isSitting = isSitting;
  });

  return null;
}
