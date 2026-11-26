import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FireworkBurst } from '../../types';

const fireworkVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uOpacity;

  attribute float aSize;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vOpacity;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(-mvPosition.z, 2.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (260.0 / dist), 1.5, 28.0 * uPixelRatio);
    vColor = aColor;
    vOpacity = uOpacity;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fireworkFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vOpacity;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 1.75);
    vec3 col = vColor * (1.25 + glow * 0.9) + vec3(1.0) * pow(glow, 3.0) * 0.45;
    gl_FragColor = vec4(col, glow * vOpacity);
  }
`;

interface SingleFireworkProps {
  burst: FireworkBurst;
  onFinish: (id: number) => void;
}

function SingleFirework({ burst, onFinish }: SingleFireworkProps) {
  const ageRef = useRef(0);
  const finishedRef = useRef(false);
  const lifetime = 2.65;
  const totalParticles = 340;

  const { geometry, velocities } = useMemo(() => {
    const positions = new Float32Array(totalParticles * 3);
    const vel = new Float32Array(totalParticles * 3);
    const colors = new Float32Array(totalParticles * 3);
    const sizes = new Float32Array(totalParticles);

    const c1 = new THREE.Color(burst.palette[0]);
    const c2 = new THREE.Color(burst.palette[1]);
    const c3 = new THREE.Color(burst.palette[2]);
    const tmp = new THREE.Color();

    for (let i = 0; i < totalParticles; i++) {
      const i3 = i * 3;
      positions[i3] = burst.position[0];
      positions[i3 + 1] = burst.position[1];
      positions[i3 + 2] = burst.position[2];

      // 3-shell layered explosion (outer ring, mid peony, inner glitter core)
      const layer = i < 160 ? 0 : i < 270 ? 1 : 2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const speed =
        layer === 0
          ? 12.5 + Math.random() * 5.0
          : layer === 1
          ? 7.2 + Math.random() * 3.5
          : 3.0 + Math.random() * 2.6;

      vel[i3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i3 + 1] = Math.sin(phi) * Math.sin(theta) * speed + 1.5;
      vel[i3 + 2] = Math.cos(phi) * speed;

      if (layer === 0) tmp.copy(c1).lerp(c2, Math.random());
      else if (layer === 1) tmp.copy(c2).lerp(c3, Math.random());
      else tmp.copy(c3).lerp(new THREE.Color('#ffffff'), 0.45);

      colors[i3] = tmp.r;
      colors[i3 + 1] = tmp.g;
      colors[i3 + 2] = tmp.b;

      sizes[i] = layer === 0 ? 1.15 + Math.random() * 0.55 : layer === 1 ? 0.85 + Math.random() * 0.4 : 0.65 + Math.random() * 0.3;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return { geometry: geo, velocities: vel };
  }, [burst]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
          uOpacity: { value: 1 },
        },
        vertexShader: fireworkVertexShader,
        fragmentShader: fireworkFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, rawDelta) => {
    if (finishedRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    ageRef.current += delta;

    if (ageRef.current >= lifetime) {
      finishedRef.current = true;
      onFinish(burst.id);
      return;
    }

    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    const positions = posAttr.array as Float32Array;
    const drag = Math.exp(-delta * 1.65);

    for (let i = 0; i < totalParticles; i++) {
      const i3 = i * 3;
      velocities[i3] *= drag;
      velocities[i3 + 1] = velocities[i3 + 1] * drag - 5.2 * delta;
      velocities[i3 + 2] *= drag;

      positions[i3] += velocities[i3] * delta;
      positions[i3 + 1] += velocities[i3 + 1] * delta;
      positions[i3 + 2] += velocities[i3 + 2] * delta;
    }

    posAttr.needsUpdate = true;

    const p = ageRef.current / lifetime;
    const opacity = p < 0.55 ? 1.0 : Math.max(0, 1.0 - (p - 0.55) / 0.45);
    material.uniforms.uOpacity.value = opacity * opacity;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

interface FireworksSystemProps {
  bursts: FireworkBurst[];
  onFinishBurst: (id: number) => void;
}

export function FireworksSystem({ bursts, onFinishBurst }: FireworksSystemProps) {
  return (
    <group>
      {bursts.map((burst) => (
        <SingleFirework key={burst.id} burst={burst} onFinish={onFinishBurst} />
      ))}
    </group>
  );
}
