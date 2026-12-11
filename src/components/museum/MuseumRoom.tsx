"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { ThemeConfig } from "@/types/museum";

interface MuseumRoomProps {
  theme: ThemeConfig;
}

const SCONCE_Z_POSITIONS = [-5.6, -1.75, 1.75, 5.6];
const BEAM_Z_POSITIONS = [-6, -3, 0, 3, 6];
const WAINSCOT_PANEL_Z_POSITIONS = [-6.2, -3.5, 0, 3.5, 6.2];

function createWalnutFloorTexture(baseColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 512, 512);

    const plankRows = 8;
    const plankHeight = 512 / plankRows;

    for (let row = 0; row < plankRows; row++) {
      const y = row * plankHeight;
      const toneShift = (row % 3 - 1) * 7;
      const r = Math.min(255, Math.max(0, 48 + toneShift));
      const g = Math.min(255, Math.max(0, 30 + Math.round(toneShift * 0.7)));
      const b = Math.min(255, Math.max(0, 22 + Math.round(toneShift * 0.5)));

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(0, y, 512, plankHeight);

      // Subtle wood grain streaks
      for (let i = 0; i < 18; i++) {
        const grainY = y + ((i * 3.7 + row * 11) % plankHeight);
        ctx.strokeStyle =
          i % 2 === 0
            ? "rgba(255, 224, 190, 0.045)"
            : "rgba(12, 6, 4, 0.16)";
        ctx.lineWidth = 1 + (i % 2);
        ctx.beginPath();
        ctx.moveTo(0, grainY);
        ctx.bezierCurveTo(
          170,
          grainY + (i % 3) - 1,
          340,
          grainY - (i % 3) + 1,
          512,
          grainY
        );
        ctx.stroke();
      }

      // Horizontal seam between planks
      ctx.fillStyle = "rgba(12, 6, 5, 0.45)";
      ctx.fillRect(0, y, 512, 2);

      // Staggered vertical plank joint
      const jointX = ((row * 173 + 96) % 440) + 36;
      ctx.fillRect(jointX, y, 2, plankHeight);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 7);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function WallSconce({
  position,
  rotationY,
  trimColor,
}: {
  position: [number, number, number];
  rotationY: number;
  trimColor: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Brass wall backplate */}
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.1, 0.24, 0.03]} />
        <meshStandardMaterial color={trimColor} metalness={0.85} roughness={0.26} />
      </mesh>
      {/* Brass support arm */}
      <mesh position={[0, -0.02, 0.09]}>
        <boxGeometry args={[0.028, 0.028, 0.14]} />
        <meshStandardMaterial color={trimColor} metalness={0.85} roughness={0.26} />
      </mesh>
      {/* Brass cup */}
      <mesh position={[0, 0.01, 0.14]}>
        <cylinderGeometry args={[0.045, 0.028, 0.05, 12]} />
        <meshStandardMaterial color={trimColor} metalness={0.85} roughness={0.26} />
      </mesh>
      {/* Warm glowing frosted bulb (emissive only, no Three.js light) */}
      <mesh position={[0, 0.11, 0.14]}>
        <cylinderGeometry args={[0.036, 0.032, 0.16, 12]} />
        <meshStandardMaterial
          color="#fff4db"
          emissive="#ffcb7a"
          emissiveIntensity={1.65}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

function PendantFixture({
  position,
  trimColor,
}: {
  position: [number, number, number];
  trimColor: string;
}) {
  return (
    <group position={position}>
      {/* Ceiling canopy */}
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.04, 16]} />
        <meshStandardMaterial color={trimColor} metalness={0.82} roughness={0.28} />
      </mesh>
      {/* Suspension rod */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.44, 8]} />
        <meshStandardMaterial color={trimColor} metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Brass halo ring */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.022, 10, 28]} />
        <meshStandardMaterial color={trimColor} metalness={0.86} roughness={0.22} />
      </mesh>
      {/* Warm emissive globe */}
      <mesh position={[0, -0.02, 0]}>
        <sphereGeometry args={[0.11, 16, 12]} />
        <meshStandardMaterial
          color="#fff7e6"
          emissive="#ffd48a"
          emissiveIntensity={1.8}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function VelvetBench({
  benchColor,
  trimColor,
}: {
  benchColor: string;
  trimColor: string;
}) {
  const legOffsets: [number, number][] = [
    [-0.84, -0.34],
    [0.84, -0.34],
    [-0.84, 0.34],
    [0.84, 0.34],
  ];

  const tuftPositions: [number, number][] = [
    [-0.52, -0.14],
    [0, -0.14],
    [0.52, -0.14],
    [-0.52, 0.14],
    [0, 0.14],
    [0.52, 0.14],
  ];

  return (
    <group position={[0, 0, 0]}>
      {/* Four brushed-gold tapered legs */}
      {legOffsets.map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.17, z]}>
          <cylinderGeometry args={[0.032, 0.022, 0.34, 12]} />
          <meshStandardMaterial color={trimColor} metalness={0.84} roughness={0.24} />
        </mesh>
      ))}

      {/* Gold lower stretcher rails */}
      <mesh position={[0, 0.12, -0.34]}>
        <boxGeometry args={[1.68, 0.024, 0.024]} />
        <meshStandardMaterial color={trimColor} metalness={0.84} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.12, 0.34]}>
        <boxGeometry args={[1.68, 0.024, 0.024]} />
        <meshStandardMaterial color={trimColor} metalness={0.84} roughness={0.24} />
      </mesh>
      <mesh position={[-0.84, 0.12, 0]}>
        <boxGeometry args={[0.024, 0.024, 0.68]} />
        <meshStandardMaterial color={trimColor} metalness={0.84} roughness={0.24} />
      </mesh>
      <mesh position={[0.84, 0.12, 0]}>
        <boxGeometry args={[0.024, 0.024, 0.68]} />
        <meshStandardMaterial color={trimColor} metalness={0.84} roughness={0.24} />
      </mesh>

      {/* Gold seat plinth frame */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[1.94, 0.055, 0.88]} />
        <meshStandardMaterial color={trimColor} metalness={0.82} roughness={0.26} />
      </mesh>

      {/* Main plush burgundy velvet cushion */}
      <mesh position={[0, 0.46, 0]}>
        <boxGeometry args={[1.9, 0.17, 0.84]} />
        <meshStandardMaterial color={benchColor} roughness={0.84} metalness={0.05} />
      </mesh>

      {/* Soft velvet bolster rolls at left & right ends */}
      <mesh position={[-0.88, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.82, 16]} />
        <meshStandardMaterial color={benchColor} roughness={0.82} metalness={0.05} />
      </mesh>
      <mesh position={[0.88, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.82, 16]} />
        <meshStandardMaterial color={benchColor} roughness={0.82} metalness={0.05} />
      </mesh>

      {/* Subtle brass button tufts across cushion top */}
      {tuftPositions.map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.548, z]}>
          <cylinderGeometry args={[0.018, 0.018, 0.012, 10]} />
          <meshStandardMaterial color={trimColor} metalness={0.85} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

export default function MuseumRoom({ theme }: MuseumRoomProps) {
  const { palette, roomDimensions } = theme;
  const { width, length, height } = roomDimensions;
  const halfW = width / 2; // 5
  const halfL = length / 2; // 8
  const wainscotHeight = 1.15;

  const floorTexture = useMemo(
    () => createWalnutFloorTexture(palette.floorColor),
    [palette.floorColor]
  );

  useEffect(() => {
    return () => {
      floorTexture.dispose();
    };
  }, [floorTexture]);

  return (
    <group>
      {/* Strictly <= 4 real scene lights for smooth 60 FPS on mobile */}
      <ambientLight color={palette.ambientLightColor} intensity={0.55} />
      <hemisphereLight args={["#ffe8cc", "#261018", 0.45]} />
      <pointLight
        color={palette.accentLightColor}
        position={[0, 3.55, 3.2]}
        intensity={22}
        distance={16}
        decay={2}
      />
      <pointLight
        color={palette.accentLightColor}
        position={[0, 3.55, -3.6]}
        intensity={22}
        distance={16}
        decay={2}
      />

      {/* Dark warm walnut floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial
          map={floorTexture}
          roughness={0.62}
          metalness={0.08}
        />
      </mesh>

      {/* Deep burgundy gallery aisle runner carpet with gold border */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry args={[2.8, 13.4]} />
        <meshStandardMaterial color="#3c0b19" roughness={0.94} metalness={0.02} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.33, 0.006, 0]}>
        <planeGeometry args={[0.04, 13.2]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.33, 0.006, 0]}>
        <planeGeometry args={[0.04, 13.2]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.65} roughness={0.38} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, height, 0]}>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color="#150c11" roughness={0.92} />
      </mesh>

      {/* Architectural ceiling beams */}
      {BEAM_Z_POSITIONS.map((z) => (
        <group key={z} position={[0, height - 0.11, z]}>
          <mesh>
            <boxGeometry args={[width, 0.22, 0.24]} />
            <meshStandardMaterial color="#23141c" roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.112, 0]}>
            <boxGeometry args={[width - 0.2, 0.018, 0.05]} />
            <meshStandardMaterial
              color={palette.trimColor}
              metalness={0.8}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}

      {/* Two brass ceiling pendant fixtures aligned with the 2 real point lights */}
      <PendantFixture position={[0, 3.74, 3.2]} trimColor={palette.trimColor} />
      <PendantFixture position={[0, 3.74, -3.6]} trimColor={palette.trimColor} />

      {/* Four main upper walls (moody charcoal-plum) */}
      {/* Left wall (x = -5) */}
      <mesh position={[-halfW, height / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[length, height]} />
        <meshStandardMaterial color={palette.upperWallColor} roughness={0.88} />
      </mesh>
      {/* Right wall (x = 5) */}
      <mesh position={[halfW, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[length, height]} />
        <meshStandardMaterial color={palette.upperWallColor} roughness={0.88} />
      </mesh>
      {/* Far wall (z = -8) — kept clear for Step 3 CenterpieceScreen */}
      <mesh position={[0, height / 2, -halfL]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color={palette.upperWallColor} roughness={0.88} />
      </mesh>
      {/* Back wall (z = 8) */}
      <mesh position={[0, height / 2, halfL]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color={palette.upperWallColor} roughness={0.88} />
      </mesh>

      {/* Lower burgundy velvet wainscoting on all 4 walls */}
      <mesh position={[-halfW + 0.02, wainscotHeight / 2, 0]}>
        <boxGeometry args={[0.04, wainscotHeight, length]} />
        <meshStandardMaterial color={palette.lowerWallColor} roughness={0.84} />
      </mesh>
      <mesh position={[halfW - 0.02, wainscotHeight / 2, 0]}>
        <boxGeometry args={[0.04, wainscotHeight, length]} />
        <meshStandardMaterial color={palette.lowerWallColor} roughness={0.84} />
      </mesh>
      <mesh position={[0, wainscotHeight / 2, -halfL + 0.02]}>
        <boxGeometry args={[width, wainscotHeight, 0.04]} />
        <meshStandardMaterial color={palette.lowerWallColor} roughness={0.84} />
      </mesh>
      <mesh position={[0, wainscotHeight / 2, halfL - 0.02]}>
        <boxGeometry args={[width, wainscotHeight, 0.04]} />
        <meshStandardMaterial color={palette.lowerWallColor} roughness={0.84} />
      </mesh>

      {/* Subtle decorative gold-framed wainscoting insets along side walls */}
      {WAINSCOT_PANEL_Z_POSITIONS.map((z) => (
        <group key={`wainscot-${z}`}>
          {/* Left wall inset */}
          <mesh position={[-halfW + 0.045, 0.62, z]}>
            <boxGeometry args={[0.015, 0.64, 2.2]} />
            <meshStandardMaterial color="#3b0a18" roughness={0.88} />
          </mesh>
          <mesh position={[-halfW + 0.055, 0.94, z]}>
            <boxGeometry args={[0.012, 0.02, 2.24]} />
            <meshStandardMaterial color={palette.trimColor} metalness={0.8} roughness={0.32} />
          </mesh>
          <mesh position={[-halfW + 0.055, 0.3, z]}>
            <boxGeometry args={[0.012, 0.02, 2.24]} />
            <meshStandardMaterial color={palette.trimColor} metalness={0.8} roughness={0.32} />
          </mesh>

          {/* Right wall inset */}
          <mesh position={[halfW - 0.045, 0.62, z]}>
            <boxGeometry args={[0.015, 0.64, 2.2]} />
            <meshStandardMaterial color="#3b0a18" roughness={0.88} />
          </mesh>
          <mesh position={[halfW - 0.055, 0.94, z]}>
            <boxGeometry args={[0.012, 0.02, 2.24]} />
            <meshStandardMaterial color={palette.trimColor} metalness={0.8} roughness={0.32} />
          </mesh>
          <mesh position={[halfW - 0.055, 0.3, z]}>
            <boxGeometry args={[0.012, 0.02, 2.24]} />
            <meshStandardMaterial color={palette.trimColor} metalness={0.8} roughness={0.32} />
          </mesh>
        </group>
      ))}

      {/* Brushed gold chair rail molding at y = 1.16 */}
      <mesh position={[-halfW + 0.045, wainscotHeight + 0.02, 0]}>
        <boxGeometry args={[0.06, 0.055, length]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.84} roughness={0.26} />
      </mesh>
      <mesh position={[halfW - 0.045, wainscotHeight + 0.02, 0]}>
        <boxGeometry args={[0.06, 0.055, length]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.84} roughness={0.26} />
      </mesh>
      <mesh position={[0, wainscotHeight + 0.02, -halfL + 0.045]}>
        <boxGeometry args={[width, 0.055, 0.06]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.84} roughness={0.26} />
      </mesh>
      <mesh position={[0, wainscotHeight + 0.02, halfL - 0.045]}>
        <boxGeometry args={[width, 0.055, 0.06]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.84} roughness={0.26} />
      </mesh>

      {/* Baseboards with gold accent lip */}
      <mesh position={[-halfW + 0.045, 0.07, 0]}>
        <boxGeometry args={[0.06, 0.14, length]} />
        <meshStandardMaterial color="#1d1115" roughness={0.7} />
      </mesh>
      <mesh position={[halfW - 0.045, 0.07, 0]}>
        <boxGeometry args={[0.06, 0.14, length]} />
        <meshStandardMaterial color="#1d1115" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.07, -halfL + 0.045]}>
        <boxGeometry args={[width, 0.14, 0.06]} />
        <meshStandardMaterial color="#1d1115" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.07, halfL - 0.045]}>
        <boxGeometry args={[width, 0.14, 0.06]} />
        <meshStandardMaterial color="#1d1115" roughness={0.7} />
      </mesh>

      {/* Gold crown molding along ceiling perimeter */}
      <mesh position={[-halfW + 0.045, height - 0.05, 0]}>
        <boxGeometry args={[0.08, 0.08, length]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[halfW - 0.045, height - 0.05, 0]}>
        <boxGeometry args={[0.08, 0.08, length]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[0, height - 0.05, -halfL + 0.045]}>
        <boxGeometry args={[width, 0.08, 0.08]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[0, height - 0.05, halfL - 0.045]}>
        <boxGeometry args={[width, 0.08, 0.08]} />
        <meshStandardMaterial color={palette.trimColor} metalness={0.78} roughness={0.32} />
      </mesh>

      {/* Decorative brass & emissive wall sconces along left and right walls */}
      {SCONCE_Z_POSITIONS.map((z) => (
        <group key={`sconces-${z}`}>
          <WallSconce
            position={[-halfW + 0.01, 2.2, z]}
            rotationY={Math.PI / 2}
            trimColor={palette.trimColor}
          />
          <WallSconce
            position={[halfW - 0.01, 2.2, z]}
            rotationY={-Math.PI / 2}
            trimColor={palette.trimColor}
          />
        </group>
      ))}

      {/* Center plush burgundy velvet museum bench at (0, 0, 0) */}
      <VelvetBench benchColor={palette.benchColor} trimColor={palette.trimColor} />
    </group>
  );
}
