"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { CenterpieceContent } from "@/types/museum";

interface CenterpieceScreenProps {
  content: CenterpieceContent;
  trimColor: string;
  hasAnsweredYes: boolean;
  isModalOpen: boolean;
  wasDraggingRef: MutableRefObject<boolean>;
  onInteract: () => void;
}

function drawHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.42);
  ctx.bezierCurveTo(
    cx - size * 0.65,
    cy + size * 0.05,
    cx - size * 0.72,
    cy - size * 0.5,
    cx - size * 0.32,
    cy - size * 0.56
  );
  ctx.bezierCurveTo(
    cx - size * 0.1,
    cy - size * 0.58,
    cx,
    cy - size * 0.36,
    cx,
    cy - size * 0.24
  );
  ctx.bezierCurveTo(
    cx,
    cy - size * 0.36,
    cx + size * 0.1,
    cy - size * 0.58,
    cx + size * 0.32,
    cy - size * 0.56
  );
  ctx.bezierCurveTo(
    cx + size * 0.72,
    cy - size * 0.5,
    cx + size * 0.65,
    cy + size * 0.05,
    cx,
    cy + size * 0.42
  );
  ctx.closePath();
}

function drawRoundedPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function createCenterpieceTexture(
  content: CenterpieceContent,
  hasAnsweredYes: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 840;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const w = canvas.width;
    const h = canvas.height;

    // Rich velvet rose-gold backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    if (hasAnsweredYes) {
      bgGrad.addColorStop(0, "#380d1e");
      bgGrad.addColorStop(0.5, "#6b1936");
      bgGrad.addColorStop(1, "#451526");
    } else {
      bgGrad.addColorStop(0, "#240914");
      bgGrad.addColorStop(0.5, "#54132a");
      bgGrad.addColorStop(1, "#2a0e1b");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Warm rose-gold radial center aura
    const aura = ctx.createRadialGradient(
      w * 0.5,
      h * 0.46,
      40,
      w * 0.5,
      h * 0.48,
      w * 0.55
    );
    if (hasAnsweredYes) {
      aura.addColorStop(0, "rgba(245, 206, 128, 0.34)");
      aura.addColorStop(0.45, "rgba(232, 93, 117, 0.16)");
      aura.addColorStop(1, "rgba(18, 8, 13, 0.58)");
    } else {
      aura.addColorStop(0, "rgba(232, 115, 135, 0.24)");
      aura.addColorStop(0.5, "rgba(212, 175, 55, 0.08)");
      aura.addColorStop(1, "rgba(16, 7, 12, 0.65)");
    }
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    // Double brushed-gold museum border
    ctx.strokeStyle = "rgba(212, 175, 55, 0.78)";
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, w - 84, h - 84);

    ctx.strokeStyle = "rgba(236, 212, 146, 0.38)";
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 60, w - 120, h - 120);

    // Subtle corner gold diamond flourishes
    const corners: [number, number][] = [
      [60, 60],
      [w - 60, 60],
      [60, h - 60],
      [w - 60, h - 60],
    ];
    ctx.fillStyle = "#e8cf86";
    for (const [cx, cy] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (!hasAnsweredYes) {
      // Glowing rose-gold heart emblem
      ctx.save();
      ctx.shadowColor = "rgba(232, 93, 117, 0.75)";
      ctx.shadowBlur = 32;
      drawHeartPath(ctx, w / 2, 185, 68);
      const heartGrad = ctx.createLinearGradient(w / 2 - 40, 140, w / 2 + 40, 225);
      heartGrad.addColorStop(0, "#f5c59f");
      heartGrad.addColorStop(0.5, "#e85d75");
      heartGrad.addColorStop(1, "#d4af37");
      ctx.fillStyle = heartGrad;
      ctx.fill();
      ctx.restore();

      // Eyebrow
      ctx.fillStyle = "#e8cf86";
      ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(content.eyebrow.toUpperCase(), w / 2, 286);

      // Gold divider line
      ctx.fillStyle = "rgba(212, 175, 55, 0.72)";
      ctx.fillRect(w / 2 - 90, 326, 180, 2);

      // Main romantic question
      ctx.save();
      ctx.shadowColor = "rgba(255, 228, 196, 0.25)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#fff5eb";
      ctx.font = 'italic 500 116px "Palatino Linotype", Georgia, serif';
      ctx.fillText(content.question, w / 2, 452);
      ctx.restore();

      // Warm glowing "Tap to Answer" pill button graphic
      const pillW = 420;
      const pillH = 86;
      const pillX = (w - pillW) / 2;
      const pillY = 598;

      ctx.save();
      ctx.shadowColor = "rgba(232, 93, 117, 0.55)";
      ctx.shadowBlur = 28;
      drawRoundedPill(ctx, pillX, pillY, pillW, pillH);
      const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY + pillH);
      pillGrad.addColorStop(0, "#b83256");
      pillGrad.addColorStop(0.5, "#8f1f40");
      pillGrad.addColorStop(1, "#6a142d");
      ctx.fillStyle = pillGrad;
      ctx.fill();
      ctx.restore();

      drawRoundedPill(ctx, pillX, pillY, pillW, pillH);
      ctx.strokeStyle = "#ebd38f";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#fff6eb";
      ctx.font = '600 32px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(content.promptLabel.toUpperCase(), w / 2, pillY + pillH / 2 + 1);
    } else {
      // Celebration state: golden heart emblem flanked by smaller hearts
      ctx.save();
      ctx.shadowColor = "rgba(236, 200, 102, 0.8)";
      ctx.shadowBlur = 36;
      drawHeartPath(ctx, w / 2, 178, 72);
      const goldHeartGrad = ctx.createLinearGradient(
        w / 2 - 42,
        130,
        w / 2 + 42,
        220
      );
      goldHeartGrad.addColorStop(0, "#fff2c2");
      goldHeartGrad.addColorStop(0.5, "#e6be58");
      goldHeartGrad.addColorStop(1, "#c8962c");
      ctx.fillStyle = goldHeartGrad;
      ctx.fill();
      ctx.restore();

      // Flanking delicate golden heart accents
      ctx.fillStyle = "rgba(240, 205, 118, 0.78)";
      drawHeartPath(ctx, w / 2 - 118, 184, 28);
      ctx.fill();
      drawHeartPath(ctx, w / 2 + 118, 184, 28);
      ctx.fill();

      ctx.fillStyle = "rgba(232, 93, 117, 0.75)";
      drawHeartPath(ctx, w / 2 - 188, 192, 18);
      ctx.fill();
      drawHeartPath(ctx, w / 2 + 188, 192, 18);
      ctx.fill();

      // Heading ("Forever & Always")
      ctx.save();
      ctx.shadowColor = "rgba(245, 212, 132, 0.35)";
      ctx.shadowBlur = 22;
      ctx.fillStyle = "#fff6ea";
      ctx.font = 'italic 500 112px "Palatino Linotype", Georgia, serif';
      ctx.fillText(content.yesHeading, w / 2, 336);
      ctx.restore();

      // Gold accent rule
      ctx.fillStyle = "rgba(212, 175, 55, 0.8)";
      ctx.fillRect(w / 2 - 110, 412, 220, 2);

      // Wrapped romantic celebration subtext
      ctx.fillStyle = "rgba(250, 236, 224, 0.92)";
      ctx.font = '400 38px "Segoe UI", system-ui, sans-serif';
      const subLines = wrapText(ctx, content.yesSubtext, w - 260);
      subLines.forEach((line, idx) => {
        ctx.fillText(line, w / 2, 485 + idx * 54);
      });

      // Subtle "Tap to Replay" pill hint
      const pillW = 340;
      const pillH = 68;
      const pillX = (w - pillW) / 2;
      const pillY = 648;

      drawRoundedPill(ctx, pillX, pillY, pillW, pillH);
      ctx.fillStyle = "rgba(22, 13, 18, 0.45)";
      ctx.fill();
      ctx.strokeStyle = "rgba(232, 207, 134, 0.65)";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = "#ebd38f";
      ctx.font = '600 25px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(content.replayLabel.toUpperCase(), w / 2, pillY + pillH / 2 + 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export default function CenterpieceScreen({
  content,
  trimColor,
  hasAnsweredYes,
  isModalOpen,
  wasDraggingRef,
  onInteract,
}: CenterpieceScreenProps) {
  const [hovered, setHovered] = useState(false);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

  const screenTexture = useMemo(
    () => createCenterpieceTexture(content, hasAnsweredYes),
    [content, hasAnsweredYes]
  );

  useEffect(() => {
    return () => {
      screenTexture.dispose();
    };
  }, [screenTexture]);

  useEffect(() => {
    if (hovered && !isModalOpen) {
      document.body.style.cursor = "pointer";
      return () => {
        document.body.style.cursor = "auto";
      };
    }
  }, [hovered, isModalOpen]);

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

    onInteract();
  };

  const outerWidth = 3.44;
  const outerHeight = 2.02;
  const moldingWidth = 0.11;
  const moldingDepth = 0.1;
  const matWidth = outerWidth - moldingWidth * 2;
  const matHeight = outerHeight - moldingWidth * 2;
  const screenWidth = matWidth - 0.16;
  const screenHeight = matHeight - 0.16;

  const isHighlighted = hovered && !isModalOpen;
  const goldEmissive = isHighlighted
    ? "#8a6618"
    : hasAnsweredYes
      ? "#4d360a"
      : "#1a1103";
  const goldEmissiveIntensity = isHighlighted ? 0.55 : hasAnsweredYes ? 0.26 : 0.1;

  const cornerOffsets: [number, number][] = [
    [-outerWidth / 2 + moldingWidth / 2, outerHeight / 2 - moldingWidth / 2],
    [outerWidth / 2 - moldingWidth / 2, outerHeight / 2 - moldingWidth / 2],
    [-outerWidth / 2 + moldingWidth / 2, -outerHeight / 2 + moldingWidth / 2],
    [outerWidth / 2 - moldingWidth / 2, -outerHeight / 2 + moldingWidth / 2],
  ];

  return (
    <group position={[0, 1.9, -7.9]}>
      {/* Decorative wide brass gallery light bar above centerpiece (emissive only, 0 real lights) */}
      <group position={[0, outerHeight / 2 + 0.2, 0.02]}>
        {/* Wall mount plate */}
        <mesh position={[0, 0, 0.012]}>
          <boxGeometry args={[0.72, 0.07, 0.028]} />
          <meshStandardMaterial color={trimColor} metalness={0.86} roughness={0.24} />
        </mesh>
        {/* Twin brass support arms */}
        <mesh position={[-0.28, 0, 0.12]}>
          <boxGeometry args={[0.022, 0.022, 0.22]} />
          <meshStandardMaterial color={trimColor} metalness={0.86} roughness={0.24} />
        </mesh>
        <mesh position={[0.28, 0, 0.12]}>
          <boxGeometry args={[0.022, 0.022, 0.22]} />
          <meshStandardMaterial color={trimColor} metalness={0.86} roughness={0.24} />
        </mesh>
        {/* Wide horizontal brass light shade */}
        <mesh position={[0, 0, 0.23]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.034, 0.034, 1.78, 14]} />
          <meshStandardMaterial color={trimColor} metalness={0.88} roughness={0.22} />
        </mesh>
        {/* Emissive warm bulb strip */}
        <mesh position={[0, -0.026, 0.23]}>
          <boxGeometry args={[1.66, 0.016, 0.026]} />
          <meshStandardMaterial
            color="#fff6e0"
            emissive="#ffd285"
            emissiveIntensity={isHighlighted ? 2.2 : 1.75}
          />
        </mesh>
      </group>

      {/* Interactive ornate display assembly */}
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
        <mesh position={[0, 0, 0.012]}>
          <boxGeometry args={[outerWidth - 0.02, outerHeight - 0.02, 0.024]} />
          <meshStandardMaterial color="#1f1116" roughness={0.8} />
        </mesh>

        {/* Cream archival inner reveal */}
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[matWidth, matHeight]} />
          <meshStandardMaterial color="#f2e4d4" roughness={0.85} metalness={0.04} />
        </mesh>

        {/* Inner brushed-gold fillet */}
        <mesh position={[0, 0, 0.031]}>
          <planeGeometry args={[screenWidth + 0.036, screenHeight + 0.036]} />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.84}
            roughness={0.26}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>

        {/* Glowing display canvas surface */}
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[screenWidth, screenHeight]} />
          <meshStandardMaterial
            map={screenTexture}
            roughness={0.38}
            metalness={0.05}
            emissive="#ffffff"
            emissiveMap={screenTexture}
            emissiveIntensity={isHighlighted ? 0.56 : hasAnsweredYes ? 0.48 : 0.36}
          />
        </mesh>

        {/* Ornate outer brushed-gold frame moldings */}
        <mesh position={[0, outerHeight / 2 - moldingWidth / 2, moldingDepth / 2]}>
          <boxGeometry args={[outerWidth, moldingWidth, moldingDepth]} />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.86}
            roughness={0.22}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>
        <mesh position={[0, -outerHeight / 2 + moldingWidth / 2, moldingDepth / 2]}>
          <boxGeometry args={[outerWidth, moldingWidth, moldingDepth]} />
          <meshStandardMaterial
            color={trimColor}
            metalness={0.86}
            roughness={0.22}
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
            roughness={0.22}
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
            roughness={0.22}
            emissive={goldEmissive}
            emissiveIntensity={goldEmissiveIntensity}
          />
        </mesh>

        {/* Corner gold medallions */}
        {cornerOffsets.map(([cx, cy], idx) => (
          <mesh key={idx} position={[cx, cy, moldingDepth + 0.008]}>
            <boxGeometry args={[0.135, 0.135, 0.022]} />
            <meshStandardMaterial
              color={trimColor}
              metalness={0.88}
              roughness={0.2}
              emissive={goldEmissive}
              emissiveIntensity={goldEmissiveIntensity}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
