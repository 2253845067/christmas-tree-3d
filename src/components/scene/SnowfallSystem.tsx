import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SnowSettings } from '../../types';
import { SNOW_TINTS } from '../../config/themes';
import { getSnowflakeAtlasTexture, SNOWFLAKE_MATERIALS } from '../../utils/snowflakeTextures';

const MAX_SNOW_COUNT = 4000;
const BOUNDS = {
  width: 96,
  height: 58,
  depth: 96,
  topY: 33,
  bottomY: -25,
};

const snowVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uSizeScale;
  uniform float uTime;
  uniform float uTopY;
  uniform float uBottomY;
  uniform vec3 uPrimaryTint;
  uniform vec3 uSecondaryTint;
  uniform vec3 uTreeGlowColor;

  attribute float aSize;
  attribute float aAngle;
  attribute float aAtlas;
  attribute float aAlpha;
  attribute float aShimmer;
  attribute float aColorMix;

  varying float vAngle;
  varying float vAtlas;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(-mvPosition.z, 2.0);

    // Subtle distance-based size attenuation with gentle foreground clamping
    float pointSize = aSize * uSizeScale * uPixelRatio * (275.0 / dist);
    gl_PointSize = clamp(pointSize, 2.0, 76.0 * uPixelRatio);

    // Soft vertical fade at sky entry & ground dissolution
    float topFade = smoothstep(uTopY, uTopY - 7.0, position.y);
    float bottomFade = smoothstep(uBottomY, uBottomY + 6.5, position.y);

    // Near-camera soft fade so huge foreground flakes melt gently instead of popping
    float nearFade = smoothstep(3.5, 11.0, dist);
    // Far atmospheric haze fade
    float farFade = 1.0 - smoothstep(68.0, 118.0, dist);

    // Delicate crystalline glint as snowflakes tumble in light
    float glint = 0.84 + 0.16 * sin(uTime * 2.6 + aShimmer * 6.28318);

    // Subtle warm light catch when drifting close to the glowing tree
    float distToTree = length(position - vec3(0.0, -2.0, 0.0));
    float treeWarmth = (1.0 - smoothstep(4.0, 22.0, distToTree)) * 0.34;

    vec3 baseCol = mix(uPrimaryTint, uSecondaryTint, aColorMix);
    vColor = mix(baseCol, uTreeGlowColor * 1.15, treeWarmth) * (0.94 + 0.14 * glint);

    vAngle = aAngle;
    vAtlas = aAtlas;
    vAlpha = aAlpha * topFade * bottomFade * nearFade * farFade * glint;

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const snowFragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uOpacity;

  varying float vAngle;
  varying float vAtlas;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float c = cos(vAngle);
    float s = sin(vAngle);
    vec2 rotated = vec2(
      centered.x * c - centered.y * s,
      centered.x * s + centered.y * c
    ) + vec2(0.5);

    // Discard pixels outside rotated sprite bounds to prevent atlas bleed
    if (rotated.x < 0.02 || rotated.x > 0.98 || rotated.y < 0.02 || rotated.y > 0.98) {
      discard;
    }

    float idx = floor(vAtlas + 0.5);
    float col = mod(idx, 2.0);
    float row = floor(idx / 2.0);
    vec2 atlasUv = (rotated + vec2(col, row)) * 0.5;

    vec4 tex = texture2D(uAtlas, atlasUv);
    float alpha = tex.a * vAlpha * uOpacity;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(vColor * tex.rgb, alpha);
  }
`;

interface SnowfallSystemProps {
  settings: SnowSettings;
  treeGlowColor: string;
}

export function SnowfallSystem({ settings, treeGlowColor }: SnowfallSystemProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const settingsRef = useRef<SnowSettings>(settings);
  settingsRef.current = settings;

  const atlasTexture = useMemo(
    () => getSnowflakeAtlasTexture(settings.material),
    [settings.material]
  );

  const materialMeta = useMemo(
    () => SNOWFLAKE_MATERIALS.find((m) => m.id === settings.material) ?? SNOWFLAKE_MATERIALS[0],
    [settings.material]
  );

  // Pre-allocate full particle buffer + per-particle aerodynamic properties
  const { geometry, physics } = useMemo(() => {
    const positions = new Float32Array(MAX_SNOW_COUNT * 3);
    const sizes = new Float32Array(MAX_SNOW_COUNT);
    const angles = new Float32Array(MAX_SNOW_COUNT);
    const atlas = new Float32Array(MAX_SNOW_COUNT);
    const alphas = new Float32Array(MAX_SNOW_COUNT);
    const shimmers = new Float32Array(MAX_SNOW_COUNT);
    const colorMix = new Float32Array(MAX_SNOW_COUNT);

    // Per-particle aerodynamic traits
    const fallRates = new Float32Array(MAX_SNOW_COUNT);
    const swayAmps = new Float32Array(MAX_SNOW_COUNT);
    const swayFreqs = new Float32Array(MAX_SNOW_COUNT);
    const phases = new Float32Array(MAX_SNOW_COUNT);
    const spinRates = new Float32Array(MAX_SNOW_COUNT);
    const windDrifts = new Float32Array(MAX_SNOW_COUNT);

    for (let i = 0; i < MAX_SNOW_COUNT; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * BOUNDS.width;
      positions[i3 + 1] = BOUNDS.bottomY + Math.random() * BOUNDS.height;
      positions[i3 + 2] = (Math.random() - 0.5) * BOUNDS.depth;

      // 3 natural depth / size strata: macro near flakes, mid crystal flakes, distant winter mist
      const stratum = Math.random();
      if (stratum < 0.14) {
        // Large delicate foreground flakes
        sizes[i] = 1.45 + Math.random() * 0.9;
        fallRates[i] = 2.0 + Math.random() * 1.15;
        alphas[i] = 0.7 + Math.random() * 0.25;
        swayAmps[i] = 1.15 + Math.random() * 0.9;
      } else if (stratum < 0.72) {
        // Crisp mid-air snowflakes
        sizes[i] = 0.78 + Math.random() * 0.68;
        fallRates[i] = 2.6 + Math.random() * 1.65;
        alphas[i] = 0.72 + Math.random() * 0.28;
        swayAmps[i] = 0.75 + Math.random() * 0.85;
      } else {
        // Fine distant winter snow dust
        sizes[i] = 0.36 + Math.random() * 0.4;
        fallRates[i] = 1.65 + Math.random() * 1.2;
        alphas[i] = 0.45 + Math.random() * 0.35;
        swayAmps[i] = 0.45 + Math.random() * 0.55;
      }

      angles[i] = Math.random() * Math.PI * 2;
      atlas[i] = Math.floor(Math.random() * 4);
      shimmers[i] = Math.random();
      colorMix[i] = Math.random();

      swayFreqs[i] = 0.55 + Math.random() * 1.25;
      phases[i] = Math.random() * Math.PI * 2;
      spinRates[i] = (Math.random() - 0.5) * 1.5;
      windDrifts[i] = 0.65 + Math.random() * 0.75;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const angleAttr = new THREE.BufferAttribute(angles, 1);
    angleAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('position', posAttr);
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAngle', angleAttr);
    geo.setAttribute('aAtlas', new THREE.BufferAttribute(atlas, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aShimmer', new THREE.BufferAttribute(shimmers, 1));
    geo.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));

    return {
      geometry: geo,
      physics: {
        positions,
        angles,
        fallRates,
        swayAmps,
        swayFreqs,
        phases,
        spinRates,
        windDrifts,
      },
    };
  }, []);

  const shaderMaterial = useMemo(() => {
    const tintCfg = SNOW_TINTS[settings.tint];
    return new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlasTexture },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uSizeScale: { value: settings.size * materialMeta.baseScale },
        uOpacity: { value: settings.opacity },
        uTime: { value: 0 },
        uTopY: { value: BOUNDS.topY },
        uBottomY: { value: BOUNDS.bottomY },
        uPrimaryTint: { value: new THREE.Color(tintCfg.color) },
        uSecondaryTint: { value: new THREE.Color(tintCfg.secondary) },
        uTreeGlowColor: { value: new THREE.Color(treeGlowColor) },
      },
      vertexShader: snowVertexShader,
      fragmentShader: snowFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update texture & uniform configs instantaneously when settings change
  useEffect(() => {
    shaderMaterial.uniforms.uAtlas.value = atlasTexture;
  }, [atlasTexture, shaderMaterial]);

  useEffect(() => {
    const tintCfg = SNOW_TINTS[settings.tint];
    shaderMaterial.uniforms.uSizeScale.value = settings.size * materialMeta.baseScale;
    shaderMaterial.uniforms.uOpacity.value = settings.opacity;
    shaderMaterial.uniforms.uPrimaryTint.value.set(tintCfg.color);
    shaderMaterial.uniforms.uSecondaryTint.value.set(tintCfg.secondary);
  }, [settings.size, settings.opacity, settings.tint, materialMeta.baseScale, shaderMaterial]);

  useEffect(() => {
    shaderMaterial.uniforms.uTreeGlowColor.value.set(treeGlowColor);
  }, [treeGlowColor, shaderMaterial]);

  useEffect(() => {
    const count = Math.min(MAX_SNOW_COUNT, Math.max(0, Math.floor(settings.count)));
    geometry.setDrawRange(0, settings.enabled ? count : 0);
  }, [settings.count, settings.enabled, geometry]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      shaderMaterial.dispose();
    };
  }, [geometry, shaderMaterial]);

  // Cumulative simulation clock so changing speed NEVER jumps particle positions
  const simTimeRef = useRef(0);
  const smoothedSpeedRef = useRef(settings.speed);

  useFrame((state, rawDelta) => {
    const s = settingsRef.current;
    if (!s.enabled) return;

    const delta = Math.min(rawDelta, 0.05);
    shaderMaterial.uniforms.uTime.value = state.clock.elapsedTime;

    // Ultra-responsive smoothing (~95% settled in 120ms) for silky slider feel
    smoothedSpeedRef.current = THREE.MathUtils.lerp(
      smoothedSpeedRef.current,
      s.speed,
      1 - Math.exp(-delta * 18)
    );
    const speed = smoothedSpeedRef.current;
    const motionFactor = Math.max(0, speed);
    const flutterTimeStep = delta * (0.25 + motionFactor * 0.85);
    simTimeRef.current += flutterTimeStep;
    const t = simTimeRef.current;

    const count = Math.min(MAX_SNOW_COUNT, Math.floor(s.count));
    const { positions, angles, fallRates, swayAmps, swayFreqs, phases, spinRates, windDrifts } =
      physics;

    const halfW = BOUNDS.width * 0.5;
    const halfD = BOUNDS.depth * 0.5;
    const windBase = s.wind * 2.8;
    const turb = s.turbulence;
    const spinMul = materialMeta.spinFactor * (0.2 + motionFactor * 0.9);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      let x = positions[i3];
      let y = positions[i3 + 1];
      let z = positions[i3 + 2];

      const phase = phases[i];
      const freq = swayFreqs[i];
      const amp = swayAmps[i];

      // Spatial wind gust field (varying smoothly with altitude and depth)
      const gust =
        Math.sin(t * 0.42 + y * 0.09 + z * 0.04) * 0.55 +
        Math.cos(t * 0.85 - x * 0.06) * 0.35;

      // Vertical aerodynamic fall (slight rhythmic updraft flutter like real snowflakes)
      const verticalFlutter = 1.0 + Math.sin(t * freq * 1.4 + phase) * 0.16 * turb;
      const vy = fallRates[i] * motionFactor * verticalFlutter;
      y -= vy * delta;

      // Horizontal fluttering drift + wind + gentle swirling eddies
      const driftScale = 0.25 + motionFactor * 0.75;
      const vx =
        windBase * windDrifts[i] * (1.0 + gust * 0.45 * turb) * driftScale +
        Math.sin(t * freq + phase) * amp * turb * driftScale;
      const vz =
        Math.cos(t * freq * 0.82 + phase * 1.3) * amp * turb * driftScale +
        gust * 0.75 * turb * driftScale;

      x += vx * delta;
      z += vz * delta;

      // Seamless boundary wrap-around
      if (y < BOUNDS.bottomY) {
        y = BOUNDS.topY - Math.random() * 2.5;
        x = (Math.random() - 0.5) * BOUNDS.width;
        z = (Math.random() - 0.5) * BOUNDS.depth;
      }
      if (x > halfW) x -= BOUNDS.width;
      else if (x < -halfW) x += BOUNDS.width;
      if (z > halfD) z -= BOUNDS.depth;
      else if (z < -halfD) z += BOUNDS.depth;

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      // Natural aerodynamic tumbling spin
      angles[i] += spinRates[i] * spinMul * delta;
    }

    (geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (geometry.attributes.aAngle as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      material={shaderMaterial}
      frustumCulled={false}
    />
  );
}
