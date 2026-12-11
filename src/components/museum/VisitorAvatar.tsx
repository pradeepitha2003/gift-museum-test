"use client";

import { useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type {
  PoseBroadcastPayload,
  RemoteVisitor,
} from "@/hooks/useMuseumMultiplayer";

interface VisitorAvatarProps {
  visitor: RemoteVisitor;
  remotePosesRef: MutableRefObject<Record<string, PoseBroadcastPayload>>;
}

export default function VisitorAvatar({
  visitor,
  remotePosesRef,
}: VisitorAvatarProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const initializedRef = useRef(false);
  const currentYawRef = useRef(0);
  const bobPhaseRef = useRef(0);
  const sitOffsetRef = useRef(0);

  useFrame((_, rawDelta) => {
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return;

    const delta = Math.min(rawDelta, 0.05);
    const target = remotePosesRef.current[visitor.id];
    const targetX = target ? target.x : 0;
    const targetZ = target ? target.z : 6.2;
    const targetYaw = target ? target.yaw : 0;
    const isMoving = target ? target.isMoving : false;
    const isSitting = target ? target.isSitting : false;

    if (!initializedRef.current) {
      initializedRef.current = true;
      root.position.set(targetX, 0, targetZ);
      root.rotation.y = targetYaw;
      currentYawRef.current = targetYaw;
      sitOffsetRef.current = isSitting ? -0.34 : 0;
      body.position.y = sitOffsetRef.current;
      return;
    }

    // Smooth exponential position interpolation
    const posLerp = 1 - Math.exp(-10 * delta);
    root.position.x = THREE.MathUtils.lerp(root.position.x, targetX, posLerp);
    root.position.z = THREE.MathUtils.lerp(root.position.z, targetZ, posLerp);

    // Shortest-angle yaw interpolation
    const angleDiff = Math.atan2(
      Math.sin(targetYaw - currentYawRef.current),
      Math.cos(targetYaw - currentYawRef.current)
    );
    const yawLerp = 1 - Math.exp(-12 * delta);
    currentYawRef.current += angleDiff * yawLerp;
    root.rotation.y = currentYawRef.current;

    // Seated height transition + subtle walking bob
    const targetSitOffset = isSitting ? -0.34 : 0;
    sitOffsetRef.current = THREE.MathUtils.lerp(
      sitOffsetRef.current,
      targetSitOffset,
      1 - Math.exp(-9 * delta)
    );

    let bobY = 0;
    if (isMoving && !isSitting) {
      bobPhaseRef.current += delta * 9.5;
      bobY = Math.abs(Math.sin(bobPhaseRef.current)) * 0.065;
    } else {
      // Gentle idle breathing sway
      bobPhaseRef.current += delta * 2.1;
      bobY = Math.sin(bobPhaseRef.current) * 0.012;
    }

    body.position.y = sitOffsetRef.current + bobY;
    // Slight relaxed forward lean while walking, upright while seated
    const targetTilt = isSitting ? -0.04 : isMoving ? 0.05 : 0;
    body.rotation.x = THREE.MathUtils.lerp(
      body.rotation.x,
      targetTilt,
      1 - Math.exp(-8 * delta)
    );
  });

  const accentColor = visitor.color || "#d4af37";

  return (
    <group ref={rootRef} position={[0, 0, 6.2]}>
      {/* Soft ground shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.28, 16]} />
        <meshBasicMaterial color="#090407" transparent opacity={0.42} />
      </mesh>

      {/* Stylized low-poly visitor figure */}
      <group ref={bodyRef}>
        {/* Subtle glowing ground halo ring in visitor's accent color */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.44, 0]}>
          <torusGeometry args={[0.21, 0.014, 8, 22]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.7}
            roughness={0.35}
          />
        </mesh>

        {/* Rounded capsule torso */}
        <mesh position={[0, 0.94, 0]}>
          <capsuleGeometry args={[0.175, 0.44, 6, 12]} />
          <meshStandardMaterial
            color="#2b1420"
            roughness={0.68}
            metalness={0.12}
          />
        </mesh>

        {/* Subtle glowing accent collar / ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 1.24, 0]}>
          <torusGeometry args={[0.15, 0.026, 8, 20]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.95}
            roughness={0.28}
            metalness={0.3}
          />
        </mesh>

        {/* Spherical head */}
        <mesh position={[0, 1.47, 0]}>
          <sphereGeometry args={[0.155, 16, 14]} />
          <meshStandardMaterial
            color="#f6e6d9"
            roughness={0.55}
            metalness={0.04}
          />
        </mesh>

        {/* Tiny glossy eyes facing forward (-Z matches camera yaw = 0) */}
        <mesh position={[-0.052, 1.49, -0.14]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#1a0d12" roughness={0.2} />
        </mesh>
        <mesh position={[0.052, 1.49, -0.14]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#1a0d12" roughness={0.2} />
        </mesh>

        {/* Subtle rosy cheeks */}
        <mesh position={[-0.088, 1.455, -0.126]}>
          <sphereGeometry args={[0.016, 6, 6]} />
          <meshStandardMaterial
            color="#e87990"
            emissive="#e85d75"
            emissiveIntensity={0.25}
            roughness={0.8}
          />
        </mesh>
        <mesh position={[0.088, 1.455, -0.126]}>
          <sphereGeometry args={[0.016, 6, 6]} />
          <meshStandardMaterial
            color="#e87990"
            emissive="#e85d75"
            emissiveIntensity={0.25}
            roughness={0.8}
          />
        </mesh>

        {/* Floating name tag + auto-fading chat bubble */}
        <Html
          position={[0, 2.02, 0]}
          center
          zIndexRange={[5, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="pointer-events-none flex flex-col items-center gap-1.5 select-none">
            {visitor.lastChat && (
              <div
                key={visitor.lastChat.timestamp}
                className="relative max-w-[200px] rounded-2xl border border-[#f2d68d]/65 bg-[#240e19]/92 px-3.5 py-1.5 text-center text-xs font-medium leading-snug text-[#fff6ec] shadow-[0_8px_24px_rgba(232,93,117,0.38)] backdrop-blur-md"
              >
                <span className="break-words">{visitor.lastChat.text}</span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-[#f2d68d]/65 bg-[#240e19]"
                />
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#d4af37]/45 bg-[#160d12]/82 px-2.5 py-1 text-[11px] font-medium tracking-wide text-[#fbf3ea] shadow-[0_4px_14px_rgba(0,0,0,0.5)] backdrop-blur-sm">
              <span
                style={{ backgroundColor: accentColor }}
                className="h-2 w-2 rounded-full"
              />
              <span>{visitor.name}</span>
            </div>
          </div>
        </Html>
      </group>
    </group>
  );
}
