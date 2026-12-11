"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface HeartBurstProps {
  burstId: number;
}

const HEART_COUNT = 75;
const AMBIENT_COUNT = 34;
const BURST_SETTLE_SECONDS = 4.0;

const HEART_PALETTE = [
  "#c41e45", // rich crimson
  "#e85d75", // romantic rose
  "#a61738", // deep ruby
  "#f299a8", // blush rose
  "#e3ba4f", // brushed gold
  "#f1d480", // warm champagne gold
];

interface HeartParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  baseScale: number;
  currentScale: number;
  ambientSpeedY: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  isAmbient: boolean;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.46);
  shape.bezierCurveTo(0.08, -0.36, 0.52, -0.06, 0.52, 0.24);
  shape.bezierCurveTo(0.52, 0.48, 0.32, 0.62, 0.16, 0.62);
  shape.bezierCurveTo(0.05, 0.62, 0, 0.52, 0, 0.44);
  shape.bezierCurveTo(0, 0.52, -0.05, 0.62, -0.16, 0.62);
  shape.bezierCurveTo(-0.32, 0.62, -0.52, 0.48, -0.52, 0.24);
  shape.bezierCurveTo(-0.52, -0.06, -0.08, -0.36, 0, -0.46);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 8,
  });

  geometry.center();
  geometry.scale(0.18, 0.18, 0.18);
  return geometry;
}

function spawnParticles(): HeartParticle[] {
  const list: HeartParticle[] = [];

  for (let i = 0; i < HEART_COUNT; i++) {
    const angle = (Math.random() - 0.5) * Math.PI * 0.88;
    const forwardSpeed = 2.4 + Math.random() * 4.4;
    const spreadX = Math.sin(angle) * forwardSpeed + (Math.random() - 0.5) * 1.1;
    const spreadZ = Math.cos(angle) * forwardSpeed;
    const liftY = 0.8 + Math.random() * 2.5;

    list.push({
      x: (Math.random() - 0.5) * 1.9,
      y: 1.9 + (Math.random() - 0.5) * 0.9,
      z: -7.2 + (Math.random() - 0.5) * 0.35,
      vx: spreadX,
      vy: liftY,
      vz: spreadZ,
      rx: (Math.random() - 0.5) * 0.8,
      ry: (Math.random() - 0.5) * Math.PI * 2,
      rz: (Math.random() - 0.5) * 0.5,
      vrx: (Math.random() - 0.5) * 2.6,
      vry: (Math.random() - 0.5) * 3.8,
      vrz: (Math.random() - 0.5) * 1.8,
      baseScale: 0.65 + Math.random() * 0.8,
      currentScale: 0.05,
      ambientSpeedY: 0.22 + Math.random() * 0.26,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.7 + Math.random() * 0.9,
      swayAmp: 0.22 + Math.random() * 0.32,
      isAmbient: i < AMBIENT_COUNT,
    });
  }

  return list;
}

export default function HeartBurst({ burstId }: HeartBurstProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<HeartParticle[]>([]);
  const elapsedRef = useRef(0);
  const lastBurstIdRef = useRef(0);
  const dummyRef = useRef(new THREE.Object3D());

  const heartGeometry = useMemo(() => createHeartGeometry(), []);

  useEffect(() => {
    return () => {
      heartGeometry.dispose();
    };
  }, [heartGeometry]);

  // Assign crimson, rose, and brushed-gold instance colors once on mount
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const color = new THREE.Color();
    const dummy = dummyRef.current;
    dummy.position.set(0, -10, 0);
    dummy.scale.setScalar(0);
    dummy.updateMatrix();

    for (let i = 0; i < HEART_COUNT; i++) {
      color.set(HEART_PALETTE[i % HEART_PALETTE.length]);
      mesh.setColorAt(i, color);
      mesh.setMatrixAt(i, dummy.matrix);
    }

    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    if (burstId === 0) return;

    // Trigger or re-trigger burst when burstId increments
    if (burstId !== lastBurstIdRef.current) {
      lastBurstIdRef.current = burstId;
      elapsedRef.current = 0;
      particlesRef.current = spawnParticles();
    }

    const particles = particlesRef.current;
    if (particles.length === 0) return;

    const delta = Math.min(rawDelta, 0.05);
    elapsedRef.current += delta;
    const t = elapsedRef.current;
    const dummy = dummyRef.current;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (t <= BURST_SETTLE_SECONDS) {
        // Outward burst with gentle air drag & buoyant lift arc
        const drag = Math.exp(-0.92 * delta);
        p.vx *= drag;
        p.vz *= drag;
        p.vy = p.vy * Math.exp(-0.85 * delta) - 0.52 * delta + 0.34 * delta;

        p.x += p.vx * delta;
        p.y += p.vy * delta;
        p.z += p.vz * delta;

        // Soft containment inside museum walls
        if (p.x < -4.35 || p.x > 4.35) {
          p.x = THREE.MathUtils.clamp(p.x, -4.35, 4.35);
          p.vx *= -0.45;
        }
        if (p.z < -7.45 || p.z > 7.2) {
          p.z = THREE.MathUtils.clamp(p.z, -7.45, 7.2);
          p.vz *= -0.45;
        }
        if (p.y < 0.42) {
          p.y = 0.42;
          p.vy = Math.abs(p.vy) * 0.45 + 0.18;
        } else if (p.y > 3.85) {
          p.y = 3.85;
          p.vy = -Math.abs(p.vy) * 0.25;
        }

        // Smooth pop-in scale during first 0.25s
        const popProgress = Math.min(1, t / 0.25);
        p.currentScale = p.baseScale * popProgress;

        p.rx += p.vrx * delta;
        p.ry += p.vry * delta;
        p.rz += p.vrz * delta;
      } else if (p.isAmbient) {
        // Gentle floating ambiance drifting upward throughout the hall
        p.y += p.ambientSpeedY * delta;
        p.x += Math.sin(t * p.swaySpeed + p.swayPhase) * p.swayAmp * delta;
        p.z += Math.cos(t * p.swaySpeed * 0.7 + p.swayPhase) * p.swayAmp * 0.65 * delta;

        p.x = THREE.MathUtils.clamp(p.x, -4.3, 4.3);
        p.z = THREE.MathUtils.clamp(p.z, -7.2, 6.8);

        // Respawn gently near floor after floating to ceiling
        if (p.y > 3.92) {
          p.y = 0.32;
          p.x = (Math.random() - 0.5) * 7.8;
          p.z = -6.8 + Math.random() * 12.6;
        }

        // Smooth fade-in near floor and fade-out near ceiling
        const bottomFade = THREE.MathUtils.smoothstep(p.y, 0.32, 0.85);
        const topFade = 1 - THREE.MathUtils.smoothstep(p.y, 3.35, 3.92);
        const targetScale = p.baseScale * 0.72 * bottomFade * topFade;
        p.currentScale = THREE.MathUtils.lerp(
          p.currentScale,
          targetScale,
          1 - Math.exp(-4 * delta)
        );

        // Upright gentle spin while floating
        p.rx = THREE.MathUtils.lerp(p.rx, 0, 1 - Math.exp(-3 * delta));
        p.rz = THREE.MathUtils.lerp(
          p.rz,
          Math.sin(t * p.swaySpeed + p.swayPhase) * 0.16,
          1 - Math.exp(-3 * delta)
        );
        p.ry += 0.65 * delta;
      } else {
        // Non-ambient burst hearts gently drift and fade away after settle
        p.y += 0.18 * delta;
        p.ry += 0.9 * delta;
        p.currentScale = Math.max(0, p.currentScale - delta * 0.85);
      }

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.currentScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[heartGeometry, undefined, HEART_COUNT]}
      visible={burstId > 0}
      frustumCulled={false}
    >
      <meshStandardMaterial
        color="#ffffff"
        roughness={0.3}
        metalness={0.36}
        emissive="#4a0e1f"
        emissiveIntensity={0.28}
      />
    </instancedMesh>
  );
}
