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

// Automatically adjusts camera distance and framing for portrait mobile & desktop left-greeting layout
function ResponsiveCameraRig({
  controlsRef,
  greetingVisible,
}: {
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
  greetingVisible: boolean;
}) {
  const { camera, size } = useThree();
  const lastLayoutKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const orientation: 'portrait' | 'landscape' = aspect < 0.82 ? 'portrait' : 'landscape';
    const wideDesktop = aspect >= 1.15 && size.width >= 768;
    const layoutKey = `${orientation}-${wideDesktop}-${greetingVisible}`;

    if (lastLayoutKeyRef.current !== layoutKey) {
      lastLayoutKeyRef.current = layoutKey;
      const targetZ =
        orientation === 'portrait'
          ? THREE.MathUtils.clamp(32 / Math.max(aspect, 0.42), 52, 70)
          : 44;
      const targetY = orientation === 'portrait' ? 4.4 : 5.2;
      const offsetX = wideDesktop && greetingVisible ? -6.8 : 0;
      const offsetY = orientation === 'portrait' ? (greetingVisible ? -3.4 : -1.4) : 0;

      camera.position.set(offsetX, targetY, targetZ);
      camera.updateProjectionMatrix();
      if (controlsRef.current) {
        controlsRef.current.target.set(offsetX, offsetY, 0);
        controlsRef.current.update();
      }
    }
  }, [camera, controlsRef, size.width, size.height, greetingVisible]);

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
