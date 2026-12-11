# Project Spec: Virtual Memory Museum (Local Prototype)

## 1. Goal
Build a lightweight, mobile-friendly 3D browser museum prototype for a Valentine's / Romantic gift experience. Everything runs locally first (no database, auth, or payments yet), structured cleanly so themes (Birthdays, Graduations) and a Supabase backend can be plugged in later.

## 2. Tech Stack & Compatibility Rules
- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS (`src/` directory).
- **3D Engine:** `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`.
- **Icons:** `lucide-react`.
- **SSR Rule (CRITICAL):** Three.js / React Three Fiber components MUST be strictly client-side (`'use client'`) and loaded into pages via `next/dynamic` with `{ ssr: false }` to prevent Next.js hydration errors.
- **Version Alignment:** Ensure `@react-three/fiber` and `@react-three/drei` versions match the installed React version cleanly (e.g., R3F v9+ for React 19, or React 18 with R3F v8). Verify `npm run build` or `npm run dev` throws zero peer-dependency or runtime errors.

## 3. Folder Structure
- `src/app/page.tsx` — Minimal romantic landing page with a "Enter Demo Museum" button linking to `/museum`.
- `src/app/museum/page.tsx` — Hosts the fullscreen 3D experience + 2D HUD overlays.
- `src/types/museum.ts` — Data interfaces (`ThemeConfig`, `MemoryPhoto`, `GiftData`).
- `src/data/valentineDemo.ts` — Default Valentine's theme config, 6 sample memory captions, and interactive screen copy.
- `src/components/museum/MuseumCanvas.tsx` — Main `<Canvas>` wrapper (shadows limited, DPR capped at `[1, 1.5]` for mobile smoothness).
- `src/components/museum/MuseumRoom.tsx` — Code-built romantic gallery architecture, warm dim lighting, velvet accents, and center bench.
- `src/components/museum/PhotoFrame.tsx` — Reusable gold-trimmed picture frame with artwork texture, spotlight accent, and click handler.
- `src/components/museum/CenterpieceScreen.tsx` — Far-wall glowing gallery display that triggers the interactive "Do you love me?" modal.
- `src/components/museum/HeartBurst.tsx` — 3D animated floating/bursting hearts triggered after clicking "Yes".
- `src/components/museum/PlayerControls.tsx` — First-person movement (WASD/Arrows on desktop, virtual joystick on touch devices) + drag-to-look camera (NO PointerLock so tapping frames and buttons always works smoothly) + room wall collision clamping.
- `src/components/ui/LoveModal.tsx` — 2D overlay for the "Do you love me?" mini-game (clicking "No" cycles playful messages and grows the "Yes" button; clicking "Yes" triggers the 3D heart burst and celebration banner).
- `src/components/ui/PhotoLightbox.tsx` — Clean modal displaying the tapped photo, date, and memory note.
- `src/components/ui/MobileJoystick.tsx` — Lightweight touch joystick overlay (bottom-left).

## 4. 3D Aesthetic & Room Layout (Valentine's Theme)
- **Dimensions:** Rectangular gallery hall — Width `10m` (X: `-5` to `5`), Length `16m` (Z: `-8` to `8`), Height `4.2m`.
- **Palette & Materials:**
  - Floor: Dark warm walnut wood tone with subtle roughness.
  - Lower Walls / Accents: Deep burgundy / wine-red velvet paneling (`#4a0e1f`).
  - Upper Walls: Moody warm charcoal-plum (`#1f141a`).
  - Trim & Frames: Brushed warm gold (`#d4af37`).
  - Center Prop: Plush burgundy velvet museum bench centered at `(0, 0, 0)`.
- **Lighting:** Warm dim ambient light (`#ffdfb8`, low intensity) + soft golden point/spot accents near frames and centerpiece. Keep light count low (<= 4 real lights; use emissive materials for fixture bulbs) to maintain 60 FPS on phones.
- **Photo Placement:** 6 framed memories total — 3 along the left wall (`x = -4.92`) and 3 along the right wall (`x = 4.92`), spaced evenly along Z (`-3.5`, `0`, `3.5`) at eye level (`y = 1.75`).
- **Centerpiece Screen:** Mounted on the far wall (`z = -7.9`, `y = 1.9`). Displays a warm glowing romantic title and an interactive prompt to click/tap.
- **Player Spawn:** `(0, 1.65, 6.2)` facing the centerpiece screen (`z = -8`).

## 5. Development Workflow
Build strictly step-by-step. Do not add backend, auth, or extra pages until requested. Keep code clean, typed, and modular.
