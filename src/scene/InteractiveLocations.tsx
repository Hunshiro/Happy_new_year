import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { INTERACTIVE_LOCATIONS } from './cityLayout';
import { CelebrationPhase, LocationId, PastryId } from '../types/city';
import { ProceduralTexturePack } from '../utils/textures';

interface InteractiveLocationsProps {
  textures: ProceduralTexturePack;
  selectedId: LocationId | null;
  onSelectLocation: (id: LocationId) => void;
  celebrationPhase: CelebrationPhase;
  bakeryBurstTrigger: number;
  bakeryBellTrigger: number;
  bakeryBaking: boolean;
  activePastry: PastryId;
  cafeSteamTrigger: number;
  ferrisSpinTrigger: number;
  reducedMotion: boolean;
}

function FloatingMarker({
  y,
  color,
  active,
  textures,
  reducedMotion,
}: {
  y: number;
  color: string;
  active: boolean;
  textures: ProceduralTexturePack;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = reducedMotion ? y : y + Math.sin(t * 2.1 + y) * 0.22;
    ref.current.rotation.y = reducedMotion ? 0 : t * 1.15;
    const s = active ? 1.32 : 1.0;
    ref.current.scale.setScalar(s);
  });

  return (
    <group ref={ref} position={[0, y, 0]}>
      <mesh>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={active ? 2.6 : 1.8}
          roughness={0.2}
          metalness={0.5}
        />
      </mesh>
      <sprite scale={[1.35, 1.35, 1]}>
        <spriteMaterial
          map={textures.glowSprite}
          color={color}
          transparent
          opacity={active ? 0.9 : 0.58}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

function MemoryCafe({
  textures,
  isSelected,
  onSelect,
  celebrationPhase,
  cafeSteamTrigger,
  reducedMotion,
}: {
  textures: ProceduralTexturePack;
  isSelected: boolean;
  onSelect: () => void;
  celebrationPhase: CelebrationPhase;
  cafeSteamTrigger: number;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const cupRef = useRef<THREE.Group>(null);
  const steamRefs = useRef<(THREE.Mesh | null)[]>([]);
  const boostRef = useRef(0);
  const lastTriggerRef = useRef(0);
  const bright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
  const hi = hovered || isSelected;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (cafeSteamTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = cafeSteamTrigger;
      boostRef.current = 1.8;
    }
    if (boostRef.current > 0) boostRef.current = Math.max(0, boostRef.current - dt);
    if (cupRef.current && !reducedMotion) {
      cupRef.current.rotation.y = Math.sin(t * 0.9) * 0.25;
    }
    const spd = boostRef.current > 0 ? 1.9 : 0.7;
    steamRefs.current.forEach((m, i) => {
      if (!m) return;
      const c = (t * spd * 0.55 + i * 0.33) % 1;
      m.position.y = 3.72 + c * 1.15;
      m.position.x = -0.35 + Math.sin(c * 5 + i) * 0.1;
      m.scale.setScalar(0.06 + c * (boostRef.current > 0 ? 0.22 : 0.14));
      (m.material as THREE.MeshStandardMaterial).opacity =
        (1 - c) * (boostRef.current > 0 ? 0.85 : 0.45);
    });
  });

  return (
    <group
      name="landmark-memory-cafe"
      position={[-5.6, 0, 8.6]}
      rotation={[0, 0.52, 0]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Raised brick terrace patio */}
      <mesh position={[0, 0.08, 0.3]} receiveShadow castShadow>
        <boxGeometry args={[3.9, 0.16, 3.6]} />
        <meshStandardMaterial color="#403142" roughness={0.78} />
      </mesh>
      {/* Cafe main body */}
      <mesh position={[0, 1.26, -0.35]} castShadow receiveShadow>
        <boxGeometry args={[2.9, 2.2, 2.1]} />
        <meshStandardMaterial
          color={hi ? '#6e4b62' : '#52384e'}
          roughness={0.68}
          metalness={0.08}
        />
      </mesh>
      {/* Mansard slate roof */}
      <mesh position={[0, 2.75, -0.35]} castShadow>
        <cylinderGeometry args={[1.1, 2.15, 0.85, 4]} />
        <meshStandardMaterial
          color="#282d52"
          roughness={0.55}
          metalness={0.22}
          envMapIntensity={1.1}
        />
      </mesh>
      {/* Roof ridge gold rail */}
      <mesh position={[0, 3.22, -0.35]}>
        <boxGeometry args={[1.4, 0.1, 0.9]} />
        <meshStandardMaterial color="#e0b565" roughness={0.28} metalness={0.85} />
      </mesh>
      {/* Cozy brick chimney */}
      <mesh position={[0.92, 3.05, -0.75]} castShadow>
        <boxGeometry args={[0.36, 0.85, 0.36]} />
        <meshStandardMaterial color="#7e4f58" roughness={0.85} />
      </mesh>
      {/* Striped pink-and-cream cafe awning */}
      <mesh position={[0, 1.38, 0.96]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[2.75, 0.1, 0.95]} />
        <meshStandardMaterial map={textures.cafeAwning} roughness={0.76} />
      </mesh>
      {/* Warm glowing bay storefront windows */}
      {[-0.78, 0, 0.78].map((wx, i) => (
        <mesh key={i} position={[wx, 0.78, 0.72]}>
          <boxGeometry args={[0.58, 0.88, 0.06]} />
          <meshStandardMaterial
            color="#ffe8b8"
            emissive="#ffbd5c"
            emissiveIntensity={bright ? 2.4 : hi ? 1.9 : 1.45}
          />
        </mesh>
      ))}
      {/* Upper dormer windows */}
      {[-0.72, 0.72].map((wx, i) => (
        <mesh key={i} position={[wx, 1.85, 0.72]}>
          <boxGeometry args={[0.5, 0.56, 0.06]} />
          <meshStandardMaterial
            color="#ffdce6"
            emissive="#f59bb8"
            emissiveIntensity={bright ? 2.1 : 1.15}
          />
        </mesh>
      ))}
      {/* Hanging brass cafe sign */}
      <mesh position={[1.42, 1.68, 0.9]}>
        <boxGeometry args={[0.08, 0.36, 0.52]} />
        <meshStandardMaterial
          color="#ffd88a"
          emissive="#ffbe55"
          emissiveIntensity={1.5}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>
      {/* Patio bistro tables with tiny glowing candle lamps */}
      {[-0.95, 0.95].map((tx, i) => (
        <group key={i} position={[tx, 0.16, 1.38]}>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 0.48, 8]} />
            <meshStandardMaterial color="#2a2d45" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.04, 14]} />
            <meshStandardMaterial color="#f5e9dc" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial
              color="#fff3cc"
              emissive="#ffca64"
              emissiveIntensity={2.5}
            />
          </mesh>
        </group>
      ))}

      {/* Rooftop mini steaming coffee cup sign */}
      <group ref={cupRef} position={[-0.35, 3.45, -0.35]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.18, 0.36, 12]} />
          <meshStandardMaterial color="#fff5ea" roughness={0.35} />
        </mesh>
        <mesh position={[0.24, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.1, 0.032, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#fff5ea" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 12]} />
          <meshStandardMaterial color="#593528" roughness={0.28} />
        </mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            steamRefs.current[i] = el;
          }}
          position={[-0.35, 3.72 + i * 0.3, -0.35]}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial
            color="#fff6ec"
            emissive="#f59bb8"
            emissiveIntensity={0.45}
            transparent
            opacity={0.45}
          />
        </mesh>
      ))}

      {hi && (
        <mesh position={[0, 0.04, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.55, 2.85, 36]} />
          <meshBasicMaterial color="#f59bb8" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}
      <FloatingMarker
        y={4.75}
        color="#f59bb8"
        active={hi}
        textures={textures}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

const BAKERY_SPARKLE_COUNT = 54;

function DisplayPastryModel({ pastry }: { pastry: PastryId }) {
  if (pastry === 'croissant') {
    return (
      <group position={[0, 0.28, 0]}>
        <mesh rotation={[Math.PI / 2, 0.1, 0]} castShadow>
          <torusGeometry args={[0.1, 0.048, 8, 14, Math.PI * 1.15]} />
          <meshStandardMaterial color="#e8a848" emissive="#d9822b" emissiveIntensity={0.28} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#f5c870" roughness={0.4} />
        </mesh>
      </group>
    );
  }
  if (pastry === 'macaron') {
    const colors = ['#f79bb8', '#ffe29e', '#9fe6d0'];
    return (
      <group position={[0, 0.25, 0]}>
        {colors.map((c, idx) => (
          <group key={idx} position={[0, idx * 0.075, 0]}>
            <mesh>
              <cylinderGeometry args={[0.095, 0.095, 0.042, 12]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.22} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0.022, 0]}>
              <cylinderGeometry args={[0.088, 0.088, 0.015, 12]} />
              <meshStandardMaterial color="#fff6eb" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (pastry === 'cupcake') {
    return (
      <group position={[0, 0.25, 0]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.095, 0.07, 0.1, 10]} />
          <meshStandardMaterial color="#e09a38" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.1, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
          <meshStandardMaterial color="#593228" roughness={0.36} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#ff3b6b" emissive="#ff2a5e" emissiveIntensity={1.6} />
        </mesh>
      </group>
    );
  }
  // Default: two-tier frosted Strawberry Cake
  return (
    <group position={[0, 0.24, 0]}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.1, 12]} />
        <meshStandardMaterial color="#f79bb8" emissive="#f57ba2" emissiveIntensity={0.25} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.075, 12]} />
        <meshStandardMaterial color="#fff5e6" roughness={0.38} />
      </mesh>
      {[0, 2.1, 4.2].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.055, 0.18, Math.sin(a) * 0.055]}>
          <sphereGeometry args={[0.025, 6, 6]} />
          <meshStandardMaterial color="#ff3366" emissive="#ff2a5e" emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  );
}

function VaishnaveesBakery({
  textures,
  isSelected,
  onSelect,
  celebrationPhase,
  bakeryBurstTrigger,
  bakeryBellTrigger,
  bakeryBaking,
  activePastry,
  reducedMotion,
}: {
  textures: ProceduralTexturePack;
  isSelected: boolean;
  onSelect: () => void;
  celebrationPhase: CelebrationPhase;
  bakeryBurstTrigger: number;
  bakeryBellTrigger: number;
  bakeryBaking: boolean;
  activePastry: PastryId;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const cupcakeRef = useRef<THREE.Group>(null);
  const doorPivotRef = useRef<THREE.Group>(null);
  const bellRef = useRef<THREE.Group>(null);
  const pedestalRef = useRef<THREE.Group>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const doorSpillRef = useRef<THREE.Mesh>(null);
  const leftWinMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rightWinMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const fairyRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const puffRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sparklePointsRef = useRef<THREE.Points>(null);

  const burstRef = useRef(0);
  const bellSwingRef = useRef(0);
  const pastryPopRef = useRef(1);
  const rippleAgeRef = useRef(99);
  const lastBurstRef = useRef(0);
  const lastBellRef = useRef(0);
  const lastPastryRef = useRef<PastryId>(activePastry);

  const bright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
  const hi = hovered || isSelected;

  // Pre-allocated sparkle fountain particle pool rising from the bakery chimney
  const { sparkleGeo, sparkleVel, sparkleAge } = useMemo(() => {
    const pos = new Float32Array(BAKERY_SPARKLE_COUNT * 3);
    const col = new Float32Array(BAKERY_SPARKLE_COUNT * 3);
    const vel = new Float32Array(BAKERY_SPARKLE_COUNT * 3);
    const age = new Float32Array(BAKERY_SPARKLE_COUNT);
    const pal = [
      new THREE.Color('#ffd166'),
      new THREE.Color('#f79bb8'),
      new THREE.Color('#fff5d8'),
      new THREE.Color('#ff8cb4'),
    ];
    for (let i = 0; i < BAKERY_SPARKLE_COUNT; i++) {
      pos[i * 3 + 1] = -999;
      age[i] = 99;
      const c = pal[i % pal.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { sparkleGeo: geo, sparkleVel: vel, sparkleAge: age };
  }, []);

  useEffect(() => {
    return () => {
      sparkleGeo.dispose();
    };
  }, [sparkleGeo]);

  const fireChimneySparkles = () => {
    const pos = sparkleGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < BAKERY_SPARKLE_COUNT; i++) {
      pos[i * 3] = 0.88;
      pos[i * 3 + 1] = 3.55;
      pos[i * 3 + 2] = -0.68;
      const angle = (i / BAKERY_SPARKLE_COUNT) * Math.PI * 2 + Math.random() * 0.6;
      const spread = 0.55 + Math.random() * 1.45;
      sparkleVel[i * 3] = Math.cos(angle) * spread;
      sparkleVel[i * 3 + 1] = 2.6 + Math.random() * 2.8;
      sparkleVel[i * 3 + 2] = Math.sin(angle) * spread;
      sparkleAge[i] = -Math.random() * 0.25;
    }
    sparkleGeo.attributes.position.needsUpdate = true;
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (bakeryBurstTrigger !== lastBurstRef.current) {
      lastBurstRef.current = bakeryBurstTrigger;
      burstRef.current = 1.85;
      rippleAgeRef.current = 0;
      pastryPopRef.current = 0.2;
      fireChimneySparkles();
    }
    if (bakeryBellTrigger !== lastBellRef.current) {
      lastBellRef.current = bakeryBellTrigger;
      bellSwingRef.current = 1.45;
    }
    if (activePastry !== lastPastryRef.current) {
      lastPastryRef.current = activePastry;
      pastryPopRef.current = 0.15;
    }

    if (burstRef.current > 0) burstRef.current = Math.max(0, burstRef.current - dt);
    if (bellSwingRef.current > 0) bellSwingRef.current = Math.max(0, bellSwingRef.current - dt);

    // 1. Swinging wooden front door (opens warmly when hovered, selected, or baking!)
    if (doorPivotRef.current) {
      const targetAngle = isSelected || bakeryBaking || bellSwingRef.current > 0.3 ? -1.05 : hovered ? -0.38 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.damp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        5.5,
        dt,
      );
    }

    // 2. Warm light spill glow out the doorway onto the terrace
    if (doorSpillRef.current) {
      const spillMat = doorSpillRef.current.material as THREE.MeshBasicMaterial;
      const targetOp = isSelected || bakeryBaking ? 0.42 : hovered ? 0.22 : 0.06;
      spillMat.opacity = THREE.MathUtils.damp(spillMat.opacity, targetOp, 5, dt);
    }

    // 3. Ringing brass shop door bell swing
    if (bellRef.current) {
      const swingAmp = bellSwingRef.current > 0 ? bellSwingRef.current * 0.55 : hovered ? 0.12 : 0.03;
      const freq = bellSwingRef.current > 0 ? 18 : 2.8;
      bellRef.current.rotation.z = reducedMotion ? 0 : Math.sin(t * freq) * swingAmp;
    }

    // 4. Giant rooftop frosted cupcake dance & celebration bounce
    if (cupcakeRef.current) {
      if (!reducedMotion) {
        cupcakeRef.current.rotation.y = t * (bakeryBaking || burstRef.current > 0 ? 2.4 : 0.65);
        const hop = bakeryBaking
          ? Math.abs(Math.sin(t * 7.5)) * 0.28
          : burstRef.current > 0
          ? Math.abs(Math.sin(burstRef.current * 9)) * 0.32
          : Math.sin(t * 1.4) * 0.04;
        cupcakeRef.current.position.y = 3.8 + hop;
        const sc = 1 + (burstRef.current > 0 ? Math.sin(burstRef.current * 11) * 0.14 : 0);
        cupcakeRef.current.scale.setScalar(sc);
      }
    }

    // 5. Rotating & bouncy-spring 3D pastry display pedestal on the terrace
    if (pedestalRef.current) {
      if (!reducedMotion) {
        pedestalRef.current.rotation.y += dt * (isSelected ? 1.85 : 0.9);
      }
      pastryPopRef.current = THREE.MathUtils.damp(pastryPopRef.current, 1.0, 9, dt);
      const elasticOvershoot = 1 + Math.sin(Math.min(1, pastryPopRef.current) * Math.PI) * 0.18 * (1 - pastryPopRef.current);
      pedestalRef.current.scale.setScalar(Math.max(0.2, pastryPopRef.current * elasticOvershoot));
    }

    // 6. Warm pulsing oven light inside both bakery windows
    const ovenPulse = bakeryBaking
      ? 2.25 + Math.sin(t * 10) * 0.55
      : bright
      ? 2.5
      : hi
      ? 1.95
      : 1.48;
    if (leftWinMatRef.current) leftWinMatRef.current.emissiveIntensity = ovenPulse;
    if (rightWinMatRef.current) rightWinMatRef.current.emissiveIntensity = ovenPulse;

    // 7. Porch fairy-light twinkle wave
    fairyRefs.current.forEach((mat, i) => {
      if (!mat) return;
      const spd = bakeryBaking || burstRef.current > 0 ? 11 : 2.6;
      const wave = 0.55 + 0.45 * Math.sin(t * spd + i * 1.15);
      mat.emissiveIntensity = (bakeryBaking || bright ? 2.8 : 1.7) * (0.65 + wave * 0.7);
    });

    // 8. Expanding terrace ripple ring when a pastry is served / baked
    if (rippleRef.current) {
      if (rippleAgeRef.current < 1.1) {
        rippleAgeRef.current += dt;
        const p = rippleAgeRef.current / 1.1;
        const s = 0.8 + p * 1.95;
        rippleRef.current.scale.set(s, s, 1);
        const rm = rippleRef.current.material as THREE.MeshBasicMaterial;
        rm.opacity = (1 - p) * 0.85;
        rippleRef.current.visible = true;
      } else {
        rippleRef.current.visible = false;
      }
    }

    // 9. Soft rising warm aroma steam puffs from the bakery oven chimney
    const puffBoost = bakeryBaking ? 2.2 : burstRef.current > 0 ? 1.85 : 1.0;
    puffRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const cycle = (t * 0.52 * puffBoost + i * 0.25) % 1;
      mesh.position.y = 3.55 + cycle * 1.6;
      mesh.position.x = 0.88 + Math.sin(cycle * 6 + i) * 0.16;
      mesh.position.z = -0.68 + Math.cos(cycle * 4 + i) * 0.12;
      const s = 0.08 + cycle * (bakeryBaking || burstRef.current > 0 ? 0.3 : 0.2);
      mesh.scale.setScalar(s);
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = (1 - cycle) * (bakeryBaking || burstRef.current > 0 ? 0.88 : 0.52);
      mat.emissiveIntensity = bakeryBaking || burstRef.current > 0 ? 2.1 : 0.5;
    });

    // 10. Chimney sparkle fountain physics
    if (sparklePointsRef.current) {
      const pos = sparkleGeo.attributes.position.array as Float32Array;
      let anyVisible = false;
      for (let i = 0; i < BAKERY_SPARKLE_COUNT; i++) {
        if (sparkleAge[i] > 2.1) continue;
        sparkleAge[i] += dt;
        const a = sparkleAge[i];
        if (a < 0) {
          anyVisible = true;
          continue;
        }
        if (a >= 2.1) {
          pos[i * 3 + 1] = -999;
          continue;
        }
        anyVisible = true;
        pos[i * 3] += sparkleVel[i * 3] * dt;
        sparkleVel[i * 3 + 1] -= 3.9 * dt;
        pos[i * 3 + 1] += sparkleVel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += sparkleVel[i * 3 + 2] * dt;
      }
      if (anyVisible) {
        sparkleGeo.attributes.position.needsUpdate = true;
      }
    }
  });

  const fairyColors = ['#ffd166', '#f79bb8', '#fff4d6', '#ffd166', '#f79bb8', '#fff4d6', '#ffd166'];

  return (
    <group
      name="landmark-bakery"
      position={[3.1, 0, 11.4]}
      rotation={[0, -0.18, 0]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Cream stone front terrace plinth */}
      <mesh position={[0, 0.08, 0.2]} receiveShadow castShadow>
        <boxGeometry args={[3.4, 0.16, 3.1]} />
        <meshStandardMaterial color="#4a3a4c" roughness={0.78} />
      </mesh>
      {/* Outer warm brass curb trim */}
      <mesh position={[0, 0.16, 0.2]}>
        <boxGeometry args={[3.46, 0.04, 3.16]} />
        <meshStandardMaterial color="#c99c52" roughness={0.45} metalness={0.5} />
      </mesh>

      {/* Main pastel butter-cream stucco bakery body */}
      <mesh position={[0, 1.3, -0.25]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 2.28, 2.05]} />
        <meshStandardMaterial
          color={hi ? '#f5dfd2' : '#dec6b8'}
          roughness={0.72}
          metalness={0.05}
        />
      </mesh>
      {/* Warm berry-rose wainscoting along lower walls */}
      <mesh position={[0, 0.45, -0.25]} castShadow>
        <boxGeometry args={[2.76, 0.56, 2.1]} />
        <meshStandardMaterial color="#8a3d5a" roughness={0.62} metalness={0.12} />
      </mesh>

      {/* Corner pilasters in warm cream brass */}
      {[
        [-1.34, 0.76],
        [1.34, 0.76],
        [-1.34, -1.26],
        [1.34, -1.26],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, 1.3, cz]}>
          <boxGeometry args={[0.16, 2.3, 0.16]} />
          <meshStandardMaterial color="#c99c52" roughness={0.38} metalness={0.55} />
        </mesh>
      ))}

      {/* Stepped scalloped raspberry-slate roof */}
      <mesh position={[0, 2.66, -0.25]} castShadow>
        <boxGeometry args={[2.95, 0.24, 2.35]} />
        <meshStandardMaterial color="#592842" roughness={0.52} metalness={0.2} />
      </mesh>
      <mesh position={[0, 3.04, -0.25]} castShadow>
        <cylinderGeometry args={[1.0, 2.05, 0.65, 4]} />
        <meshStandardMaterial color="#7a3454" roughness={0.55} metalness={0.18} />
      </mesh>
      {/* Decorative brass roof crest */}
      <mesh position={[0, 3.4, -0.25]}>
        <boxGeometry args={[1.38, 0.08, 0.85]} />
        <meshStandardMaterial color="#e6bc6a" roughness={0.28} metalness={0.85} />
      </mesh>

      {/* Warm brick bakery oven chimney */}
      <mesh position={[0.88, 3.05, -0.68]} castShadow>
        <boxGeometry args={[0.38, 0.92, 0.38]} />
        <meshStandardMaterial color="#7f4c58" roughness={0.86} />
      </mesh>
      {/* Rising warm oven steam / golden sparkle puffs */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            puffRefs.current[i] = el;
          }}
          position={[0.88, 3.6 + i * 0.35, -0.68]}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial
            color={bakeryBaking || burstRef.current > 0 ? '#ffe08a' : '#fff5e6'}
            emissive={bakeryBaking || burstRef.current > 0 ? '#ffd166' : '#f5b8c8'}
            emissiveIntensity={0.6}
            transparent
            opacity={0.5}
          />
        </mesh>
      ))}

      {/* Chimney sparkle fountain particle burst */}
      <points ref={sparklePointsRef} geometry={sparkleGeo} frustumCulled={false}>
        <pointsMaterial
          size={0.48}
          map={textures.glowSprite}
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Giant Iconic Rooftop Frosted Cupcake Sign (spins & bounces!) */}
      <group ref={cupcakeRef} position={[0, 3.8, -0.15]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.42, 0.3, 0.42, 12]} />
          <meshStandardMaterial color="#e8a838" roughness={0.48} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <sphereGeometry args={[0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
          <meshStandardMaterial
            color="#f79bb8"
            emissive="#f57ba2"
            emissiveIntensity={bright || bakeryBaking ? 1.55 : hi ? 0.95 : 0.48}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <sphereGeometry args={[0.19, 12, 12]} />
          <meshStandardMaterial
            color="#fff6e6"
            emissive="#ffe29e"
            emissiveIntensity={0.58}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 0.94, 0]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshStandardMaterial
            color="#ff3b6b"
            emissive="#ff2a5e"
            emissiveIntensity={bright || bakeryBaking ? 2.4 : 1.2}
            roughness={0.18}
          />
        </mesh>
        <sprite position={[0, 0.65, 0]} scale={[2.1, 2.1, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color="#ffd166"
            transparent
            opacity={hi || bright || bakeryBaking ? 0.78 : 0.36}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>

      {/* Illuminated "VAISHNAVEE'S BAKERY" fascia signboard */}
      <mesh position={[0, 2.02, 0.88]}>
        <boxGeometry args={[2.32, 0.58, 0.1]} />
        <meshStandardMaterial
          map={textures.bakerySign}
          emissive="#ffcf78"
          emissiveMap={textures.bakerySign}
          emissiveIntensity={bright || bakeryBaking ? 2.05 : hi ? 1.5 : 1.08}
          roughness={0.32}
        />
      </mesh>

      {/* Butter-yellow & raspberry-pink striped scalloped awning */}
      <mesh position={[0, 1.45, 1.08]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[2.58, 0.08, 0.88]} />
        <meshStandardMaterial map={textures.bakeryAwning} roughness={0.72} />
      </mesh>

      {/* Twinkling fairy lights draped along awning edge */}
      {fairyColors.map((col, i) => {
        const fx = -1.14 + (i / (fairyColors.length - 1)) * 2.28;
        const fy = 1.24 - Math.sin((i / (fairyColors.length - 1)) * Math.PI) * 0.09;
        return (
          <mesh key={i} position={[fx, fy, 1.46]}>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshStandardMaterial
              ref={(el) => {
                fairyRefs.current[i] = el;
              }}
              color={col}
              emissive={col}
              emissiveIntensity={1.7}
            />
          </mesh>
        );
      })}

      {/* Glowing bakery showcase windows pulsing warm oven light */}
      <mesh position={[-0.78, 0.8, 0.8]}>
        <boxGeometry args={[0.68, 0.86, 0.06]} />
        <meshStandardMaterial
          ref={leftWinMatRef}
          color="#fff1c9"
          emissive="#ffbe55"
          emissiveIntensity={1.5}
        />
      </mesh>
      <mesh position={[0.78, 0.8, 0.8]}>
        <boxGeometry args={[0.68, 0.86, 0.06]} />
        <meshStandardMaterial
          ref={rightWinMatRef}
          color="#fff1c9"
          emissive="#ffbe55"
          emissiveIntensity={1.5}
        />
      </mesh>

      {/* Warm glowing doorway interior backing */}
      <mesh position={[0, 0.72, 0.78]}>
        <planeGeometry args={[0.56, 1.12]} />
        <meshBasicMaterial color="#ffe5a3" />
      </mesh>
      {/* Swinging hinged wooden bakery entry door */}
      <group ref={doorPivotRef} position={[-0.28, 0.72, 0.8]}>
        <mesh position={[0.28, 0, 0]}>
          <boxGeometry args={[0.56, 1.12, 0.06]} />
          <meshStandardMaterial color="#70354b" roughness={0.58} />
        </mesh>
        <mesh position={[0.28, 0.16, 0.035]}>
          <boxGeometry args={[0.34, 0.42, 0.02]} />
          <meshStandardMaterial
            color="#ffeab0"
            emissive="#ffd166"
            emissiveIntensity={1.6}
          />
        </mesh>
        {/* Tiny brass doorknob */}
        <mesh position={[0.48, -0.04, 0.05]}>
          <sphereGeometry args={[0.035, 6, 6]} />
          <meshStandardMaterial color="#f5cf7a" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Warm doorway light spill onto front terrace */}
      <mesh ref={doorSpillRef} position={[0, 0.19, 1.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 0.96]} />
        <meshBasicMaterial
          color="#ffcf70"
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Swinging Brass Shop Door Bell */}
      <group ref={bellRef} position={[0, 1.38, 0.94]}>
        <mesh position={[0, -0.06, 0]}>
          <coneGeometry args={[0.08, 0.12, 10]} />
          <meshStandardMaterial color="#ffd885" roughness={0.22} metalness={0.9} />
        </mesh>
        <mesh position={[0, -0.13, 0]}>
          <sphereGeometry args={[0.03, 6, 6]} />
          <meshStandardMaterial color="#e09a38" roughness={0.3} metalness={0.85} />
        </mesh>
      </group>

      {/* Cute sidewalk flower planter boxes */}
      {[-0.82, 0.88].map((px, i) => (
        <group key={i} position={[px, 0.24, 1.24]}>
          <mesh>
            <boxGeometry args={[0.62, 0.18, 0.28]} />
            <meshStandardMaterial color="#6e4444" roughness={0.8} />
          </mesh>
          <mesh position={[-0.16, 0.14, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#f59bb8" emissive="#e86f99" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.095, 8, 8]} />
            <meshStandardMaterial color="#ffd166" emissive="#f5b841" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0.16, 0.14, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#fff0dc" emissive="#ffd8a8" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}

      {/* Rotating Spring-Animated 3D Pastry Display Pedestal (swaps to chosen pastry!) */}
      <group position={[-1.32, 0.16, 1.26]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.045, 0.07, 0.2, 8]} />
          <meshStandardMaterial color="#c99c52" metalness={0.85} roughness={0.28} />
        </mesh>
        <group ref={pedestalRef}>
          <mesh position={[0, 0.21, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.04, 14]} />
            <meshStandardMaterial color="#fff5e8" roughness={0.4} />
          </mesh>
          <DisplayPastryModel pastry={activePastry} />
        </group>
      </group>

      {/* Expanding golden terrace ripple on treat serve / bake */}
      <mesh ref={rippleRef} position={[0, 0.19, 0.3]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[1.6, 1.82, 36]} />
        <meshBasicMaterial
          color="#ffd166"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {hi && (
        <mesh position={[0, 0.04, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.3, 2.6, 36]} />
          <meshBasicMaterial color="#ffcf6e" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}
      <FloatingMarker
        y={5.45}
        color="#ffcf6e"
        active={hi}
        textures={textures}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

function DreamTower({
  textures,
  isSelected,
  onSelect,
  celebrationPhase,
  reducedMotion,
}: {
  textures: ProceduralTexturePack;
  isSelected: boolean;
  onSelect: () => void;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const ringRef = useRef<THREE.Mesh>(null);
  const bright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
  const hi = hovered || isSelected;

  useFrame((state) => {
    if (ringRef.current && !reducedMotion) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.65;
    }
  });

  const skyMat = textures.skyscraper[0];

  return (
    <group
      name="landmark-dream-tower"
      position={[-7.6, 0, -7.2]}
      rotation={[0, 0.38, 0]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Grand stepped marble plaza base */}
      <mesh position={[0, 0.16, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.55, 2.8, 0.32, 8]} />
        <meshStandardMaterial color="#1d274d" roughness={0.58} metalness={0.38} />
      </mesh>
      {/* Tier 1 wide Art-Deco base shaft */}
      <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 4.6, 2.8]} />
        <meshStandardMaterial
          map={skyMat.map}
          emissive="#56e0f5"
          emissiveMap={skyMat.emissiveMap}
          emissiveIntensity={bright ? 2.4 : hi ? 1.55 : 1.05}
          roughness={0.22}
          metalness={0.72}
        />
      </mesh>
      {/* Tier 1 cyan glowing trim collar */}
      <mesh position={[0, 4.95, 0]}>
        <boxGeometry args={[3.0, 0.16, 3.0]} />
        <meshStandardMaterial
          color="#56e0f5"
          emissive="#56e0f5"
          emissiveIntensity={bright ? 3.2 : 1.8}
        />
      </mesh>
      {/* Tier 2 sleek glass shaft */}
      <mesh position={[0, 6.85, 0]} castShadow>
        <boxGeometry args={[2.0, 3.65, 2.0]} />
        <meshStandardMaterial
          map={skyMat.map}
          emissive="#7be8ff"
          emissiveMap={skyMat.emissiveMap}
          emissiveIntensity={bright ? 2.5 : hi ? 1.65 : 1.15}
          roughness={0.18}
          metalness={0.8}
        />
      </mesh>
      {/* Vertical corner brass fins */}
      {[
        [-1.02, -1.02],
        [1.02, -1.02],
        [-1.02, 1.02],
        [1.02, 1.02],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 6.8, cz]}>
          <boxGeometry args={[0.16, 3.9, 0.16]} />
          <meshStandardMaterial color="#e0b565" roughness={0.22} metalness={0.88} />
        </mesh>
      ))}
      {/* Glowing circular observation sky-deck */}
      <mesh position={[0, 8.85, 0]}>
        <cylinderGeometry args={[1.45, 1.25, 0.42, 24]} />
        <meshStandardMaterial color="#1f2d5e" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh ref={ringRef} position={[0, 9.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.08, 10, 36]} />
        <meshStandardMaterial
          color="#56e0f5"
          emissive="#56e0f5"
          emissiveIntensity={bright ? 3.4 : 2.1}
        />
      </mesh>
      {/* Glass dome crown */}
      <mesh position={[0, 9.45, 0]}>
        <sphereGeometry args={[0.92, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#a8efff"
          emissive="#47c7f5"
          emissiveIntensity={bright ? 2.2 : 0.95}
          roughness={0.12}
          metalness={0.5}
        />
      </mesh>
      {/* Dream Spire needle */}
      <mesh position={[0, 11.15, 0]}>
        <cylinderGeometry args={[0.04, 0.18, 2.2, 12]} />
        <meshStandardMaterial color="#e5edf7" roughness={0.2} metalness={0.92} />
      </mesh>
      <mesh position={[0, 12.35, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#e0fbff"
          emissive="#56e0f5"
          emissiveIntensity={3.0}
        />
      </mesh>

      {hi && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.9, 3.25, 40]} />
          <meshBasicMaterial color="#56e0f5" transparent opacity={0.82} side={THREE.DoubleSide} />
        </mesh>
      )}
      <FloatingMarker
        y={13.5}
        color="#56e0f5"
        active={hi}
        textures={textures}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

function HappinessPark({
  textures,
  isSelected,
  onSelect,
  celebrationPhase,
  reducedMotion,
}: {
  textures: ProceduralTexturePack;
  isSelected: boolean;
  onSelect: () => void;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const starRef = useRef<THREE.Mesh>(null);
  const bright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
  const hi = hovered || isSelected;

  useFrame((state) => {
    if (starRef.current && !reducedMotion) {
      starRef.current.rotation.y = state.clock.elapsedTime * 1.2;
    }
  });

  const ornamentColors = ['#ffd166', '#f59bb8', '#56e0f5', '#ff8577', '#ffffff'];

  return (
    <group
      name="landmark-happiness-park"
      position={[7.6, 0, 7.2]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Lush circular lawn mound */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[3.35, 3.55, 0.1, 36]} />
        <meshStandardMaterial
          map={textures.parkGrass}
          roughness={0.9}
          metalness={0.04}
        />
      </mesh>
      {/* Warm stone park rim */}
      <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.38, 0.09, 8, 40]} />
        <meshStandardMaterial color="#8c839c" roughness={0.7} />
      </mesh>
      {/* Glowing miniature pond */}
      <mesh position={[1.15, 0.115, 1.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.05, 24]} />
        <meshStandardMaterial
          color="#30a5d8"
          emissive="#1e6fa3"
          emissiveIntensity={0.45}
          roughness={0.12}
          metalness={0.78}
        />
      </mesh>
      {/* Wooden footbridge arch over pond edge */}
      <mesh position={[0.4, 0.2, 0.72]} rotation={[0, -0.5, 0]} castShadow>
        <boxGeometry args={[1.1, 0.1, 0.48]} />
        <meshStandardMaterial color="#8c5a44" roughness={0.82} />
      </mesh>
      {/* Park wooden benches */}
      {[
        [-1.65, 1.35, 0.8],
        [-1.3, -1.65, 2.3],
      ].map(([bx, bz, ry], i) => (
        <group key={i} position={[bx, 0.1, bz]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[0.85, 0.06, 0.3]} />
            <meshStandardMaterial color="#9c6a4a" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.32, -0.13]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[0.85, 0.22, 0.05]} />
            <meshStandardMaterial color="#85583c" roughness={0.78} />
          </mesh>
        </group>
      ))}
      {/* Grand Festive New Year Evergreen Tree */}
      <group position={[-0.4, 0.1, -0.3]}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.32, 0.76, 8]} />
          <meshStandardMaterial color="#593c32" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow>
          <coneGeometry args={[1.38, 1.9, 9]} />
          <meshStandardMaterial color="#1f6f62" roughness={0.78} />
        </mesh>
        <mesh position={[0, 2.45, 0]} castShadow>
          <coneGeometry args={[1.05, 1.65, 9]} />
          <meshStandardMaterial color="#25806f" roughness={0.76} />
        </mesh>
        <mesh position={[0, 3.4, 0]} castShadow>
          <coneGeometry args={[0.7, 1.3, 9]} />
          <meshStandardMaterial color="#2e9682" roughness={0.74} />
        </mesh>
        {/* Glowing baubles spiraling around the tree */}
        {Array.from({ length: 18 }).map((_, i) => {
          const frac = i / 17;
          const ang = i * 2.05;
          const rad = (1 - frac * 0.68) * 1.16;
          const oy = 0.85 + frac * 2.7;
          const col = ornamentColors[i % ornamentColors.length];
          return (
            <mesh key={i} position={[Math.cos(ang) * rad, oy, Math.sin(ang) * rad]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshStandardMaterial
                color={col}
                emissive={col}
                emissiveIntensity={bright ? 3.2 : 2.1}
              />
            </mesh>
          );
        })}
        {/* Golden topper star */}
        <mesh ref={starRef} position={[0, 4.22, 0]}>
          <octahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial
            color="#fff2b8"
            emissive="#ffd166"
            emissiveIntensity={bright ? 3.5 : 2.5}
          />
        </mesh>
        <sprite position={[0, 4.22, 0]} scale={[1.8, 1.8, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color="#ffd166"
            transparent
            opacity={0.75}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>

      {hi && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.5, 3.82, 42]} />
          <meshBasicMaterial color="#7ce0b5" transparent opacity={0.82} side={THREE.DoubleSide} />
        </mesh>
      )}
      <FloatingMarker
        y={5.75}
        color="#7ce0b5"
        active={hi}
        textures={textures}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

function WishStation({
  textures,
  isSelected,
  onSelect,
  celebrationPhase,
  reducedMotion,
}: {
  textures: ProceduralTexturePack;
  isSelected: boolean;
  onSelect: () => void;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const armillaryRef = useRef<THREE.Group>(null);
  const bright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
  const hi = hovered || isSelected;

  useFrame((state) => {
    if (armillaryRef.current && !reducedMotion) {
      armillaryRef.current.rotation.y = state.clock.elapsedTime * 0.55;
      armillaryRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.4) * 0.25;
    }
  });

  return (
    <group
      name="landmark-wish-station"
      position={[7.6, 0, -7.6]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Circular terraced observatory deck */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.55, 2.8, 0.28, 24]} />
        <meshStandardMaterial color="#342b52" roughness={0.62} metalness={0.28} />
      </mesh>
      {/* Brass terrace balustrade ring */}
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.45, 0.06, 8, 32]} />
        <meshStandardMaterial color="#d8ab5b" roughness={0.3} metalness={0.85} />
      </mesh>
      {/* 6 delicate marble columns supporting the golden pavilion dome */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.48, 1.38, Math.sin(a) * 1.48]}
            castShadow
          >
            <cylinderGeometry args={[0.12, 0.16, 2.2, 10]} />
            <meshStandardMaterial color="#d8cfe2" roughness={0.55} metalness={0.18} />
          </mesh>
        );
      })}
      {/* Warm glowing wishing lantern altar in the center */}
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.62, 0.74, 0.88, 16]} />
        <meshStandardMaterial
          color="#fff1c4"
          emissive="#ffcb6b"
          emissiveIntensity={bright ? 3.2 : hi ? 2.6 : 1.9}
          roughness={0.25}
        />
      </mesh>
      {/* Dome cornice ring */}
      <mesh position={[0, 2.52, 0]}>
        <cylinderGeometry args={[1.72, 1.65, 0.22, 24]} />
        <meshStandardMaterial color="#c99c52" roughness={0.28} metalness={0.85} />
      </mesh>
      {/* Translucent starry indigo glass dome */}
      <mesh position={[0, 2.58, 0]}>
        <sphereGeometry args={[1.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#6762a8"
          emissive="#3b347a"
          emissiveIntensity={0.65}
          roughness={0.18}
          metalness={0.55}
        />
      </mesh>
      {/* Rotating brass armillary / wishing star sculpture on top */}
      <group ref={armillaryRef} position={[0, 4.65, 0]}>
        <mesh>
          <torusGeometry args={[0.58, 0.045, 8, 28]} />
          <meshStandardMaterial color="#ffd885" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0.4, 0]}>
          <torusGeometry args={[0.48, 0.038, 8, 24]} />
          <meshStandardMaterial color="#f59bb8" roughness={0.24} metalness={0.82} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial
            color="#fff6cc"
            emissive="#ffd166"
            emissiveIntensity={3.0}
          />
        </mesh>
      </group>
      <sprite position={[0, 4.65, 0]} scale={[2.1, 2.1, 1]}>
        <spriteMaterial
          map={textures.glowSprite}
          color="#ffe08a"
          transparent
          opacity={hi ? 0.92 : 0.65}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {hi && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.85, 3.18, 40]} />
          <meshBasicMaterial color="#ffe08a" transparent opacity={0.84} side={THREE.DoubleSide} />
        </mesh>
      )}
      <FloatingMarker
        y={6.1}
        color="#ffe08a"
        active={hi}
        textures={textures}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

function StarlightFerrisWheel({
  textures,
  isSelected,
  onSelect,
  celebrationPhase,
  ferrisSpinTrigger,
  reducedMotion,
}: {
  textures: ProceduralTexturePack;
  isSelected: boolean;
  onSelect: () => void;
  celebrationPhase: CelebrationPhase;
  ferrisSpinTrigger: number;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const wheelRef = useRef<THREE.Group>(null);
  const gondolaRefs = useRef<(THREE.Group | null)[]>([]);
  const spinBoostRef = useRef(0);
  const lastTriggerRef = useRef(0);
  const bright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
  const hi = hovered || isSelected;
  const WHEEL_RADIUS = 3.65;
  const HUB_Y = 4.95;
  const GONDOLA_COLORS = ['#f79bb8', '#ffd166', '#56e0f5', '#c084fc', '#7ce0b5'];

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (ferrisSpinTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = ferrisSpinTrigger;
      spinBoostRef.current = 3.4;
    }
    if (spinBoostRef.current > 0) {
      spinBoostRef.current = Math.max(0, spinBoostRef.current - dt);
    }

    if (wheelRef.current && !reducedMotion) {
      const spd = bright ? 0.55 : 0.24 + spinBoostRef.current * 0.48;
      wheelRef.current.rotation.z += dt * spd;
      // Keep every gondola upright as the wheel spins!
      gondolaRefs.current.forEach((g) => {
        if (g) g.rotation.z = -wheelRef.current!.rotation.z;
      });
    }
  });

  return (
    <group
      name="landmark-ferris-wheel"
      position={[14.4, 0, 11.8]}
      rotation={[0, -0.78, 0]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Floating Wooden Boardwalk Pier deck reaching over the harbor moat */}
      <mesh position={[0, -0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.8, 0.22, 6.2]} />
        <meshStandardMaterial color="#593c34" roughness={0.82} />
      </mesh>
      {/* Pier timber support pilings resting in the moat water */}
      {[
        [-2.0, -2.5],
        [2.0, -2.5],
        [-2.0, 2.5],
        [2.0, 2.5],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, -0.58, pz]}>
          <cylinderGeometry args={[0.16, 0.19, 1.05, 8]} />
          <meshStandardMaterial color="#3c2a24" roughness={0.9} />
        </mesh>
      ))}
      {/* Brass edge trim along boardwalk */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[4.88, 0.05, 6.28]} />
        <meshStandardMaterial color="#c99c52" roughness={0.38} metalness={0.75} />
      </mesh>

      {/* Pier warm globe corner lanterns */}
      {[
        [-2.15, 2.8],
        [2.15, 2.8],
        [-2.15, -2.8],
        [2.15, -2.8],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0.08, lz]}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.04, 0.055, 1.1, 6]} />
            <meshStandardMaterial color="#2a2d45" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.14, 0]}>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial
              color="#fff3cc"
              emissive="#ffd166"
              emissiveIntensity={bright || spinBoostRef.current > 0 ? 3.2 : 2.1}
            />
          </mesh>
        </group>
      ))}

      {/* Sturdy twin A-frame support legs */}
      {[-0.65, 0.65].map((zOff, i) => (
        <group key={i} position={[0, 0, zOff]}>
          <mesh position={[-1.15, 2.52, 0]} rotation={[0, 0, -0.22]} castShadow>
            <boxGeometry args={[0.24, 5.15, 0.22]} />
            <meshStandardMaterial color="#d8cfe6" roughness={0.35} metalness={0.68} />
          </mesh>
          <mesh position={[1.15, 2.52, 0]} rotation={[0, 0, 0.22]} castShadow>
            <boxGeometry args={[0.24, 5.15, 0.22]} />
            <meshStandardMaterial color="#d8cfe6" roughness={0.35} metalness={0.68} />
          </mesh>
        </group>
      ))}

      {/* Rotating Twin-Rimmed Illuminated Wheel */}
      <group ref={wheelRef} position={[0, HUB_Y, 0]}>
        {/* Outer glowing wheel rims */}
        <mesh position={[0, 0, -0.45]}>
          <torusGeometry args={[WHEEL_RADIUS, 0.09, 10, 42]} />
          <meshStandardMaterial
            color="#fff2d6"
            emissive={hi || bright || spinBoostRef.current > 0 ? '#ffd166' : '#f59bb8'}
            emissiveIntensity={bright || spinBoostRef.current > 0 ? 2.6 : 1.35}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>
        <mesh position={[0, 0, 0.45]}>
          <torusGeometry args={[WHEEL_RADIUS, 0.09, 10, 42]} />
          <meshStandardMaterial
            color="#fff2d6"
            emissive={hi || bright || spinBoostRef.current > 0 ? '#ffd166' : '#56e0f5'}
            emissiveIntensity={bright || spinBoostRef.current > 0 ? 2.6 : 1.35}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>
        {/* Inner decorative ring */}
        <mesh>
          <torusGeometry args={[WHEEL_RADIUS * 0.62, 0.055, 8, 36]} />
          <meshStandardMaterial
            color="#ffe5a3"
            emissive="#ffd166"
            emissiveIntensity={1.1}
          />
        </mesh>
        {/* Glowing Center Hub Star */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 1.28, 16]} />
          <meshStandardMaterial
            color="#ffe6a8"
            emissive="#ffd166"
            emissiveIntensity={bright ? 3.0 : 1.8}
            roughness={0.22}
            metalness={0.75}
          />
        </mesh>

        {/* 10 Spokes & Hanging Pastel Illuminated Gondolas */}
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          const gx = Math.cos(a) * WHEEL_RADIUS;
          const gy = Math.sin(a) * WHEEL_RADIUS;
          const col = GONDOLA_COLORS[i % GONDOLA_COLORS.length];
          return (
            <group key={i}>
              <mesh position={[gx * 0.5, gy * 0.5, 0]} rotation={[0, 0, a + Math.PI / 2]}>
                <boxGeometry args={[0.055, WHEEL_RADIUS, 0.055]} />
                <meshStandardMaterial color="#e5edf7" roughness={0.3} metalness={0.8} />
              </mesh>
              <group
                ref={(el) => {
                  gondolaRefs.current[i] = el;
                }}
                position={[gx, gy, 0]}
              >
                <mesh position={[0, -0.34, 0]}>
                  <boxGeometry args={[0.56, 0.44, 0.66]} />
                  <meshStandardMaterial
                    color={col}
                    emissive={col}
                    emissiveIntensity={bright || spinBoostRef.current > 0 ? 1.8 : 0.9}
                    roughness={0.3}
                  />
                </mesh>
                <mesh position={[0, -0.14, 0]}>
                  <cylinderGeometry args={[0.26, 0.34, 0.14, 8]} />
                  <meshStandardMaterial color="#fff5e6" roughness={0.4} />
                </mesh>
                <mesh position={[0, -0.02, 0]}>
                  <sphereGeometry args={[0.06, 6, 6]} />
                  <meshStandardMaterial color="#ffe5a3" emissive="#ffd166" emissiveIntensity={2.5} />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>

      {hi && (
        <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.8, 3.15, 36]} />
          <meshBasicMaterial color="#f59bb8" transparent opacity={0.82} side={THREE.DoubleSide} />
        </mesh>
      )}
      <FloatingMarker
        y={9.9}
        color="#f59bb8"
        active={hi}
        textures={textures}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

export function InteractiveLocations({
  textures,
  selectedId,
  onSelectLocation,
  celebrationPhase,
  bakeryBurstTrigger,
  bakeryBellTrigger,
  bakeryBaking,
  activePastry,
  cafeSteamTrigger,
  ferrisSpinTrigger,
  reducedMotion,
}: InteractiveLocationsProps) {
  // Keep reference to definitions cleanly used
  void INTERACTIVE_LOCATIONS;

  return (
    <group name="interactive-landmarks">
      <MemoryCafe
        textures={textures}
        isSelected={selectedId === 'memory-cafe'}
        onSelect={() => onSelectLocation('memory-cafe')}
        celebrationPhase={celebrationPhase}
        cafeSteamTrigger={cafeSteamTrigger}
        reducedMotion={reducedMotion}
      />
      <VaishnaveesBakery
        textures={textures}
        isSelected={selectedId === 'bakery'}
        onSelect={() => onSelectLocation('bakery')}
        celebrationPhase={celebrationPhase}
        bakeryBurstTrigger={bakeryBurstTrigger}
        bakeryBellTrigger={bakeryBellTrigger}
        bakeryBaking={bakeryBaking}
        activePastry={activePastry}
        reducedMotion={reducedMotion}
      />
      <DreamTower
        textures={textures}
        isSelected={selectedId === 'dream-tower'}
        onSelect={() => onSelectLocation('dream-tower')}
        celebrationPhase={celebrationPhase}
        reducedMotion={reducedMotion}
      />
      <HappinessPark
        textures={textures}
        isSelected={selectedId === 'happiness-park'}
        onSelect={() => onSelectLocation('happiness-park')}
        celebrationPhase={celebrationPhase}
        reducedMotion={reducedMotion}
      />
      <WishStation
        textures={textures}
        isSelected={selectedId === 'wish-station'}
        onSelect={() => onSelectLocation('wish-station')}
        celebrationPhase={celebrationPhase}
        reducedMotion={reducedMotion}
      />
      <StarlightFerrisWheel
        textures={textures}
        isSelected={selectedId === 'ferris-wheel'}
        onSelect={() => onSelectLocation('ferris-wheel')}
        celebrationPhase={celebrationPhase}
        ferrisSpinTrigger={ferrisSpinTrigger}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}
