import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { FireworkBurst, SceneSettings, SnowSettings, ThemePalette, TreeState } from '../../types';
import { ChristmasTree } from './ChristmasTree';
import { SnowfallSystem } from './SnowfallSystem';
import { FireworksSystem } from './FireworksSystem';

interface SceneContentProps {
  treeState: TreeState;
  theme: ThemePalette;
  snowSettings: SnowSettings;
  sceneSettings: SceneSettings;
  gestureRotationRef: React.MutableRefObject<{ vx: number; vy: number }>;
  fireworks: FireworkBurst[];
  onFinishFirework: (id: number) => void;
  customTextures: THREE.Texture[];
  isMobile: boolean;
  greetingVisible: boolean;
}

function AtmosphereBackground({ theme }: { theme: ThemePalette }) {
  const { scene } = useThree();
  const bgColor = useMemo(() => new THREE.Color(theme.bgTop), []);
  const targetBg = useMemo(() => new THREE.Color(theme.bgTop), [theme.bgTop]);
  const fogColor = useMemo(() => new THREE.Color(theme.fogColor), [theme.fogColor]);

  useEffect(() => {
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(theme.fogColor, 0.011);
    return () => {
      scene.fog = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const rate = 1 - Math.exp(-delta * 3.5);
    bgColor.lerp(targetBg, rate);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(fogColor, rate);
    }
  });

  return null;
}

// Automatically adjusts camera distance and screen-space frustum offset (setViewOffset)
// so the tree orbits cleanly around its own center while never overlapping the greeting overlay
function ResponsiveCameraRig({
  controlsRef,
  greetingVisible,
}: {
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
  greetingVisible: boolean;
}) {
  const { camera, size } = useThree();
  const lastModeRef = useRef<string | null>(null);

  const desiredOffsetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const w = Math.max(size.width, 1);
    const h = Math.max(size.height, 1);
    const aspect = w / h;
    const isPortrait = aspect < 0.82;
    const isWideDesktop = w >= 768 && aspect >= 1.0;

    // Apply pixel-accurate asymmetric frustum offset so OrbitControls still pivots around tree center (0,0,0)
    if (greetingVisible && isPortrait) {
      // Shift tree downward by ~10% of screen height so top star & halo clear the top sky greeting completely
      desiredOffsetRef.current = { x: 0, y: -Math.round(h * 0.1), active: true };
      cam.setViewOffset(w, h, 0, desiredOffsetRef.current.y, w, h);
    } else if (greetingVisible && isWideDesktop) {
      // Shift tree to ~66% horizontal screen center so left calligraphy has wide pure-sky breathing room
      desiredOffsetRef.current = { x: -Math.round(w * 0.16), y: 0, active: true };
      cam.setViewOffset(w, h, desiredOffsetRef.current.x, 0, w, h);
    } else {
      desiredOffsetRef.current = { x: 0, y: 0, active: false };
      cam.clearViewOffset();
    }
    cam.updateProjectionMatrix();

    // Update default camera distance only when orientation or greeting mode changes
    const modeKey = `${isPortrait ? 'p' : 'l'}-${isWideDesktop ? 'w' : 'n'}-${greetingVisible}`;
    if (lastModeRef.current !== modeKey) {
      lastModeRef.current = modeKey;
      const targetZ = isPortrait
        ? THREE.MathUtils.clamp((greetingVisible ? 38 : 31) / Math.max(aspect, 0.44), 68, 82)
        : greetingVisible && isWideDesktop
        ? 46
        : 42;
      cam.position.set(0, isPortrait ? 4.2 : 5.2, targetZ);
      cam.updateProjectionMatrix();
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    }

    return () => {
      cam.clearViewOffset();
    };
  }, [camera, controlsRef, size.width, size.height, greetingVisible]);

  // Guard against any internal R3F camera resize reset
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const d = desiredOffsetRef.current;
    if (d.active) {
      if (!cam.view || !cam.view.enabled || cam.view.offsetX !== d.x || cam.view.offsetY !== d.y) {
        cam.setViewOffset(Math.max(size.width, 1), Math.max(size.height, 1), d.x, d.y, Math.max(size.width, 1), Math.max(size.height, 1));
        cam.updateProjectionMatrix();
      }
    }
  });

  return null;
}

function SceneContent({
  treeState,
  theme,
  snowSettings,
  sceneSettings,
  gestureRotationRef,
  fireworks,
  onFinishFirework,
  customTextures,
  isMobile,
  greetingVisible,
}: SceneContentProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const controls = controlsRef.current;
    if (!controls) return;

    const { vx, vy } = gestureRotationRef.current;
    if (Math.abs(vx) > 0.001 || Math.abs(vy) > 0.001) {
      controls.setAzimuthalAngle(controls.getAzimuthalAngle() + vx * delta * 2.2);
      const nextPolar = THREE.MathUtils.clamp(
        controls.getPolarAngle() + vy * delta * 1.1,
        Math.PI * 0.24,
        Math.PI * 0.62
      );
      controls.setPolarAngle(nextPolar);
      controls.update();
    }
  });

  return (
    <>
      <AtmosphereBackground theme={theme} />
      <PerspectiveCamera makeDefault position={[0, 5.5, 42]} fov={46} near={0.5} far={260} />
      <ResponsiveCameraRig controlsRef={controlsRef} greetingVisible={greetingVisible} />

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={isMobile ? 0.72 : 0.85}
        minDistance={isMobile ? 22 : 18}
        maxDistance={isMobile ? 96 : 85}
        autoRotate={sceneSettings.autoRotate}
        autoRotateSpeed={sceneSettings.rotateSpeed * (treeState === 'FORMED' ? 1.0 : 0.45)}
        maxPolarAngle={Math.PI * 0.62}
        minPolarAngle={Math.PI * 0.18}
      />

      {/* Starry Winter Night Sky */}
      <Stars
        radius={95}
        depth={55}
        count={isMobile ? 2200 : 4200}
        factor={3.6}
        saturation={0.2}
        fade
        speed={0.75}
      />

      {/* Warm Festive Lighting */}
      <ambientLight intensity={0.65} color={theme.ambientColor} />
      <hemisphereLight args={[theme.keyLightColor, '#09121e', 0.55]} />
      <pointLight position={[22, 24, 22]} intensity={80} distance={95} color={theme.keyLightColor} />
      <pointLight position={[-24, 10, -20]} intensity={55} distance={90} color={theme.garlandColor} />
      <pointLight position={[0, -14, 14]} intensity={25} distance={60} color="#dcefff" />

      {/* 3D Interactive Christmas Tree */}
      <ChristmasTree
        treeState={treeState}
        theme={theme}
        sceneSettings={sceneSettings}
        customTextures={customTextures}
        isMobile={isMobile}
      />

      {/* Realistic Delicate 3D Snowfall Particle System */}
      <SnowfallSystem settings={snowSettings} treeGlowColor={theme.keyLightColor} />

      {/* Multi-Layer 3D Fireworks */}
      <FireworksSystem bursts={fireworks} onFinishBurst={onFinishFirework} />

      {/* Cinematic Bloom & Soft Vignette */}
      <EffectComposer multisampling={0}>
        <Bloom
          luminanceThreshold={0.78}
          luminanceSmoothing={0.22}
          intensity={sceneSettings.bloomIntensity}
          radius={0.55}
          mipmapBlur
        />
        <Vignette eskil={false} offset={0.18} darkness={0.78} />
      </EffectComposer>
    </>
  );
}

interface ChristmasSceneProps extends SceneContentProps {
  onDoubleClickScene?: () => void;
}

export function ChristmasScene({ onDoubleClickScene, isMobile, ...props }: ChristmasSceneProps) {
  // Touch double-tap detection so mobile Safari/Android users can also double-tap sky for fireworks
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!onDoubleClickScene || e.changedTouches.length !== 1) return;
    const touch = e.changedTouches[0];
    const now = performance.now();
    const dt = now - lastTapRef.current.time;
    const dist = Math.hypot(touch.clientX - lastTapRef.current.x, touch.clientY - lastTapRef.current.y);
    if (dt > 40 && dt < 280 && dist < 28) {
      onDoubleClickScene();
      lastTapRef.current.time = 0;
    } else {
      lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
    }
  };

  return (
    <div
      className="relative w-full h-full select-none touch-none"
      onDoubleClick={onDoubleClickScene}
      onTouchEnd={handleTouchEnd}
    >
      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        gl={{
          antialias: !isMobile,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <SceneContent isMobile={isMobile} {...props} />
      </Canvas>
    </div>
  );
}
