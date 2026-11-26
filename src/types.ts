export type TreeState = 'FORMED' | 'CHAOS';

export type ThemeId = 'classic' | 'aurora' | 'crimson' | 'rose';

export type SnowflakeMaterialId =
  | 'crystal'
  | 'powder'
  | 'starlight'
  | 'festive'
  | 'bokeh';

export type SnowTintId = 'pure' | 'ice' | 'gold' | 'aurora';

export interface SnowSettings {
  enabled: boolean;
  material: SnowflakeMaterialId;
  speed: number;          // 0.0 to 3.5 (default 1.0)
  count: number;          // 300 to 4000 (default 1800)
  size: number;           // 0.4 to 2.2 (default 1.0)
  wind: number;           // -2.0 to 2.0 (default 0.35)
  turbulence: number;     // 0.0 to 2.0 (default 0.85)
  opacity: number;        // 0.25 to 1.0 (default 0.88)
  tint: SnowTintId;
}

export interface SceneSettings {
  theme: ThemeId;
  bloomIntensity: number; // 0.3 to 2.2 (default 0.85)
  autoRotate: boolean;
  rotateSpeed: number;    // 0.1 to 2.0 (default 0.42)
  showOrnaments: boolean;
  showPolaroids: boolean;
  showGarland: boolean;
  showGroundGlow: boolean;
}

export interface GreetingSettings {
  visible: boolean;
  mainText: string;
  name: string;
  subText: string;
}

export interface ThemePalette {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatch: [string, string, string];
  bgTop: string;
  bgBottom: string;
  fogColor: string;
  foliagePrimary: string;
  foliageSecondary: string;
  foliageTip: string;
  starColor: string;
  garlandColor: string;
  lightColors: string[];
  ornamentColors: string[];
  ambientColor: string;
  keyLightColor: string;
  accentHex: string;
  greetingText: string;
  greetingGlowPrimary: string;
  greetingGlowSecondary: string;
}

export interface FireworkBurst {
  id: number;
  position: [number, number, number];
  palette: [string, string, string];
  createdAt: number;
}

export interface GestureStatusInfo {
  enabled: boolean;
  state: 'IDLE' | 'LOADING' | 'ACTIVE' | 'ERROR';
  message: string;
  detectedGesture: string | null;
}
