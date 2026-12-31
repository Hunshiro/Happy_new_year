import { useEffect, useMemo, useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RING_ROAD_CENTER } from './cityLayout';
import { CelebrationPhase } from '../types/city';
import { ProceduralTexturePack } from '../utils/textures';

interface CarData {
  radius: number;
  speed: number;
  angle: number;
  dir: 1 | -1;
  color: string;
  boost: number;
  hop: number;
}

const TRAIL_COUNT = 64;

export function MovingCars({
  textures,
  celebrationPhase,
  reducedMotion,
  onCarHonk,
}: {
  textures: ProceduralTexturePack;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
  onCarHonk: (color: string) => void;
}) {
  const carRefs = useRef<(THREE.Group | null)[]>([]);
  const headRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const trailPointsRef = useRef<THREE.Points>(null);
  const trailCursorRef = useRef(0);

  const cars = useMemo<CarData[]>(
    () => [
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 0.1, dir: 1, color: '#f59bb8', boost: 0, hop: 0 },
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 1.4, dir: 1, color: '#56e0f5', boost: 0, hop: 0 },
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 2.9, dir: 1, color: '#ffd166', boost: 0, hop: 0 },
      { radius: RING_ROAD_CENTER - 0.45, speed: 0.34, angle: 4.5, dir: 1, color: '#a5b4fc', boost: 0, hop: 0 },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 0.6, dir: -1, color: '#ff8a7a', boost: 0, hop: 0 },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 2.1, dir: -1, color: '#7ce0b5', boost: 0, hop: 0 },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 3.7, dir: -1, color: '#ffe8a3', boost: 0, hop: 0 },
      { radius: RING_ROAD_CENTER + 0.45, speed: 0.28, angle: 5.2, dir: -1, color: '#c084fc', boost: 0, hop: 0 },
    ],
    [],
  );

  // Sparkling confetti trail emitted when a car is clicked
  const { trailGeo, trailAge, trailVel } = useMemo(() => {
    const pos = new Float32Array(TRAIL_COUNT * 3);
    const col = new Float32Array(TRAIL_COUNT * 3);
    const vel = new Float32Array(TRAIL_COUNT * 3);
    const age = new Float32Array(TRAIL_COUNT);
    for (let i = 0; i < TRAIL_COUNT; i++) {
      pos[i * 3 + 1] = -999;
      age[i] = 99;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { trailGeo: geo, trailAge: age, trailVel: vel };
  }, []);

  useEffect(() => {
    return () => {
      trailGeo.dispose();
    };
  }, [trailGeo]);

  const emitSparkles = (x: number, z: number, hex: string, count = 8) => {
    const pos = trailGeo.attributes.position.array as Float32Array;
    const col = trailGeo.attributes.color.array as Float32Array;
    const c = new THREE.Color(hex);
    for (let k = 0; k < count; k++) {
      const idx = trailCursorRef.current % TRAIL_COUNT;
      trailCursorRef.current++;
      pos[idx * 3] = x + (Math.random() - 0.5) * 0.22;
      pos[idx * 3 + 1] = 0.28;
      pos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.22;
      col[idx * 3] = c.r;
      col[idx * 3 + 1] = c.g;
      col[idx * 3 + 2] = c.b;
      trailVel[idx * 3] = (Math.random() - 0.5) * 1.1;
      trailVel[idx * 3 + 1] = 1.4 + Math.random() * 1.2;
      trailVel[idx * 3 + 2] = (Math.random() - 0.5) * 1.1;
      trailAge[idx] = 0;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;
  };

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
      if (car.boost > 0) car.boost = Math.max(0, car.boost - dt);
      if (car.hop > 0) car.hop = Math.max(0, car.hop - dt * 2.5);

      const zoomFactor = car.boost > 0 ? 1 + car.boost * 1.45 : 1;
      car.angle += car.speed * car.dir * speedMult * zoomFactor * dt;
      const g = carRefs.current[i];
      if (!g) return;
      const x = Math.cos(car.angle) * car.radius;
      const z = Math.sin(car.angle) * car.radius;
      const bounceY = car.hop > 0 ? Math.sin(car.hop * Math.PI) * 0.28 : 0;
      g.position.set(x, 0.03 + bounceY, z);
      g.rotation.y = car.dir === 1 ? -car.angle : -car.angle + Math.PI;

      // Occasional sparkle puff while zooming after honk
      if (car.boost > 0.2 && Math.random() < 0.35) {
        emitSparkles(x, z, car.color, 1);
      }

      // Flash headlights brightly when honked
      const hm = headRefs.current[i];
      if (hm) {
        hm.emissiveIntensity = car.boost > 0 ? 5.2 : 2.6;
      }
    });

    // Update car sparkle trails
    if (trailPointsRef.current) {
      const pos = trailGeo.attributes.position.array as Float32Array;
      let dirty = false;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        if (trailAge[i] >= 1.1) continue;
        dirty = true;
        trailAge[i] += dt;
        if (trailAge[i] >= 1.1) {
          pos[i * 3 + 1] = -999;
          continue;
        }
        pos[i * 3] += trailVel[i * 3] * dt;
        trailVel[i * 3 + 1] -= 2.4 * dt;
        pos[i * 3 + 1] += trailVel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += trailVel[i * 3 + 2] * dt;
      }
      if (dirty) {
        trailGeo.attributes.position.needsUpdate = true;
      }
    }
  });

  const handleCarClick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const car = cars[i];
    car.boost = 1.3;
    car.hop = 1.0;
    const x = Math.cos(car.angle) * car.radius;
    const z = Math.sin(car.angle) * car.radius;
    emitSparkles(x, z, car.color, 10);
    onCarHonk(car.color);
  };

  return (
    <group name="moving-cars">
      {cars.map((car, i) => (
        <group
          key={i}
          ref={(el) => {
            carRefs.current[i] = el;
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            document.body.style.cursor = 'auto';
          }}
          onClick={handleCarClick(i)}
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
          {/* Warm glowing headlights (flash on honk!) */}
          <mesh position={[-0.11, 0.14, 0.34]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial
              ref={(el) => {
                headRefs.current[i] = el;
              }}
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

      <points ref={trailPointsRef} geometry={trailGeo} frustumCulled={false}>
        <pointsMaterial
          size={0.36}
          map={textures.glowSprite}
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
