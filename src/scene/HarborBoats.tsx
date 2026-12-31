import { useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTexturePack } from '../utils/textures';
import { WaterLantern } from '../types/city';

interface HarborBoatsProps {
  textures: ProceduralTexturePack;
  lanterns: WaterLantern[];
  onBoatClick: (angle: number, radius: number) => void;
  reducedMotion: boolean;
}

const BOATS = [
  { radius: 20.6, speed: 0.085, startAngle: 0.9, dir: 1, hullColor: '#6b4238' },
  { radius: 23.2, speed: 0.068, startAngle: 3.7, dir: -1, hullColor: '#4c3e5e' },
];

export function HarborBoats({
  textures,
  lanterns,
  onBoatClick,
  reducedMotion,
}: HarborBoatsProps) {
  const boatRefs = useRef<(THREE.Group | null)[]>([]);
  const angleRefs = useRef<number[]>(BOATS.map((b) => b.startAngle));
  const lanternRefs = useRef<Record<string, THREE.Group | null>>({});

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    BOATS.forEach((boat, i) => {
      if (!reducedMotion) {
        angleRefs.current[i] += boat.speed * boat.dir * dt;
      }
      const a = angleRefs.current[i];
      const g = boatRefs.current[i];
      if (!g) return;
      g.position.set(
        Math.cos(a) * boat.radius,
        -0.84 + (reducedMotion ? 0 : Math.sin(t * 1.6 + i * 2.1) * 0.055),
        Math.sin(a) * boat.radius,
      );
      g.rotation.y = boat.dir === 1 ? -a : -a + Math.PI;
      g.rotation.z = reducedMotion ? 0 : Math.sin(t * 1.3 + i) * 0.04;
    });

    // Gently bob & drift released water lanterns across the harbor surface
    lanterns.forEach((l, i) => {
      const g = lanternRefs.current[l.id];
      if (!g) return;
      const drift = reducedMotion ? l.angle : l.angle + t * 0.03 * (i % 2 === 0 ? 1 : -1);
      g.position.set(
        Math.cos(drift) * l.radius,
        -0.84 + (reducedMotion ? 0 : Math.sin(t * 1.9 + i * 1.3) * 0.04),
        Math.sin(drift) * l.radius,
      );
      g.rotation.y = t * 0.35 + i;
    });
  });

  return (
    <group name="harbor-boats-and-lanterns">
      {BOATS.map((boat, i) => (
        <group
          key={i}
          ref={(el) => {
            boatRefs.current[i] = el;
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            document.body.style.cursor = 'auto';
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            onBoatClick(angleRefs.current[i], boat.radius);
          }}
        >
          {/* Wooden hull */}
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.72, 0.24, 1.85]} />
            <meshStandardMaterial color={boat.hullColor} roughness={0.78} />
          </mesh>
          {/* Tapered bow & stern */}
          <mesh position={[0, 0.16, 1.05]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.52, 0.26, 0.52]} />
            <meshStandardMaterial color={boat.hullColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.16, -1.05]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.52, 0.26, 0.52]} />
            <meshStandardMaterial color={boat.hullColor} roughness={0.78} />
          </mesh>
          {/* Boat bench seats */}
          <mesh position={[0, 0.24, -0.2]}>
            <boxGeometry args={[0.66, 0.05, 0.24]} />
            <meshStandardMaterial color="#a87b56" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.24, 0.35]}>
            <boxGeometry args={[0.66, 0.05, 0.24]} />
            <meshStandardMaterial color="#a87b56" roughness={0.7} />
          </mesh>
          {/* Brass lantern pole at bow */}
          <mesh position={[0, 0.56, 0.85]}>
            <cylinderGeometry args={[0.025, 0.035, 0.65, 6]} />
            <meshStandardMaterial color="#d8ab5b" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Glowing bow paper lantern */}
          <mesh position={[0, 0.88, 0.92]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color="#fff0c4"
              emissive="#ffcb6b"
              emissiveIntensity={2.8}
            />
          </mesh>
          <sprite position={[0, 0.88, 0.92]} scale={[1.8, 1.8, 1]}>
            <spriteMaterial
              map={textures.glowSprite}
              color="#ffd166"
              transparent
              opacity={0.75}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
          {/* Soft water reflection glow under boat */}
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.45, 20]} />
            <meshBasicMaterial
              color="#ffcb6b"
              transparent
              opacity={0.14}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      {/* Released Floating Paper Water Lanterns */}
      {lanterns.map((l) => (
        <group
          key={l.id}
          ref={(el) => {
            lanternRefs.current[l.id] = el;
          }}
        >
          {/* Wooden raft saucer */}
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.26, 0.28, 0.05, 8]} />
            <meshStandardMaterial color="#8f6348" roughness={0.85} />
          </mesh>
          {/* Glowing paper shade */}
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.14, 0.16, 0.26, 8]} />
            <meshStandardMaterial
              color={l.color}
              emissive={l.color}
              emissiveIntensity={2.6}
            />
          </mesh>
          <sprite position={[0, 0.2, 0]} scale={[1.45, 1.45, 1]}>
            <spriteMaterial
              map={textures.glowSprite}
              color={l.color}
              transparent
              opacity={0.72}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.62, 16]} />
            <meshBasicMaterial
              color={l.color}
              transparent
              opacity={0.22}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
