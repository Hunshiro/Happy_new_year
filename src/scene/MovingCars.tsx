import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RING_ROAD_CENTER } from './cityLayout';
import { CelebrationPhase } from '../types/city';

interface CarData {
  radius: number;
  speed: number;
  angle: number;
  dir: 1 | -1;
  color: string;
}

export function MovingCars({
  celebrationPhase,
  reducedMotion,
}: {
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
}) {
  const carRefs = useRef<(THREE.Group | null)[]>([]);

  const cars = useMemo<CarData[]>(
    () => [
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 0.1, dir: 1, color: '#f59bb8' },
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 1.4, dir: 1, color: '#56e0f5' },
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 2.9, dir: 1, color: '#ffd166' },
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 4.5, dir: 1, color: '#a5b4fc' },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 0.6, dir: -1, color: '#ff8a7a' },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 2.1, dir: -1, color: '#7ce0b5' },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 3.7, dir: -1, color: '#ffe8a3' },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 5.2, dir: -1, color: '#c084fc' },
    ],
    [],
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speedMult =
      reducedMotion
        ? 0.25
        : celebrationPhase === 'dimming'
        ? 0.45
        : celebrationPhase === 'finale' || celebrationPhase === 'complete'
        ? 1.35
        : 1.0;

    cars.forEach((car, i) => {
      car.angle += car.speed * car.dir * speedMult * dt;
      const g = carRefs.current[i];
      if (!g) return;
      const x = Math.cos(car.angle) * car.radius;
      const z = Math.sin(car.angle) * car.radius;
      g.position.set(x, 0.03, z);
      // Tangent heading along circle
      g.rotation.y = car.dir === 1 ? -car.angle : -car.angle + Math.PI;
    });
  });

  return (
    <group name="moving-cars">
      {cars.map((car, i) => (
        <group
          key={i}
          ref={(el) => {
            carRefs.current[i] = el;
          }}
        >
          {/* Lower body chassis */}
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.34, 0.16, 0.66]} />
            <meshStandardMaterial color={car.color} roughness={0.32} metalness={0.55} />
          </mesh>
          {/* Cabin greenhouse */}
          <mesh position={[0, 0.26, -0.04]} castShadow>
            <boxGeometry args={[0.28, 0.13, 0.34]} />
            <meshStandardMaterial color="#d8f0ff" roughness={0.18} metalness={0.7} />
          </mesh>
          {/* Wheels */}
          {[
            [-0.17, 0.07, 0.18],
            [0.17, 0.07, 0.18],
            [-0.17, 0.07, -0.18],
            [0.17, 0.07, -0.18],
          ].map(([wx, wy, wz], wi) => (
            <mesh key={wi} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.07, 0.07, 0.06, 10]} />
              <meshStandardMaterial color="#151722" roughness={0.85} />
            </mesh>
          ))}
          {/* Warm glowing headlights */}
          <mesh position={[-0.11, 0.14, 0.34]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial
              color="#fff5cc"
              emissive="#ffe299"
              emissiveIntensity={2.6}
            />
          </mesh>
          <mesh position={[0.11, 0.14, 0.34]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial
              color="#fff5cc"
              emissive="#ffe299"
              emissiveIntensity={2.6}
            />
          </mesh>
          {/* Soft forward headlight beam pool on asphalt */}
          <mesh position={[0, 0.015, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.36, 0.56]} />
            <meshBasicMaterial
              color="#ffe599"
              transparent
              opacity={0.2}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          {/* Red taillights */}
          <mesh position={[-0.11, 0.14, -0.34]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#ff5e78" emissive="#ff3358" emissiveIntensity={2.4} />
          </mesh>
          <mesh position={[0.11, 0.14, -0.34]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#ff5e78" emissive="#ff3358" emissiveIntensity={2.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
