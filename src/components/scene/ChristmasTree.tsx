import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { SceneSettings, ThemePalette, TreeState } from '../../types';
import { TREE_CONFIG } from '../../config/themes';
import { getDefaultPolaroidTextures } from '../../utils/polaroidTextures';

// --- Foliage Particle Shader (Phyllotaxis Tiered Pine + Chaos Morph + Twinkle) ---
const foliageVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uTipColor;

  attribute vec3 aTargetPos;
  attribute float aRandom;
  attribute float aTierColor;
  attribute float aIsTip;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  float cubicInOut(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
  }

  void main() {
    float t = cubicInOut(clamp(uProgress, 0.0, 1.0));

    // Gentle breeze sway when assembled, cosmic drift when dispersed
    vec3 breeze = vec3(
      sin(uTime * 1.15 + aTargetPos.y * 0.4 + aRandom * 6.28),
      cos(uTime * 0.9 + aTargetPos.x * 0.35),
      sin(uTime * 1.05 + aTargetPos.z * 0.4 + aRandom * 3.14)
    ) * mix(0.32, 0.12, t);

    // Subtle swirl arc during transition
    float arc = sin(t * 3.14159265);
    float swirlAngle = arc * (1.2 + aRandom * 0.8);
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec3 mixedPos = mix(position, aTargetPos, t);
    vec3 swirledPos = vec3(
      mixedPos.x * cs - mixedPos.z * sn,
      mixedPos.y + arc * (aRandom - 0.5) * 3.2,
      mixedPos.x * sn + mixedPos.z * cs
    ) + breeze;

    vec4 mvPosition = modelViewMatrix * vec4(swirledPos, 1.0);
    float dist = max(-mvPosition.z, 1.0);

    float baseSize = mix(1.05, 1.85, aIsTip) * (0.7 + aRandom * 0.85);
    gl_PointSize = clamp(baseSize * uPixelRatio * (190.0 / dist), 1.8, 22.0 * uPixelRatio);

    // Multi-frequency organic twinkle
    float tw1 = sin(uTime * 3.2 + aRandom * 28.0) * 0.5 + 0.5;
    float tw2 = sin(uTime * 5.4 + aTierColor * 19.0) * 0.5 + 0.5;
    vTwinkle = mix(0.7, 1.35, (tw1 * 0.6 + tw2 * 0.4));

    vec3 bodyColor = mix(uPrimaryColor, uSecondaryColor, aTierColor);
    vec3 col = mix(bodyColor, uTipColor, aIsTip);
    vColor = mix(col * 0.62, col * 0.96, t);
    vAlpha = mix(0.24, 0.56, aIsTip);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const foliageFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;

    // Soft glowing needle core + halo balanced for additive depth
    float halo = pow(1.0 - smoothstep(0.05, 0.5, d), 1.35);
    float core = 1.0 - smoothstep(0.0, 0.22, d);

    vec3 finalCol = vColor * vTwinkle + vec3(1.0, 0.98, 0.92) * core * 0.16;
    gl_FragColor = vec4(finalCol, halo * vAlpha);
  }
`;

// Helper: Generate tiered Phyllotaxis pine tree coordinates
function samplePhyllotaxisTree(index: number, total: number, height: number, maxRadius: number) {
  const GOLDEN_ANGLE = 2.399963229728653;
  const TIERS = 13;

  // Concentrate slightly more foliage toward the lush lower/middle tiers
  const rawU = index / total;
  const yNorm = Math.pow(rawU, 0.82);
  const tierPos = yNorm * TIERS;
  const tierIndex = Math.floor(tierPos);
  const tierFrac = tierPos - tierIndex;

  // Tiered scalloped profile: each bough flares out then tucks slightly under the tier above
  const coneProfile = Math.pow(1 - yNorm, 0.92);
  const tierFlare = 0.74 + 0.34 * Math.pow(1 - tierFrac, 0.7);
  const layerRadius = Math.max(0.18, maxRadius * coneProfile * tierFlare);

  const angle = index * GOLDEN_ANGLE + (Math.random() - 0.5) * 0.12;
  // Bias particles slightly outward for crisp branch silhouette while retaining inner volume
  const radialBias = Math.pow(Math.random(), 0.42);
  const r = layerRadius * radialBias;

  // Natural pine branch droop
  const droop = r * 0.26 * (1 - yNorm * 0.45);
  const y = -height * 0.5 + yNorm * height - droop + (Math.random() - 0.5) * 0.42;

  const isTip = radialBias > 0.84 && Math.random() > 0.32 ? 1.0 : 0.0;
  return {
    x: Math.cos(angle) * r,
    y,
    z: Math.sin(angle) * r,
    tierColor: Math.min(1, radialBias * 0.75 + yNorm * 0.35),
    isTip,
  };
}

function sampleChaosSphere(radius: number): [number, number, number] {
  const u = Math.random();
  const v = Math.random();
  const theta = u * 2.0 * Math.PI;
  const phi = Math.acos(2.0 * v - 1.0);
  const r = radius * Math.cbrt(Math.random());
  return [
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi),
  ];
}

// --- Foliage Component ---
function FoliageParticles({
  state,
  theme,
  count,
}: {
  state: TreeState;
  theme: ThemePalette;
  count: number;
}) {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const randoms = new Float32Array(count);
    const tierColors = new Float32Array(count);
    const isTips = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const [cx, cy, cz] = sampleChaosSphere(28);
      positions[i3] = cx;
      positions[i3 + 1] = cy;
      positions[i3 + 2] = cz;

      const pt = samplePhyllotaxisTree(i, count, TREE_CONFIG.height, TREE_CONFIG.radius);
      targetPositions[i3] = pt.x;
      targetPositions[i3 + 1] = pt.y;
      targetPositions[i3 + 2] = pt.z;

      randoms[i] = Math.random();
      tierColors[i] = pt.tierColor;
      isTips[i] = pt.isTip;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geo.setAttribute('aTierColor', new THREE.BufferAttribute(tierColors, 1));
    geo.setAttribute('aIsTip', new THREE.BufferAttribute(isTips, 1));
    return geo;
  }, [count]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 1 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uPrimaryColor: { value: new THREE.Color(theme.foliagePrimary) },
        uSecondaryColor: { value: new THREE.Color(theme.foliageSecondary) },
        uTipColor: { value: new THREE.Color(theme.foliageTip) },
      },
      vertexShader: foliageVertexShader,
      fragmentShader: foliageFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const targetColors = useMemo(
    () => ({
      primary: new THREE.Color(theme.foliagePrimary),
      secondary: new THREE.Color(theme.foliageSecondary),
      tip: new THREE.Color(theme.foliageTip),
    }),
    [theme.foliagePrimary, theme.foliageSecondary, theme.foliageTip]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((rootState, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    material.uniforms.uTime.value = rootState.clock.elapsedTime;

    const targetProg = state === 'FORMED' ? 1 : 0;
    material.uniforms.uProgress.value = THREE.MathUtils.damp(
      material.uniforms.uProgress.value,
      targetProg,
      2.2,
      delta
    );

    const colorRate = 1 - Math.exp(-delta * 4.5);
    material.uniforms.uPrimaryColor.value.lerp(targetColors.primary, colorRate);
    material.uniforms.uSecondaryColor.value.lerp(targetColors.secondary, colorRate);
    material.uniforms.uTipColor.value.lerp(targetColors.tip, colorRate);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

// --- Luminous Spiral Ribbon Garland ---
function RibbonGarland({ state, theme }: { state: TreeState; theme: ThemePalette }) {
  const count = 950;

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const randoms = new Float32Array(count);
    const tierColors = new Float32Array(count);
    const isTips = new Float32Array(count);

    const turns = 5.5;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const u = i / count;
      const [cx, cy, cz] = sampleChaosSphere(32);
      positions[i3] = cx;
      positions[i3 + 1] = cy;
      positions[i3 + 2] = cz;

      const angle = u * Math.PI * 2 * turns;
      const y = -TREE_CONFIG.height * 0.46 + u * (TREE_CONFIG.height * 0.92);
      const r = (TREE_CONFIG.radius * (1 - u * 0.94) + 0.55) * (0.98 + Math.sin(u * 40) * 0.02);
      const ribbonWidth = (Math.random() - 0.5) * 0.45;

      targetPositions[i3] = Math.cos(angle) * r;
      targetPositions[i3 + 1] = y + ribbonWidth;
      targetPositions[i3 + 2] = Math.sin(angle) * r;

      randoms[i] = Math.random();
      tierColors[i] = u;
      isTips[i] = 1.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geo.setAttribute('aTierColor', new THREE.BufferAttribute(tierColors, 1));
    geo.setAttribute('aIsTip', new THREE.BufferAttribute(isTips, 1));
    return geo;
  }, [count]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 1 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uPrimaryColor: { value: new THREE.Color(theme.garlandColor) },
        uSecondaryColor: { value: new THREE.Color(theme.starColor) },
        uTipColor: { value: new THREE.Color(theme.garlandColor) },
      },
      vertexShader: foliageVertexShader,
      fragmentShader: foliageFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const targetCol = useMemo(() => new THREE.Color(theme.garlandColor), [theme.garlandColor]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((rootState, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    material.uniforms.uTime.value = rootState.clock.elapsedTime * 1.4;
    const targetProg = state === 'FORMED' ? 1 : 0;
    material.uniforms.uProgress.value = THREE.MathUtils.damp(
      material.uniforms.uProgress.value,
      targetProg,
      2.0,
      delta
    );
    const rate = 1 - Math.exp(-delta * 5);
    material.uniforms.uTipColor.value.lerp(targetCol, rate);
    material.uniforms.uPrimaryColor.value.lerp(targetCol, rate);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

// --- Instanced Metallic Ornaments & Gifts ---
function ChristmasOrnaments({ state, theme }: { state: TreeState; theme: ThemePalette }) {
  const baublesRef = useRef<THREE.InstancedMesh>(null);
  const giftsRef = useRef<THREE.InstancedMesh>(null);
  const baubleCount = 110;
  const giftCount = 34;

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const baubleData = useMemo(() => {
    return Array.from({ length: baubleCount }, (_, i) => {
      const [cx, cy, cz] = sampleChaosSphere(34);
      const u = 0.08 + (i / baubleCount) * 0.84;
      const y = -TREE_CONFIG.height * 0.5 + u * TREE_CONFIG.height;
      const r = TREE_CONFIG.radius * Math.pow(1 - u, 0.92) * (0.86 + Math.random() * 0.16) + 0.25;
      const theta = i * 2.39996 + Math.random() * 0.4;
      const targetPos = new THREE.Vector3(Math.cos(theta) * r, y - r * 0.22, Math.sin(theta) * r);
      const chaosPos = new THREE.Vector3(cx, cy, cz);
      return {
        chaosPos,
        targetPos,
        currentPos: targetPos.clone(),
        scale: 0.3 + Math.random() * 0.34,
        colorIdx: i % 5,
        speed: 1.4 + Math.random() * 1.2,
      };
    });
  }, []);

  const giftData = useMemo(() => {
    return Array.from({ length: giftCount }, (_, i) => {
      const [cx, cy, cz] = sampleChaosSphere(32);
      const isBaseGift = i < 14;
      let targetPos: THREE.Vector3;
      let scale: number;
      if (isBaseGift) {
        const angle = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const r = 3.2 + Math.random() * 5.8;
        scale = 0.95 + Math.random() * 0.65;
        targetPos = new THREE.Vector3(
          Math.cos(angle) * r,
          -TREE_CONFIG.height * 0.5 - 2.3 + scale * 0.4,
          Math.sin(angle) * r
        );
      } else {
        const u = 0.1 + Math.random() * 0.65;
        const y = -TREE_CONFIG.height * 0.5 + u * TREE_CONFIG.height;
        const r = TREE_CONFIG.radius * (1 - u) * 0.95 + 0.35;
        const theta = Math.random() * Math.PI * 2;
        scale = 0.48 + Math.random() * 0.32;
        targetPos = new THREE.Vector3(Math.cos(theta) * r, y - r * 0.2, Math.sin(theta) * r);
      }
      return {
        chaosPos: new THREE.Vector3(cx, cy, cz),
        targetPos,
        currentPos: targetPos.clone(),
        scale,
        rotY: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 1.4,
        colorIdx: i % 5,
        isBaseGift,
      };
    });
  }, []);

  // Update instance colors when theme changes
  useEffect(() => {
    if (baublesRef.current) {
      baubleData.forEach((b, i) => {
        colorObj.set(theme.ornamentColors[b.colorIdx % theme.ornamentColors.length]);
        baublesRef.current!.setColorAt(i, colorObj);
      });
      if (baublesRef.current.instanceColor) baublesRef.current.instanceColor.needsUpdate = true;
    }
    if (giftsRef.current) {
      giftData.forEach((g, i) => {
        colorObj.set(theme.ornamentColors[g.colorIdx % theme.ornamentColors.length]);
        giftsRef.current!.setColorAt(i, colorObj);
      });
      if (giftsRef.current.instanceColor) giftsRef.current.instanceColor.needsUpdate = true;
    }
  }, [theme.ornamentColors, baubleData, giftData, colorObj]);

  useFrame((rootState, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const isFormed = state === 'FORMED';
    const time = rootState.clock.elapsedTime;

    if (baublesRef.current) {
      for (let i = 0; i < baubleCount; i++) {
        const d = baubleData[i];
        const target = isFormed ? d.targetPos : d.chaosPos;
        d.currentPos.lerp(target, 1 - Math.exp(-delta * (isFormed ? 2.4 : 1.5)));
        dummy.position.copy(d.currentPos);
        dummy.rotation.set(time * 0.25 + i, time * 0.35 + i, 0);
        dummy.scale.setScalar(d.scale);
        dummy.updateMatrix();
        baublesRef.current.setMatrixAt(i, dummy.matrix);
      }
      baublesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (giftsRef.current) {
      for (let i = 0; i < giftCount; i++) {
        const d = giftData[i];
        const target = isFormed ? d.targetPos : d.chaosPos;
        d.currentPos.lerp(target, 1 - Math.exp(-delta * (isFormed ? 2.2 : 1.4)));
        dummy.position.copy(d.currentPos);
        if (isFormed && d.isBaseGift) {
          dummy.rotation.set(0, d.rotY, 0);
        } else {
          dummy.rotation.set(time * d.rotSpeed * 0.4, d.rotY + time * d.rotSpeed, 0);
        }
        dummy.scale.set(d.scale, d.scale * 0.86, d.scale);
        dummy.updateMatrix();
        giftsRef.current.setMatrixAt(i, dummy.matrix);
      }
      giftsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={baublesRef} args={[undefined, undefined, baubleCount]}>
        <sphereGeometry args={[1, 20, 20]} />
        <meshStandardMaterial
          roughness={0.16}
          metalness={0.82}
          emissive="#ffffff"
          emissiveIntensity={0.08}
        />
      </instancedMesh>
      <instancedMesh ref={giftsRef} args={[undefined, undefined, giftCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.35} metalness={0.35} />
      </instancedMesh>
    </group>
  );
}

// --- Twinkling Instanced Fairy Lights ---
function FairyLights({ state, theme }: { state: TreeState; theme: ThemePalette }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = TREE_CONFIG.lightCount;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const data = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const [cx, cy, cz] = sampleChaosSphere(34);
      const u = 0.04 + (i / count) * 0.92;
      const y = -TREE_CONFIG.height * 0.5 + u * TREE_CONFIG.height;
      const r = TREE_CONFIG.radius * Math.pow(1 - u, 0.92) * 1.03 + 0.35;
      const theta = i * 2.39996 * 1.618 + Math.random() * 0.25;
      const targetPos = new THREE.Vector3(Math.cos(theta) * r, y - r * 0.22, Math.sin(theta) * r);
      return {
        chaosPos: new THREE.Vector3(cx, cy, cz),
        targetPos,
        currentPos: targetPos.clone(),
        phase: Math.random() * Math.PI * 2,
        speed: 1.8 + Math.random() * 3.2,
        colorIdx: i % 5,
      };
    });
  }, [count]);

  useFrame((rootState, rawDelta) => {
    if (!meshRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const isFormed = state === 'FORMED';
    const time = rootState.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const d = data[i];
      const target = isFormed ? d.targetPos : d.chaosPos;
      d.currentPos.lerp(target, 1 - Math.exp(-delta * (isFormed ? 2.6 : 1.7)));

      const pulse = 0.55 + 0.45 * Math.sin(time * d.speed + d.phase);
      const scale = (isFormed ? 0.14 : 0.11) * (0.75 + pulse * 0.65);

      dummy.position.copy(d.currentPos);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);

      const hex = theme.lightColors[d.colorIdx % theme.lightColors.length];
      colorObj.set(hex).multiplyScalar(isFormed ? 1.5 + pulse * 1.8 : 0.8 + pulse * 0.7);
      meshRef.current.setColorAt(i, colorObj);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

// --- Double-Sided Floating Polaroid Gallery ---
function PolaroidGallery({
  state,
  customTextures,
}: {
  state: TreeState;
  customTextures: THREE.Texture[];
}) {
  const defaultTextures = useMemo(() => getDefaultPolaroidTextures(), []);
  const textures = customTextures.length > 0 ? customTextures : defaultTextures;
  const count = TREE_CONFIG.polaroidCount;
  const groupRef = useRef<THREE.Group>(null);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const borderGeo = useMemo(() => new THREE.PlaneGeometry(1.26, 1.54), []);
  const photoGeo = useMemo(() => new THREE.PlaneGeometry(1.06, 1.06), []);

  useEffect(() => {
    return () => {
      borderGeo.dispose();
      photoGeo.dispose();
    };
  }, [borderGeo, photoGeo]);

  const data = useMemo(() => {
    const borders = ['#fffdf7', '#fdf3dc', '#f2f7ff', '#fff0f3', '#f4fff8'];
    return Array.from({ length: count }, (_, i) => {
      const [cx, cy, cz] = sampleChaosSphere(36);
      const u = 0.12 + (i / count) * 0.76;
      const y = -TREE_CONFIG.height * 0.5 + u * TREE_CONFIG.height;
      const r = TREE_CONFIG.radius * Math.pow(1 - u, 0.9) + 1.05;
      const theta = i * 2.39996 + 0.5;
      const targetPos = new THREE.Vector3(Math.cos(theta) * r, y - r * 0.18, Math.sin(theta) * r);
      return {
        chaosPos: new THREE.Vector3(cx, cy, cz),
        targetPos,
        currentPos: targetPos.clone(),
        scale: 0.95 + (i % 4 === 0 ? 0.35 : Math.random() * 0.25),
        borderColor: borders[i % borders.length],
        wobbleOffset: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.7 + Math.random() * 0.5,
        rotSpeed: {
          x: (Math.random() - 0.5) * 0.8,
          y: (Math.random() - 0.5) * 0.8,
          z: (Math.random() - 0.5) * 0.5,
        },
      };
    });
  }, [count]);

  useFrame((rootState, rawDelta) => {
    if (!groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const isFormed = state === 'FORMED';
    const time = rootState.clock.elapsedTime;

    groupRef.current.children.forEach((child, i) => {
      const d = data[i];
      const target = isFormed ? d.targetPos : d.chaosPos;
      d.currentPos.lerp(target, 1 - Math.exp(-delta * (isFormed ? 2.1 : 1.35)));
      child.position.copy(d.currentPos);

      if (isFormed) {
        lookTarget.set(child.position.x * 2, child.position.y + 0.4, child.position.z * 2);
        child.lookAt(lookTarget);
        child.rotation.z += Math.sin(time * d.wobbleSpeed + d.wobbleOffset) * 0.055;
        child.rotation.x += Math.cos(time * d.wobbleSpeed * 0.8 + d.wobbleOffset) * 0.035;
      } else {
        child.rotation.x += delta * d.rotSpeed.x;
        child.rotation.y += delta * d.rotSpeed.y;
        child.rotation.z += delta * d.rotSpeed.z;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {data.map((d, i) => {
        const tex = textures[i % textures.length];
        return (
          <group key={i} scale={d.scale}>
            {/* Front */}
            <group position={[0, 0, 0.015]}>
              <mesh geometry={photoGeo} position={[0, 0.08, 0]}>
                <meshStandardMaterial
                  map={tex}
                  roughness={0.45}
                  metalness={0.05}
                  emissive="#ffffff"
                  emissiveMap={tex}
                  emissiveIntensity={0.45}
                />
              </mesh>
              <mesh geometry={borderGeo} position={[0, -0.05, -0.01]}>
                <meshStandardMaterial color={d.borderColor} roughness={0.85} />
              </mesh>
            </group>
            {/* Back */}
            <group position={[0, 0, -0.015]} rotation={[0, Math.PI, 0]}>
              <mesh geometry={photoGeo} position={[0, 0.08, 0]}>
                <meshStandardMaterial
                  map={tex}
                  roughness={0.45}
                  metalness={0.05}
                  emissive="#ffffff"
                  emissiveMap={tex}
                  emissiveIntensity={0.45}
                />
              </mesh>
              <mesh geometry={borderGeo} position={[0, -0.05, -0.01]}>
                <meshStandardMaterial color={d.borderColor} roughness={0.85} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

// --- Sculpted 3D Glowing Top Star + Halo ---
function TopStar({ state, theme }: { state: TreeState; theme: ThemePalette }) {
  const groupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const targetScaleVec = useMemo(() => new THREE.Vector3(), []);

  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const outerR = 1.45;
    const innerR = 0.62;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.1,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  const haloTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.22, 'rgba(255, 236, 160, 0.72)');
    grad.addColorStop(0.55, 'rgba(255, 210, 100, 0.2)');
    grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle 4-point cross flare
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, -116);
      ctx.lineTo(4, -6);
      ctx.lineTo(0, 0);
      ctx.lineTo(-4, -6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      haloTexture.dispose();
    };
  }, [starGeometry, haloTexture]);

  useFrame((rootState, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = rootState.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.55;
      const targetS = state === 'FORMED' ? 1 : 0.001;
      targetScaleVec.set(targetS, targetS, targetS);
      groupRef.current.scale.lerp(targetScaleVec, 1 - Math.exp(-delta * 4.5));
    }
    if (haloRef.current) {
      const pulse = 7.4 + Math.sin(t * 2.8) * 1.1;
      haloRef.current.scale.set(pulse, pulse, 1);
    }
  });

  return (
    <group ref={groupRef} position={[0, TREE_CONFIG.height * 0.5 + 1.35, 0]}>
      <Float speed={2.2} rotationIntensity={0.18} floatIntensity={0.25}>
        <mesh geometry={starGeometry}>
          <meshStandardMaterial
            color={theme.starColor}
            emissive={theme.starColor}
            emissiveIntensity={1.9}
            roughness={0.12}
            metalness={0.95}
            toneMapped={false}
          />
        </mesh>
        <sprite ref={haloRef} scale={[7.5, 7.5, 1]}>
          <spriteMaterial
            map={haloTexture}
            color={theme.starColor}
            transparent
            opacity={0.78}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </Float>
    </group>
  );
}

// --- Warm Tree Trunk & Snowy Icy Stage ---
function TreeBase({
  state,
  theme,
  showGroundGlow,
}: {
  state: TreeState;
  theme: ThemePalette;
  showGroundGlow: boolean;
}) {
  const trunkRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const groundTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(256, 256, 8, 256, 256, 256);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    grad.addColorStop(0.28, 'rgba(220, 238, 255, 0.22)');
    grad.addColorStop(0.6, 'rgba(180, 210, 240, 0.06)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle concentric ice ripple
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, 128, 0, Math.PI * 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => groundTexture.dispose();
  }, [groundTexture]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const target = state === 'FORMED' ? 1 : 0.001;
    if (trunkRef.current) {
      trunkRef.current.scale.y = THREE.MathUtils.damp(trunkRef.current.scale.y, target, 4, delta);
      trunkRef.current.scale.x = THREE.MathUtils.damp(trunkRef.current.scale.x, target, 4, delta);
      trunkRef.current.scale.z = THREE.MathUtils.damp(trunkRef.current.scale.z, target, 4, delta);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.08;
    }
  });

  return (
    <group>
      {/* Sculpted Warm Trunk */}
      <mesh ref={trunkRef} position={[0, -TREE_CONFIG.height * 0.5 - 1.25, 0]}>
        <cylinderGeometry args={[0.75, 1.35, 3.6, 16]} />
        <meshStandardMaterial color="#4e2c18" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Luminous Snowy Ground Halo */}
      {showGroundGlow && (
        <mesh
          ref={ringRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -TREE_CONFIG.height * 0.5 - 2.6, 0]}
        >
          <planeGeometry args={[38, 38]} />
          <meshBasicMaterial
            map={groundTexture}
            color={theme.keyLightColor}
            transparent
            opacity={state === 'FORMED' ? 0.82 : 0.25}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

interface ChristmasTreeProps {
  treeState: TreeState;
  theme: ThemePalette;
  sceneSettings: SceneSettings;
  customTextures: THREE.Texture[];
  isMobile: boolean;
}

export function ChristmasTree({
  treeState,
  theme,
  sceneSettings,
  customTextures,
  isMobile,
}: ChristmasTreeProps) {
  const foliageCount = isMobile ? 10500 : TREE_CONFIG.foliageCount;

  return (
    <group position={[0, isMobile ? -0.4 : -1.2, 0]}>
      <FoliageParticles state={treeState} theme={theme} count={foliageCount} />
      {sceneSettings.showGarland && <RibbonGarland state={treeState} theme={theme} />}
      {sceneSettings.showOrnaments && <ChristmasOrnaments state={treeState} theme={theme} />}
      <FairyLights state={treeState} theme={theme} />
      {sceneSettings.showPolaroids && (
        <PolaroidGallery state={treeState} customTextures={customTextures} />
      )}
      <TopStar state={treeState} theme={theme} />
      <TreeBase
        state={treeState}
        theme={theme}
        showGroundGlow={sceneSettings.showGroundGlow}
      />
    </group>
  );
}
