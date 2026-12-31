import { useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTexturePack } from '../utils/textures';
import { CelebrationPhase } from '../types/city';

interface ClockTowerProps {
  textures: ProceduralTexturePack;
  celebrationPhase: CelebrationPhase;
  clockSpinTrigger: number;
  onSelect: () => void;
  isSelected: boolean;
}

export function ClockTower({
  textures,
  celebrationPhase,
  clockSpinTrigger,
  onSelect,
  isSelected,
}: ClockTowerProps) {
  const [hovered, setHovered] = useState(false);
  const minuteHandsRef = useRef<(THREE.Object3D | null)[]>([]);
  const hourHandsRef = useRef<(THREE.Object3D | null)[]>([]);
  const dialMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const finialRef = useRef<THREE.Mesh>(null);
  const boostSpinRef = useRef(0);
  const lastTriggerRef = useRef(0);

  // Subtle clock hand progress toward midnight
  const angleRef = useRef({ minute: 0.45, hour: 0.06 });

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (clockSpinTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = clockSpinTrigger;
      boostSpinRef.current = 1.6;
    }

    if (boostSpinRef.current > 0) {
      boostSpinRef.current = Math.max(0, boostSpinRef.current - dt);
    }

    if (celebrationPhase === 'countdown' || celebrationPhase === 'dimming') {
      // Rapid dramatic race toward 12:00 midnight
      angleRef.current.minute += dt * 4.8;
      angleRef.current.hour += dt * 0.65;
    } else if (celebrationPhase === 'finale' || celebrationPhase === 'complete') {
      // Snap gracefully onto midnight XII
      angleRef.current.minute = THREE.MathUtils.damp(
        angleRef.current.minute,
        Math.round(angleRef.current.minute / (Math.PI * 2)) * Math.PI * 2,
        6,
        dt,
      );
      angleRef.current.hour = THREE.MathUtils.damp(
        angleRef.current.hour,
        Math.round(angleRef.current.hour / (Math.PI * 2)) * Math.PI * 2,
        6,
        dt,
      );
    } else if (boostSpinRef.current > 0) {
      angleRef.current.minute += dt * 5.2;
      angleRef.current.hour += dt * 0.5;
    } else {
      // Gentle living tick just before midnight (11:55 -> ticking subtly)
      angleRef.current.minute = 0.52 + Math.sin(t * 0.35) * 0.08;
      angleRef.current.hour = 0.08;
    }

    minuteHandsRef.current.forEach((hand) => {
      if (hand) hand.rotation.z = -angleRef.current.minute;
    });
    hourHandsRef.current.forEach((hand) => {
      if (hand) hand.rotation.z = -angleRef.current.hour;
    });

    const targetGlow =
      celebrationPhase === 'finale' || celebrationPhase === 'complete'
        ? 2.2
        : hovered || isSelected
        ? 1.85
        : celebrationPhase === 'dimming'
        ? 1.55
        : 1.25;
    dialMatsRef.current.forEach((mat) => {
      if (mat) {
        mat.emissiveIntensity = THREE.MathUtils.damp(
          mat.emissiveIntensity,
          targetGlow,
          5,
          dt,
        );
      }
    });

    if (finialRef.current) {
      finialRef.current.rotation.y = t * 0.85;
      const scaleTarget =
        celebrationPhase === 'finale' || celebrationPhase === 'complete'
          ? 1.3 + Math.sin(t * 4) * 0.1
          : hovered
          ? 1.18
          : 1.0;
      finialRef.current.scale.setScalar(
        THREE.MathUtils.damp(finialRef.current.scale.x, scaleTarget, 6, dt),
      );
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  const faceTransforms: { pos: [number, number, number]; rot: [number, number, number] }[] = [
    { pos: [0, 6.45, 1.13], rot: [0, 0, 0] },
    { pos: [0, 6.45, -1.13], rot: [0, Math.PI, 0] },
    { pos: [1.13, 6.45, 0], rot: [0, Math.PI / 2, 0] },
    { pos: [-1.13, 6.45, 0], rot: [0, -Math.PI / 2, 0] },
  ];

  return (
    <group
      name="landmark-clock-tower"
      position={[0, 0.08, 0]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {/* Stepped octagonal stone pedestal */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.95, 2.15, 0.36, 8]} />
        <meshStandardMaterial color="#3c3a5e" roughness={0.68} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.42, 2.55]} />
        <meshStandardMaterial color="#4b476e" roughness={0.62} metalness={0.2} />
      </mesh>

      {/* Main masonry tower shaft */}
      <mesh position={[0, 3.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 4.6, 1.95]} />
        <meshStandardMaterial
          color={hovered || isSelected ? '#665b88' : '#433e63'}
          roughness={0.64}
          metalness={0.18}
        />
      </mesh>

      {/* Vertical brass corner pilasters */}
      {[
        [-0.98, -0.98],
        [0.98, -0.98],
        [-0.98, 0.98],
        [0.98, 0.98],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, 3.1, cz]} castShadow>
          <boxGeometry args={[0.18, 4.75, 0.18]} />
          <meshStandardMaterial color="#d4a756" roughness={0.34} metalness={0.78} />
        </mesh>
      ))}

      {/* Arched glowing doorway portals on lower shaft */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ry, idx) => (
        <group key={idx} rotation={[0, ry, 0]}>
          <mesh position={[0, 1.25, 0.99]}>
            <boxGeometry args={[0.72, 1.0, 0.08]} />
            <meshStandardMaterial
              color="#ffe5a3"
              emissive="#ffbe55"
              emissiveIntensity={1.25}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 1.75, 0.99]}>
            <cylinderGeometry args={[0.36, 0.36, 0.08, 16, 1, false, 0, Math.PI]} />
            <meshStandardMaterial
              color="#ffe5a3"
              emissive="#ffbe55"
              emissiveIntensity={1.25}
              roughness={0.3}
            />
          </mesh>
          {/* Decorative upper lancet window */}
          <mesh position={[0, 3.6, 0.99]}>
            <boxGeometry args={[0.38, 1.35, 0.06]} />
            <meshStandardMaterial
              color="#fff0c4"
              emissive="#ffd166"
              emissiveIntensity={1.15}
            />
          </mesh>
        </group>
      ))}

      {/* Ornate balcony cornice */}
      <mesh position={[0, 5.38, 0]} castShadow>
        <boxGeometry args={[2.45, 0.28, 2.45]} />
        <meshStandardMaterial color="#d8ac5a" roughness={0.35} metalness={0.72} />
      </mesh>

      {/* Clock chamber housing */}
      <mesh position={[0, 6.45, 0]} castShadow>
        <boxGeometry args={[2.22, 2.1, 2.22]} />
        <meshStandardMaterial color="#373256" roughness={0.56} metalness={0.28} />
      </mesh>

      {/* Four Illuminated Clock Faces + Animated Hands */}
      {faceTransforms.map((f, idx) => (
        <group key={idx} position={f.pos} rotation={f.rot}>
          {/* Brass bezel ring */}
          <mesh position={[0, 0, -0.02]}>
            <torusGeometry args={[0.82, 0.08, 12, 32]} />
            <meshStandardMaterial color="#e4ba64" roughness={0.28} metalness={0.85} />
          </mesh>
          {/* Dial disc */}
          <mesh>
            <circleGeometry args={[0.78, 32]} />
            <meshStandardMaterial
              ref={(el) => {
                dialMatsRef.current[idx] = el;
              }}
              map={textures.clockFace}
              emissive="#ffd98a"
              emissiveMap={textures.clockFace}
              emissiveIntensity={1.25}
              roughness={0.3}
            />
          </mesh>
          {/* Hour hand pivot */}
          <group
            ref={(el) => {
              hourHandsRef.current[idx] = el;
            }}
            position={[0, 0, 0.04]}
          >
            <mesh position={[0, 0.17, 0]}>
              <boxGeometry args={[0.065, 0.36, 0.025]} />
              <meshStandardMaterial color="#18120c" roughness={0.35} metalness={0.5} />
            </mesh>
          </group>
          {/* Minute hand pivot */}
          <group
            ref={(el) => {
              minuteHandsRef.current[idx] = el;
            }}
            position={[0, 0, 0.065]}
          >
            <mesh position={[0, 0.25, 0]}>
              <boxGeometry args={[0.04, 0.52, 0.025]} />
              <meshStandardMaterial color="#120c08" roughness={0.35} metalness={0.5} />
            </mesh>
          </group>
          {/* Center brass pin */}
          <mesh position={[0, 0, 0.085]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 12]} />
            <meshStandardMaterial color="#f5cf7a" roughness={0.2} metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Upper roof cornice & copper belfry spire */}
      <mesh position={[0, 7.58, 0]} castShadow>
        <boxGeometry args={[2.5, 0.26, 2.5]} />
        <meshStandardMaterial color="#d4a756" roughness={0.32} metalness={0.78} />
      </mesh>
      <mesh position={[0, 8.2, 0]} castShadow>
        <cylinderGeometry args={[0.72, 1.05, 1.0, 8]} />
        <meshStandardMaterial color="#2a4e5e" roughness={0.46} metalness={0.52} />
      </mesh>
      {/* Glowing lantern collar */}
      <mesh position={[0, 8.75, 0]}>
        <cylinderGeometry args={[0.58, 0.62, 0.28, 8]} />
        <meshStandardMaterial
          color="#ffe399"
          emissive="#ffca5e"
          emissiveIntensity={2.0}
        />
      </mesh>
      {/* Tapered spire */}
      <mesh position={[0, 9.75, 0]} castShadow>
        <coneGeometry args={[0.66, 1.85, 8]} />
        <meshStandardMaterial color="#233f52" roughness={0.38} metalness={0.62} />
      </mesh>
      {/* Rotating Golden Star Finial */}
      <mesh ref={finialRef} position={[0, 10.85, 0]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color="#fff1b8"
          emissive="#ffd166"
          emissiveIntensity={2.6}
          roughness={0.18}
          metalness={0.85}
        />
      </mesh>

      {/* Soft additive halo sprite around spire star */}
      <sprite position={[0, 10.85, 0]} scale={[2.2, 2.2, 1]}>
        <spriteMaterial
          map={textures.glowSprite}
          color="#ffd166"
          transparent
          opacity={hovered || isSelected || celebrationPhase === 'finale' ? 0.92 : 0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Hover / Selected subtle golden plaza ring */}
      {(hovered || isSelected) && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.35, 2.65, 36]} />
          <meshBasicMaterial color="#ffd166" transparent opacity={0.78} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
