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

function SceneContent({
  treeState,
  theme,
  snowSettings,
  sceneSettings,
  gestureRotationRef,
  fireworks,
  onFinishFirework,
  customTextures,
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

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={18}
        maxDistance={85}
        autoRotate={sceneSettings.autoRotate}
        autoRotateSpeed={sceneSettings.rotateSpeed * (treeState === 'FORMED' ? 1.0 : 0.45)}
        maxPolarAngle={Math.PI * 0.62}
        minPolarAngle={Math.PI * 0.18}
      />

      {/* Starry Winter Night Sky */}
      <Stars radius={95} depth={55} count={4200} factor={3.6} saturation={0.2} fade speed={0.75} />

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

export function ChristmasScene({ onDoubleClickScene, ...props }: ChristmasSceneProps) {
  return (
    <div
      className="relative w-full h-full select-none"
      onDoubleClick={onDoubleClickScene}
    >
      <Canvas
        dpr={[1, 2]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <SceneContent {...props} />
      </Canvas>
    </div>
  );
}
