import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTexturePack } from '../utils/textures';
import { WeatherMode, WishEntry } from '../types/city';

interface FloatingParticlesProps {
  textures: ProceduralTexturePack;
  weatherMode: WeatherMode;
  wishes: WishEntry[];
  reducedMotion: boolean;
}

const FIREFLY_PALETTE = ['#ffd166', '#ffeab5', '#56e0f5', '#f59bb8'];
const SNOW_PALETTE = ['#ffffff', '#eaf4ff', '#dceeff', '#f5f9ff'];
const SAKURA_PALETTE = ['#f79bb8', '#ffc4d6', '#ffe6ef', '#f27da5'];

export function FloatingParticles({
  textures,
  weatherMode,
  wishes,
  reducedMotion,
}: FloatingParticlesProps) {
  const dustRef = useRef<THREE.Points>(null);
  const lanternRefs = useRef<Record<string, THREE.Group | null>>({});

  // Ambient particle pool shared across fireflies / snow / sakura
  const { geo, basePositions, phases, speeds } = useMemo(() => {
    const count = 190;
    const pos = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    const spd = new Float32Array(count);
    const palette = FIREFLY_PALETTE.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < count; i++) {
      const r = 1.6 + Math.random() * 17.5;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = 0.8 + Math.random() * 19.0;
      const z = Math.sin(a) * r;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      base[i * 3] = x;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = z;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      ph[i] = Math.random() * Math.PI * 2;
      spd[i] = 0.75 + Math.random() * 0.9;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { geo: g, basePositions: base, phases: ph, speeds: spd };
  }, []);

  // Re-tint particle color buffer whenever weatherMode changes
  useEffect(() => {
    const hexes =
      weatherMode === 'snow'
        ? SNOW_PALETTE
        : weatherMode === 'sakura'
        ? SAKURA_PALETTE
        : FIREFLY_PALETTE;
    const palette = hexes.map((hex) => new THREE.Color(hex));
    const colAttr = geo.attributes.color as THREE.BufferAttribute;
    const arr = colAttr.array as Float32Array;
    for (let i = 0; i < phases.length; i++) {
      const c = palette[i % palette.length];
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    colAttr.needsUpdate = true;
  }, [weatherMode, geo, phases.length]);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (!reducedMotion && dustRef.current) {
      const arr = geo.attributes.position.array as Float32Array;
      const count = phases.length;
      if (weatherMode === 'fireflies') {
        for (let i = 0; i < count; i++) {
          const p = phases[i];
          const baseY = 0.8 + (basePositions[i * 3 + 1] % 13.0);
          arr[i * 3] = basePositions[i * 3] + Math.sin(t * 0.35 + p) * 0.55;
          arr[i * 3 + 1] = baseY + Math.sin(t * 0.52 + p * 1.3) * 0.7;
          arr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(t * 0.32 + p) * 0.55;
        }
      } else if (weatherMode === 'snow') {
        for (let i = 0; i < count; i++) {
          const p = phases[i];
          arr[i * 3 + 1] -= 1.55 * speeds[i] * dt;
          arr[i * 3] += Math.sin(t * 0.9 + p) * 0.55 * dt;
          arr[i * 3 + 2] += Math.cos(t * 0.7 + p * 1.2) * 0.45 * dt;
          if (arr[i * 3 + 1] < 0.25) {
            arr[i * 3 + 1] = 20.5;
            arr[i * 3] = basePositions[i * 3];
            arr[i * 3 + 2] = basePositions[i * 3 + 2];
          }
        }
      } else {
        for (let i = 0; i < count; i++) {
          const p = phases[i];
          arr[i * 3 + 1] -= 1.15 * speeds[i] * dt;
          arr[i * 3] += (0.85 + Math.sin(t * 1.3 + p) * 0.95) * dt;
          arr[i * 3 + 2] += (0.28 + Math.cos(t * 1.0 + p * 1.4) * 0.7) * dt;
          if (arr[i * 3 + 1] < 0.25 || arr[i * 3] > 21) {
            arr[i * 3 + 1] = 19.5;
            arr[i * 3] = basePositions[i * 3] - 4;
            arr[i * 3 + 2] = basePositions[i * 3 + 2];
          }
        }
      }
      geo.attributes.position.needsUpdate = true;
    }

    // Float submitted Wish Lanterns upward into the starry sky
    const now = Date.now();
    wishes.forEach((wish, idx) => {
      const g = lanternRefs.current[wish.id];
      if (!g) return;
      const ageSec = (now - wish.createdAt) / 1000;
      const targetY = Math.min(26, 2.2 + ageSec * 1.45);
      const driftX = Math.sin(t * 0.55 + idx * 1.7) * 0.8 + ageSec * 0.08 * (idx % 2 === 0 ? 1 : -1);
      const driftZ = Math.cos(t * 0.48 + idx * 1.3) * 0.7;
      g.position.set(
        wish.origin[0] + driftX,
        targetY,
        wish.origin[2] + driftZ,
      );
      g.rotation.y = t * 0.4 + idx;
    });
  });

  const particleSize =
    weatherMode === 'snow' ? 0.58 : weatherMode === 'sakura' ? 0.78 : 0.55;
  const particleOpacity =
    weatherMode === 'snow' ? 0.86 : weatherMode === 'sakura' ? 0.84 : 0.74;

  return (
    <group name="floating-particles-and-wishes">
      <points ref={dustRef} geometry={geo}>
        <pointsMaterial
          size={particleSize}
          map={textures.glowSprite}
          vertexColors
          transparent
          opacity={particleOpacity}
          blending={weatherMode === 'sakura' ? THREE.NormalBlending : THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Glowing Wish Sky Lanterns ascending from the Wish Station */}
      {wishes.slice(-12).map((wish) => (
        <group
          key={wish.id}
          ref={(el) => {
            lanternRefs.current[wish.id] = el;
          }}
          position={[wish.origin[0], 2.2, wish.origin[2]]}
        >
          <mesh>
            <cylinderGeometry args={[0.24, 0.16, 0.44, 8]} />
            <meshStandardMaterial
              color={wish.color}
              emissive={wish.color}
              emissiveIntensity={2.6}
              roughness={0.3}
            />
          </mesh>
          <sprite scale={[1.6, 1.6, 1]}>
            <spriteMaterial
              map={textures.glowSprite}
              color={wish.color}
              transparent
              opacity={0.82}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      ))}
    </group>
  );
}

