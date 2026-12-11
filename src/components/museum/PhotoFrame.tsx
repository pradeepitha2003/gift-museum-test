"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { MemoryPhoto } from "@/types/museum";

interface PhotoFrameProps {
  photo: MemoryPhoto;
  trimColor: string;
  isModalOpen: boolean;
  wasDraggingRef: MutableRefObject<boolean>;
  onSelect: (photo: MemoryPhoto, hasLoadedImage: boolean) => void;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function createFallbackTexture(photo: MemoryPhoto): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const [startColor, endColor] = photo.accentGradient;
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, startColor);
    grad.addColorStop(1, endColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Warm candlelit vignette overlay
    const radial = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.44,
      80,
      canvas.width * 0.5,
      canvas.height * 0.5,
      canvas.width * 0.65
    );
    radial.addColorStop(0, "rgba(255, 232, 198, 0.14)");
    radial.addColorStop(0.65, "rgba(22, 13, 18, 0.22)");
    radial.addColorStop(1, "rgba(18, 9, 14, 0.68)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Double gold hairline museum border
    ctx.strokeStyle = "rgba(212, 175, 55, 0.72)";
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    ctx.strokeStyle = "rgba(232, 207, 134, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 52, canvas.width - 104, canvas.height - 104);

    // Date eyebrow
    ctx.fillStyle = "#ebd38f";
    ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(photo.date.toUpperCase(), canvas.width / 2, 225);

    // Decorative gold divider above title
    ctx.fillStyle = "rgba(212, 175, 55, 0.75)";
    ctx.fillRect(canvas.width / 2 - 64, 265, 128, 2);

    // Serif memory title (auto-wrapped)
    ctx.fillStyle = "#fbf3ea";
    ctx.font = 'italic 500 66px "Palatino Linotype", Georgia, serif';
    const lines = wrapLines(ctx, photo.title, canvas.width - 200);
    const lineHeight = 82;
    const startY =
      lines.length === 1 ? 390 : 390 - ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, index) => {
      ctx.fillText(line, canvas.width / 2, startY + index * lineHeight);
    });

    // Subtle diamond ornament below title
    const ornamentY = startY + (lines.length - 1) * lineHeight + 82;
    ctx.save();
    ctx.translate(canvas.width / 2, ornamentY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#d4af37";
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();

    // Subtle footer prompt
    ctx.fillStyle = "rgba(246, 236, 228, 0.72)";
    ctx.font = '500 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("TAP TO VIEW MEMORY", canvas.width / 2, canvas.height - 118);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCoverPhotoTexture(
  img: HTMLImageElement
): THREE.CanvasTexture | null {
  try {
    const canvas = document.createElement("canvas");
    // Exact 1.29 : 0.95 aspect ratio of the landscape gallery frame aperture
    canvas.width = 1024;
    canvas.height = 754;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      const targetAspect = canvas.width / canvas.height;
      const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);

      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;

      if (imgAspect > targetAspect) {
        sw = img.naturalHeight * targetAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / targetAspect;
        sy = (img.naturalHeight - sh) / 2;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  } catch {
    return null;
  }
}

export default function PhotoFrame({
  photo,
  trimColor,
  isModalOpen,
  wasDraggingRef,
  onSelect,
}: PhotoFrameProps) {
  const [hovered, setHovered] = useState(false);
  const [loadedTexture, setLoadedTexture] = useState<THREE.CanvasTexture | null>(
    null
  );
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

  const fallbackTexture = useMemo(() => createFallbackTexture(photo), [photo]);

  useEffect(() => {
    return () => {
      fallbackTexture.dispose();
    };
  }, [fallbackTexture]);

  useEffect(() => {
    if (!photo.imageUrl) {
      return;
    }

    let cancelled = false;
    let createdTexture: THREE.CanvasTexture | null = null;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const nextTexture = createCoverPhotoTexture(img);
      if (!nextTexture) return;
      createdTexture = nextTexture;
      setLoadedTexture(nextTexture);
    };
    img.onerror = () => {
      // Silently keep the offscreen canvas fallback texture
    };
    img.src = photo.imageUrl;

    return () => {
      cancelled = true;
      if (createdTexture) {
        createdTexture.dispose();
      }
      setLoadedTexture(null);
    };
  }, [photo.imageUrl]);

  useEffect(() => {
    if (hovered && !isModalOpen) {
      document.body.style.cursor = "pointer";
      return () => {
        document.body.style.cursor = "auto";
      };
    }
  }, [hovered, isModalOpen]);

  const activeTexture = loadedTexture ?? fallbackTexture;
  const rotationY = photo.wall === "left" ? Math.PI / 2 : -Math.PI / 2;

  const outerWidth = 1.62;
  const outerHeight = 1.28;
  const moldingWidth = 0.085;
  const moldingDepth = 0.08;
  const matWidth = outerWidth - moldingWidth * 2;
  const matHeight = outerHeight - moldingWidth * 2;
  const artWidth = matWidth - 0.16;
  const artHeight = matHeight - 0.16;

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: event.clientX, y: event.clientY };
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (isModalOpen || wasDraggingRef.current) return;

    if (pointerDownPos.current) {
      const dist = Math.hypot(
        event.clientX - pointerDownPos.current.x,
        event.clientY - pointerDownPos.current.y
      );
      if (dist > 6) return;
    }

    if (event.delta > 6) return;

    onSelect(photo, Boolean(loadedTexture));
  };

  const goldEmissive = hovered && !isModalOpen ? "#7a5b14" : "#000000";
  const goldEmissiveIntensity = hovered && !isModalOpen ? 0.45 : 0;

  return (
    <group position={photo.position} rotation={[0, rotationY, 0]}>
      {/* Brass gallery picture-light bar mounted above the frame */}
      <group position={[0, outerHeight / 2 + 0.15, 0.02]}>
        {/* Wall mount plate */}
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[0.26, 0.055, 0.024]} />
          <meshStandardMaterial color={trimColor} metalness={0.86} roughness={0.24} />
        </mesh>
        {/* Twin slender brass arms */}
        <mesh position={[-0.08, 0, 0.1]}>
          <boxGeometry args={[0.018, 0.018, 0.18]} />
          <meshStandardMaterial color={trimColor} metalness={0.86} roughness={0.24} />
        </mesh>
        <mesh position={[0.08, 0, 0.1]}>
          <boxGeometry args={[0.018, 0.018, 0.18]} />
          <meshStandardMaterial color={trimColor} metalness={0.86} roughness={0.24} />
        </mesh>
        {/* Horizontal brass light shade */}
        <mesh position={[0, 0, 0.19]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.62, 12]} />
          <meshStandardMaterial color={trimColor} metalness={0.88} roughness={0.22} />
        </mesh>
        {/* Emissive warm bulb strip underneath shade (no real Three.js light) */}
        <mesh position={[0, -0.022, 0.19]}>
          <boxGeometry args={[0.56, 0.014, 0.022]} />
          <meshStandardMaterial
            color="#fff6e0"
            emissive="#ffd285"
            emissiveIntensity={hovered && !isModalOpen ? 2.1 : 1.5}
          />
        </mesh>
      </group>

      {/* Interactive frame assembly */}
      <group
        onPointerOver={(event) => {
          event.stopPropagation();
          if (!isModalOpen) setHovered(true);
        }}
        onPointerOut={(event) => {
          event.stopPropagation();
          setHovered(false);
        }}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      >
        {/* Frame backing */}
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[outerWidth - 0.02, outerHeight - 0.02, 0.02]} />
          <meshStandardMaterial color="#25161a" roughness={0.8} />
        </mesh>

        {/* Cream archival inner mat */}
        <mesh position={[0, 0, 0.024]}>
          <planeGeometry args={[matWidth, matHeight]} />
          <meshStandardMaterial color="#f1e4d4" roughness={0.88} metalness={0.02} />
        </mesh>

        {/* Inner brushed-gold fillet trim around the artwork */}
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[artWidth + 0.024, artHeight + 0.024]} />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.82}
            roughness={0.28}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>

        {/* Artwork canvas */}
        <mesh position={[0, 0, 0.029]}>
          <planeGeometry args={[artWidth, artHeight]} />
          <meshStandardMaterial
            map={activeTexture}
            roughness={0.48}
            metalness={0.04}
            emissive="#ffffff"
            emissiveMap={activeTexture}
            emissiveIntensity={hovered && !isModalOpen ? 0.18 : 0.08}
          />
        </mesh>

        {/* Outer brushed-gold moldings (top, bottom, left, right) */}
        <mesh position={[0, outerHeight / 2 - moldingWidth / 2, moldingDepth / 2]}>
          <boxGeometry args={[outerWidth, moldingWidth, moldingDepth]} />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.86}
            roughness={0.24}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>
        <mesh position={[0, -outerHeight / 2 + moldingWidth / 2, moldingDepth / 2]}>
          <boxGeometry args={[outerWidth, moldingWidth, moldingDepth]} />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.86}
            roughness={0.24}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>
        <mesh position={[-outerWidth / 2 + moldingWidth / 2, 0, moldingDepth / 2]}>
          <boxGeometry
            args={[moldingWidth, outerHeight - moldingWidth * 2, moldingDepth]}
          />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.86}
            roughness={0.24}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>
        <mesh position={[outerWidth / 2 - moldingWidth / 2, 0, moldingDepth / 2]}>
          <boxGeometry
            args={[moldingWidth, outerHeight - moldingWidth * 2, moldingDepth]}
          />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.86}
            roughness={0.24}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>
      </group>

      {/* Small brass museum nameplate below frame */}
      <mesh position={[0, -outerHeight / 2 - 0.11, 0.015]}>
        <boxGeometry args={[0.38, 0.075, 0.016]} />
        <meshStandardMaterial color={trimColor} metalness={0.82} roughness={0.32} />
      </mesh>
    </group>
  );
}
