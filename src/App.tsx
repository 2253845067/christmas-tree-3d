import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  HelpCircle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  FireworkBurst,
  GestureStatusInfo,
  GreetingSettings,
  SceneSettings,
  SnowSettings,
  ThemeId,
  TreeState,
} from './types';
import {
  DEFAULT_GREETING_SETTINGS,
  DEFAULT_SCENE_SETTINGS,
  DEFAULT_SNOW_SETTINGS,
  THEME_LIST,
  THEMES,
} from './config/themes';
import { ChristmasScene } from './components/scene/ChristmasScene';
import { BottomControlBar } from './components/ui/BottomControlBar';
import { SettingsPanel } from './components/ui/SettingsPanel';
import { GreetingOverlay } from './components/ui/GreetingOverlay';
import { GestureController } from './components/gesture/GestureController';
import { createTextureFromImageUrl, loadPresetPolaroidTextures } from './utils/polaroidTextures';
import {
  buildShareUrl,
  readInitialGreetingFromUrl,
  readInitialThemeFromUrl,
} from './utils/greetingParams';
import { musicBox } from './utils/christmasAudio';

function detectMobileViewport() {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
}

export default function App() {
  const [isMobile, setIsMobile] = useState<boolean>(detectMobileViewport);
  const [treeState, setTreeState] = useState<TreeState>('FORMED');
  const [snowSettings, setSnowSettings] = useState<SnowSettings>(() => ({
    ...DEFAULT_SNOW_SETTINGS,
    count: detectMobileViewport() ? 1200 : DEFAULT_SNOW_SETTINGS.count,
  }));
  const [sceneSettings, setSceneSettings] = useState<SceneSettings>(() => ({
    ...DEFAULT_SCENE_SETTINGS,
    theme: readInitialThemeFromUrl(DEFAULT_SCENE_SETTINGS.theme),
  }));
  const [greetingSettings, setGreetingSettings] = useState<GreetingSettings>(
    readInitialGreetingFromUrl
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  // Sync browser tab title when custom recipient name is set
  useEffect(() => {
    const trimmed = greetingSettings.name.trim();
    document.title = trimmed ? `圣诞树请查收 · ${trimmed} 🎄` : '圣诞树请查收 🎄';
  }, [greetingSettings.name]);

  useEffect(() => {
    const onResize = () => setIsMobile(detectMobileViewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Audio music box
  const [musicEnabled, setMusicEnabled] = useState(false);

  // Optional AI Gesture tracking
  const [gestureEnabled, setGestureEnabled] = useState(false);
  const [showCameraPreview, setShowCameraPreview] = useState(true);
  const [gestureStatus, setGestureStatus] = useState<GestureStatusInfo>({
    enabled: false,
    state: 'IDLE',
    message: '手势未开启',
    detectedGesture: null,
  });
  const gestureRotationRef = useRef({ vx: 0, vy: 0 });

  // Fireworks queue
  const [fireworks, setFireworks] = useState<FireworkBurst[]>([]);
  const fireworkIdRef = useRef(1);

  // Preset photos bundled from src/assets/photos/ + optional temporary local uploads
  const [presetTextures, setPresetTextures] = useState<THREE.Texture[]>([]);
  const [customTextures, setCustomTextures] = useState<THREE.Texture[]>([]);
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    let active = true;
    let loaded: THREE.Texture[] = [];
    loadPresetPolaroidTextures().then((textures) => {
      if (!active) {
        textures.forEach((t) => t.dispose());
        return;
      }
      loaded = textures;
      setPresetTextures(textures);
    });
    return () => {
      active = false;
      loaded.forEach((t) => t.dispose());
    };
  }, []);

  const activePolaroidTextures = customTextures.length > 0 ? customTextures : presetTextures;

  // Subtle floating toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const currentTheme = THEMES[sceneSettings.theme];

  const updateSnow = useCallback((patch: Partial<SnowSettings>) => {
    setSnowSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateScene = useCallback((patch: Partial<SceneSettings>) => {
    setSceneSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateGreeting = useCallback((patch: Partial<GreetingSettings>) => {
    setGreetingSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleCopyShareLink = useCallback(async () => {
    const shareUrl = buildShareUrl(greetingSettings, sceneSettings.theme);
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('🔗 已复制专属祝福链接，可直接分享给好友');
    } catch {
      window.prompt('复制下方专属链接分享给好友：', shareUrl);
    }
  }, [greetingSettings, sceneSettings.theme, showToast]);

  const handleCycleTheme = useCallback(() => {
    setSceneSettings((prev) => {
      const idx = THEME_LIST.findIndex((t) => t.id === prev.theme);
      const next = THEME_LIST[(idx + 1) % THEME_LIST.length];
      showToast(`主题已切换：${next.name}`);
      return { ...prev, theme: next.id as ThemeId };
    });
  }, [showToast]);

  const handleToggleTreeState = useCallback(() => {
    setTreeState((prev) => {
      const next = prev === 'FORMED' ? 'CHAOS' : 'FORMED';
      showToast(next === 'FORMED' ? '🎄 圣诞树已聚合' : '✨ 已化作星尘银河');
      return next;
    });
  }, [showToast]);

  const handleToggleSnow = useCallback(() => {
    setSnowSettings((prev) => {
      const nextEnabled = !prev.enabled;
      showToast(nextEnabled ? '❄️ 飘雪已开启' : '飘雪已暂停');
      return { ...prev, enabled: nextEnabled };
    });
  }, [showToast]);

  const handleSnowSpeedChange = useCallback((speed: number) => {
    setSnowSettings((prev) => ({
      ...prev,
      enabled: prev.enabled || speed > 0,
      speed,
    }));
  }, []);

  const handleLaunchFirework = useCallback(() => {
    const palettePool: Array<[string, string, string]> = [
      ['#ffd166', '#ff595e', '#ffffff'],
      ['#72efdd', '#48bfe3', '#ffffff'],
      ['#ff70a6', '#c77dff', '#ffe5ec'],
      ['#ffca3a', '#8ac926', '#fff8d6'],
    ];
    const palette = palettePool[Math.floor(Math.random() * palettePool.length)];
    const burst: FireworkBurst = {
      id: fireworkIdRef.current++,
      position: [
        (Math.random() - 0.5) * 26,
        7 + Math.random() * 11,
        (Math.random() - 0.5) * 14 - 4,
      ],
      palette,
      createdAt: performance.now(),
    };
    setFireworks((prev) => [...prev.slice(-6), burst]);
    if (musicEnabled) {
      musicBox.playSparkleSfx();
    }
  }, [musicEnabled]);

  const handleFinishFirework = useCallback((id: number) => {
    setFireworks((prev) => prev.filter((fw) => fw.id !== id));
  }, []);

  const handleGestureMove = useCallback((vx: number, vy: number) => {
    gestureRotationRef.current.vx = vx;
    gestureRotationRef.current.vy = vy;
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      if (next) {
        musicBox.start();
        showToast('🎵 圣诞八音盒已开启');
      } else {
        musicBox.stop();
        showToast('🔇 音乐已静音');
      }
      return next;
    });
  }, [showToast]);

  const handleUploadPhotos = useCallback(
    async (files: FileList) => {
      const urls: string[] = [];
      const loaded: THREE.Texture[] = [];
      for (const file of Array.from(files).slice(0, 24)) {
        const url = URL.createObjectURL(file);
        urls.push(url);
        try {
          const tex = await createTextureFromImageUrl(url);
          loaded.push(tex);
        } catch {
          URL.revokeObjectURL(url);
        }
      }
      if (loaded.length > 0) {
        // Dispose previous custom textures
        setCustomTextures((prev) => {
          prev.forEach((t) => t.dispose());
          return loaded;
        });
        objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        objectUrlsRef.current = urls;
        setSceneSettings((prev) => ({ ...prev, showPolaroids: true }));
        showToast(`📷 已加载 ${loaded.length} 张自定义拍立得照片`);
      }
    },
    [showToast]
  );

  const handleClearCustomPhotos = useCallback(() => {
    setCustomTextures((prev) => {
      prev.forEach((t) => t.dispose());
      return [];
    });
    objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    objectUrlsRef.current = [];
    showToast('已恢复默认圣诞插画');
  }, [showToast]);

  const handleResetAll = useCallback(() => {
    setSnowSettings({
      ...DEFAULT_SNOW_SETTINGS,
      count: isMobile ? 1200 : DEFAULT_SNOW_SETTINGS.count,
    });
    setSceneSettings(DEFAULT_SCENE_SETTINGS);
    setGreetingSettings(DEFAULT_GREETING_SETTINGS);
    setTreeState('FORMED');
    showToast('已恢复默认雪花与圣诞树配置');
  }, [isMobile, showToast]);

  // Cleanup audio & object URLs on unmount
  useEffect(() => {
    return () => {
      musicBox.stop();
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleTreeState();
      } else if (e.key === 'f' || e.key === 'F') {
        handleLaunchFirework();
      } else if (e.key === 's' || e.key === 'S') {
        handleToggleSnow();
      } else if (e.key === 't' || e.key === 'T') {
        handleCycleTheme();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMusic();
      } else if (e.key === ',') {
        setSettingsOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleToggleTreeState,
    handleLaunchFirework,
    handleToggleSnow,
    handleCycleTheme,
    handleToggleMusic,
  ]);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#030812] text-white">
      {/* 3D WebGL Canvas */}
      <ChristmasScene
        treeState={treeState}
        theme={currentTheme}
        snowSettings={snowSettings}
        sceneSettings={sceneSettings}
        gestureRotationRef={gestureRotationRef}
        fireworks={fireworks}
        onFinishFirework={handleFinishFirework}
        customTextures={activePolaroidTextures}
        onDoubleClickScene={handleLaunchFirework}
        isMobile={isMobile}
        greetingVisible={greetingSettings.visible}
      />

      {/* Romantic Calligraphy Greeting & Custom Recipient Name */}
      <GreetingOverlay greeting={greetingSettings} theme={currentTheme} />

      {/* Optional MediaPipe AI Hand Gesture Controller */}
      <GestureController
        enabled={gestureEnabled}
        showPreview={showCameraPreview}
        onTreeState={setTreeState}
        onNextTheme={handleCycleTheme}
        onToggleSnow={handleToggleSnow}
        onLaunchFirework={handleLaunchFirework}
        onMove={handleGestureMove}
        onStatusChange={setGestureStatus}
      />

      {/* Clean Top-Right Compact Action Cluster (No Top-Left Card) */}
      <header
        className="fixed top-0 left-3 right-3 sm:left-4 sm:right-4 z-20 flex items-start justify-end pointer-events-none"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Gesture Control Toggle */}
          <button
            type="button"
            onClick={() => setGestureEnabled((v) => !v)}
            title="开启/关闭摄像头 AI 手势控制"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition-all ${
              gestureEnabled
                ? gestureStatus.state === 'ERROR'
                  ? 'bg-rose-950/75 border-rose-400/50 text-rose-200'
                  : 'bg-emerald-950/70 border-emerald-400/45 text-emerald-200 shadow-[0_0_14px_rgba(52,211,153,0.22)]'
                : 'bg-[#07111f]/65 hover:bg-[#0c1b30]/80 border-white/12 text-slate-200'
            }`}
          >
            {gestureEnabled ? (
              <Camera className="w-3.5 h-3.5" />
            ) : (
              <CameraOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span className="hidden sm:inline">
              {gestureEnabled
                ? gestureStatus.state === 'LOADING'
                  ? '加载手势...'
                  : gestureStatus.state === 'ERROR'
                  ? '手势异常'
                  : '手势已开'
                : 'AI 手势'}
            </span>
          </button>

          {gestureEnabled && (
            <button
              type="button"
              onClick={() => setShowCameraPreview((v) => !v)}
              title={showCameraPreview ? '隐藏镜头预览' : '显示镜头预览'}
              className="p-2 rounded-full bg-[#07111f]/65 hover:bg-[#0c1b30]/80 border border-white/12 text-slate-200 backdrop-blur-md transition-colors"
            >
              {showCameraPreview ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          )}

          {/* Christmas Music Box Toggle */}
          <button
            type="button"
            onClick={handleToggleMusic}
            title="开启/关闭圣诞八音盒 (M)"
            className={`p-2 rounded-full border backdrop-blur-md transition-all ${
              musicEnabled
                ? 'bg-amber-400/20 border-amber-300/45 text-amber-200'
                : 'bg-[#07111f]/65 hover:bg-[#0c1b30]/80 border-white/12 text-slate-300'
            }`}
          >
            {musicEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Interaction Guide */}
          <button
            type="button"
            onClick={() => setHelpOpen((v) => !v)}
            title="交互与手势说明"
            className={`p-2 rounded-full border backdrop-blur-md transition-all ${
              helpOpen
                ? 'bg-sky-400/20 border-sky-300/45 text-sky-100'
                : 'bg-[#07111f]/65 hover:bg-[#0c1b30]/80 border-white/12 text-slate-300'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Gesture Status Pill (when active) */}
      {gestureEnabled && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium backdrop-blur-md border shadow-lg ${
              gestureStatus.state === 'ERROR'
                ? 'bg-rose-950/80 border-rose-400/45 text-rose-200'
                : 'bg-[#07111f]/75 border-amber-300/30 text-amber-100'
            }`}
          >
            {gestureStatus.message}
          </div>
        </div>
      )}

      {/* Subtle Floating Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="px-4 py-1.5 rounded-full bg-[#07111f]/85 border border-amber-300/35 text-xs font-medium text-amber-100 backdrop-blur-md shadow-xl">
            {toast}
          </div>
        </div>
      )}

      {/* Compact Guide Modal */}
      {helpOpen && (
        <div className="fixed top-20 left-4 z-30 w-80 max-w-[calc(100%-2rem)] rounded-2xl bg-[#07111f]/88 border border-white/15 backdrop-blur-xl p-4 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-amber-200 tracking-wide">交互与手势指南</h3>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2 text-[11px] text-slate-300">
            <div className="font-semibold text-slate-100">鼠标 / 触控 / 快捷键</div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-slate-300/90">
              <span>• 拖拽 / 滚轮：旋转缩放</span>
              <span>• 双击夜空 / F：放烟花</span>
              <span>• 空格 Space：聚合/散开</span>
              <span>• S / T / M：雪/主题/音乐</span>
            </div>
            <div className="pt-2 border-t border-white/10 font-semibold text-slate-100">
              AI 摄像头手势（点击右上角开启）
            </div>
            <ul className="space-y-1 text-slate-300/90">
              <li>✊ 握拳：聚合成 3D 圣诞树</li>
              <li>🖐️ 张开手掌：散开成星尘银河</li>
              <li>👋 手掌移动：平滑旋转与俯仰视角</li>
              <li>☝️ 伸出 1 指：切换圣诞配色主题</li>
              <li>✌️ 伸出 2 指：开启 / 暂停飘雪</li>
              <li>🤟 伸出 3 指：绽放多层节日烟花</li>
            </ul>
          </div>
        </div>
      )}

      {/* Bottom Interactive Dock (with Live Snow Speed Control) */}
      <BottomControlBar
        treeState={treeState}
        onToggleTreeState={handleToggleTreeState}
        snowSettings={snowSettings}
        onSnowSpeedChange={handleSnowSpeedChange}
        onToggleSnowEnabled={handleToggleSnow}
        theme={currentTheme}
        onCycleTheme={handleCycleTheme}
        onLaunchFirework={handleLaunchFirework}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((o) => !o)}
      />

      {/* Collapsible Snowflake & Scene Settings Drawer */}
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        snowSettings={snowSettings}
        onUpdateSnow={updateSnow}
        sceneSettings={sceneSettings}
        onUpdateScene={updateScene}
        greetingSettings={greetingSettings}
        onUpdateGreeting={updateGreeting}
        onCopyShareLink={handleCopyShareLink}
        onResetAll={handleResetAll}
        customPhotoCount={customTextures.length}
        presetPhotoCount={presetTextures.length}
        onUploadPhotos={handleUploadPhotos}
        onClearCustomPhotos={handleClearCustomPhotos}
      />
    </main>
  );
}
