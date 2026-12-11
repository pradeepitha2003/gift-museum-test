export type ThemeId = "valentine" | "birthday" | "graduation" | (string & {});

export interface ThemePalette {
  background: string;
  floorColor: string;
  lowerWallColor: string;
  upperWallColor: string;
  trimColor: string;
  benchColor: string;
  ambientLightColor: string;
  accentLightColor: string;
  glowColor: string;
}

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  tagline: string;
  palette: ThemePalette;
  roomDimensions: {
    width: number;
    length: number;
    height: number;
  };
  spawnPosition: [number, number, number];
}

export type WallSide = "left" | "right";

export interface MemoryPhoto {
  id: string;
  title: string;
  date: string;
  note: string;
  imageUrl?: string;
  accentGradient: [string, string];
  wall: WallSide;
  position: [number, number, number];
}

export interface CenterpieceContent {
  eyebrow: string;
  question: string;
  promptLabel: string;
  yesLabel: string;
  noMessages: string[];
  yesHeading: string;
  yesSubtext: string;
  replayLabel: string;
}

export interface GiftData {
  id: string;
  recipientName: string;
  senderName: string;
  museumTitle: string;
  subtitle: string;
  theme: ThemeConfig;
  memories: MemoryPhoto[];
  centerpiece: CenterpieceContent;
}
