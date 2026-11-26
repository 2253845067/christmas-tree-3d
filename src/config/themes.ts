import {
  GreetingSettings,
  SnowSettings,
  SceneSettings,
  ThemeId,
  ThemePalette,
  SnowTintId,
} from '../types';

export const THEMES: Record<ThemeId, ThemePalette> = {
  classic: {
    id: 'classic',
    name: '经典松金',
    subtitle: '祖母绿与暖金灯火',
    swatch: ['#0d5c3b', '#ffd56b', '#d9383a'],
    bgTop: '#030a14',
    bgBottom: '#071522',
    fogColor: '#040c16',
    foliagePrimary: '#0c5c39',
    foliageSecondary: '#1c8c57',
    foliageTip: '#ffd86b',
    starColor: '#ffe074',
    garlandColor: '#ffcc4d',
    lightColors: ['#ff4d4d', '#ffd95e', '#46e595', '#5ec8ff', '#fff4d2'],
    ornamentColors: ['#d62839', '#f7c948', '#1f7a8c', '#e63946', '#f4a261'],
    ambientColor: '#14382a',
    keyLightColor: '#ffdc96',
    accentHex: '#f5c451',
    greetingText: '#fff5d6',
    greetingGlowPrimary: 'rgba(255, 209, 102, 0.82)',
    greetingGlowSecondary: 'rgba(64, 214, 134, 0.42)',
  },
  aurora: {
    id: 'aurora',
    name: '冰雪极光',
    subtitle: '极地冰蓝与星霜银辉',
    swatch: ['#1e6091', '#72efdd', '#e0fbfc'],
    bgTop: '#020918',
    bgBottom: '#071c30',
    fogColor: '#030d1e',
    foliagePrimary: '#134e6f',
    foliageSecondary: '#38a3a5',
    foliageTip: '#d8f9ff',
    starColor: '#b8f3ff',
    garlandColor: '#80edff',
    lightColors: ['#72efdd', '#90e0ef', '#ffffff', '#74c0fc', '#c8b6ff'],
    ornamentColors: ['#48cae4', '#e0fbfc', '#a9def9', '#5390d9', '#f8f9fa'],
    ambientColor: '#10344d',
    keyLightColor: '#b8ecff',
    accentHex: '#72efdd',
    greetingText: '#e2fbff',
    greetingGlowPrimary: 'rgba(114, 239, 221, 0.84)',
    greetingGlowSecondary: 'rgba(72, 191, 227, 0.46)',
  },
  crimson: {
    id: 'crimson',
    name: '暖冬绯金',
    subtitle: '壁炉绯红与香槟金韵',
    swatch: ['#9b1d20', '#ffb703', '#fff1d0'],
    bgTop: '#120509',
    bgBottom: '#210a10',
    fogColor: '#14060a',
    foliagePrimary: '#164a37',
    foliageSecondary: '#8f1d2c',
    foliageTip: '#ffcf70',
    starColor: '#ffd166',
    garlandColor: '#ffb703',
    lightColors: ['#ff595e', '#ffca3a', '#fff0c4', '#ff924c', '#ffccd5'],
    ornamentColors: ['#c1121f', '#ffb703', '#fff3b0', '#e07a5f', '#d90429'],
    ambientColor: '#3a151c',
    keyLightColor: '#ffcb80',
    accentHex: '#ff8a65',
    greetingText: '#fff0d8',
    greetingGlowPrimary: 'rgba(255, 162, 92, 0.85)',
    greetingGlowSecondary: 'rgba(230, 57, 70, 0.48)',
  },
  rose: {
    id: 'rose',
    name: '梦幻星夜',
    subtitle: '樱粉星云与紫罗兰雾',
    swatch: ['#7b2cbf', '#ff70a6', '#ffe5ec'],
    bgTop: '#0c0518',
    bgBottom: '#190b2e',
    fogColor: '#0d061a',
    foliagePrimary: '#4a2075',
    foliageSecondary: '#c74b92',
    foliageTip: '#ffe0f0',
    starColor: '#ffd6eb',
    garlandColor: '#ff99c8',
    lightColors: ['#ff70a6', '#c77dff', '#ffffff', '#ffd670', '#a9def9'],
    ornamentColors: ['#ff70a6', '#b5179e', '#e0aaff', '#ffd6ff', '#ffc8dd'],
    ambientColor: '#2d1447',
    keyLightColor: '#ffc8e4',
    accentHex: '#ff85b3',
    greetingText: '#ffe0f0',
    greetingGlowPrimary: 'rgba(255, 120, 190, 0.88)',
    greetingGlowSecondary: 'rgba(199, 125, 255, 0.48)',
  },
};

export const THEME_LIST: ThemePalette[] = [
  THEMES.classic,
  THEMES.aurora,
  THEMES.crimson,
  THEMES.rose,
];

export const SNOW_TINTS: Record<SnowTintId, { label: string; color: string; secondary: string }> = {
  pure: { label: '纯白初雪', color: '#ffffff', secondary: '#e8f4ff' },
  ice: { label: '冰晶幽蓝', color: '#d4f1ff', secondary: '#8ad8ff' },
  gold: { label: '暖金星雪', color: '#fff3d1', secondary: '#ffd573' },
  aurora: { label: '极光幻彩', color: '#d8fff5', secondary: '#c7b8ff' },
};

export const DEFAULT_SNOW_SETTINGS: SnowSettings = {
  enabled: true,
  material: 'crystal',
  speed: 1.0,
  count: 2000,
  size: 1.0,
  wind: 0.35,
  turbulence: 0.9,
  opacity: 0.9,
  tint: 'pure',
};

export const DEFAULT_SCENE_SETTINGS: SceneSettings = {
  theme: 'classic',
  bloomIntensity: 0.85,
  autoRotate: true,
  rotateSpeed: 0.42,
  showOrnaments: true,
  showPolaroids: true,
  showGarland: true,
  showGroundGlow: true,
};

// 默认祝福文案配置（改这里可固定默认显示的名字与祝福语，也可通过 URL 参数 ?name=xxx&text=xxx&sub=xxx 覆盖）
export const DEFAULT_GREETING_SETTINGS: GreetingSettings = {
  visible: true,
  mainText: 'Merry Christmas',
  name: '',
  subText: '比圣诞先抵达的，是送给你的偏爱',
};

export const BLESSING_PRESETS: string[] = [
  '比圣诞先抵达的，是送给你的偏爱',
  '愿漫天星雪，都落在你的温柔里',
  '岁末将至，敬颂冬绥，平安喜乐',
  '愿今年所有的美好，都如期而至',
];

export const SNOW_PRESETS: Array<{
  id: string;
  label: string;
  patch: Partial<SnowSettings>;
}> = [
  {
    id: 'gentle',
    label: '静谧微雪',
    patch: { enabled: true, speed: 0.55, count: 1200, size: 0.9, wind: 0.15, turbulence: 0.55, opacity: 0.82 },
  },
  {
    id: 'romantic',
    label: '浪漫纷飞',
    patch: { enabled: true, speed: 1.0, count: 2200, size: 1.05, wind: 0.4, turbulence: 0.95, opacity: 0.9 },
  },
  {
    id: 'blizzard',
    label: '极地风雪',
    patch: { enabled: true, speed: 2.35, count: 3600, size: 1.15, wind: 1.35, turbulence: 1.55, opacity: 0.95 },
  },
  {
    id: 'freeze',
    label: '时光定格',
    patch: { enabled: true, speed: 0.0, count: 2000, size: 1.1, wind: 0.0, turbulence: 0.15, opacity: 0.92 },
  },
];

export const TREE_CONFIG = {
  height: 22,
  radius: 8.8,
  foliageCount: 16500,
  ornamentCount: 150,
  lightCount: 380,
  polaroidCount: 24,
};
