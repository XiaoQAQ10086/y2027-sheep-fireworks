export type SheepId =
  | 'xiyangyang'
  | 'meiyangyang'
  | 'lanyangyang'
  | 'feiyangyang'
  | 'nuanyangyang'
  | 'manyangyang'
  | 'huitailang';

export type SheepSelection = SheepId | 'random';

export type SceneId = 'village' | 'starfield' | 'meteor';

export type CameraPreset = 'theater' | 'sky' | 'orbit';

export type QualityLevel = 'low' | 'medium' | 'high';

export type PaletteId = 'classic' | 'sakura' | 'crimson' | 'aurora';

export type GestureType =
  | 'NONE'
  | 'FIST'
  | 'POINT_1'
  | 'PEACE_2'
  | 'FINGER_3'
  | 'FINGER_4'
  | 'SHAKA_6'
  | 'OPEN_PALM'
  | 'PINCH'
  | 'THUMBS_UP'
  | 'THUMBS_DOWN';

export interface SheepProfile {
  id: SheepId;
  name: string;
  title: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  countdownNumber?: number; // 5..1
  blessings: string[];
}

export interface Point3DColor {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  size: number;
  isEdge: boolean;
  isOuterRim?: boolean;
}

export interface MosaicPixel {
  x: number;
  y: number;
  r: number; // exact sRGB 0..1
  g: number;
  b: number;
  isDark: boolean;
  isOuter: boolean;
}

export interface ContourSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  r: number;
  g: number;
  b: number;
  isOuter: boolean;
}

export interface ShapeCloud {
  id: string;
  points: Point3DColor[];
  mosaicGrid?: MosaicPixel[];
  mosaicCellStep?: number;
  contourSegments?: ContourSegment[];
  avatarDataUrl?: string;
  nameCloud?: ShapeCloud;
}

export interface FireworkParams {
  quality: QualityLevel;
  density: number; // 0.5..1.6
  gravity: number; // 0.3..2.0
  speed: number; // 0.5..1.8
  trail: number; // 0.6..1.8
  palette: PaletteId;
  autoFireworks: boolean;
  lanternsEnabled: boolean;
  sculptureEnabled: boolean;
}

export interface CustomConfig {
  recipient: string;
  signature: string;
  letter: string;
  extraBlessings: string[];
}

export interface GestureFrame {
  detected: boolean;
  gesture: GestureType;
  fingerCount: number;
  /** Normalized 0..1 (mirrored so right = user's right) */
  palmX: number;
  palmY: number;
  indexX: number;
  indexY: number;
  twoFingerX: number;
  twoFingerY: number;
  pinchDistance: number;
}
