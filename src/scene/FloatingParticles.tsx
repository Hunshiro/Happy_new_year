import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTexturePack } from '../utils/textures';
import { WishEntry } from '../types/city';

interface FloatingParticlesProps {
  textures: ProceduralTexturePack;
  wishes: WishEntry[];
  reducedMotion: boolean;
}

export function FloatingParticles({
  textures,
  wishes,
  reducedMotion,
}: FloatingParticlesProps) {
  const dustRef = useRef<THREE.Points>(null);
  const lanternRefs = useRef<Record<string, THREE.Group | null>>({});

  // Ambient floating stardust / fireflies around the miniature city
  const { geo, basePositions, phases } = useMemo(() => {
    const count = 130;
    const pos = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    const palette = [
      new THREE.Color('#ffd166'),
      new THREE.Color('#ffeab5'),
      new THREE.Color('#56e0f5'),
      new THREE.Color('#f59bb8'),
    ];
    for (let i = 0; i < count; i++) {
      const r = 2.0 + Math.random() * 15.5;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = 0.8 + Math.random() * 13.0;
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
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { geo: g, basePositions: base, phases: ph };
  }, []);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!reducedMotion && dustRef.current) {
      const arr = geo.attributes.position.array as Float32Array;
      for (let i = 0; i < phases.length; i++) {
        const p = phases[i];
        arr[i * 3] = basePositions[i * 3] + Math.sin(t * 0.35 + p) * 0.48;
        arr[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.5 + p * 1.3) * 0.65;
        arr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(t * 0.32 + p) * 0.48;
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

  return (
    <group name="floating-particles-and-wishes">
      <points ref={dustRef} geometry={geo}>
        <pointsMaterial
          size={0.55}
          map={textures.glowSprite}
          vertexColors
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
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
