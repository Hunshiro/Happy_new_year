import { useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { INTERACTIVE_LOCATIONS } from './cityLayout';
import { CelebrationPhase, LocationId } from '../types/city';
import { ProceduralTexturePack } from '../utils/textures';

interface InteractiveLocationsProps {
  textures: ProceduralTexturePack;
  selectedId: LocationId | null;
  onSelectLocation: (id: LocationId) => void;
  celebrationPhase: CelebrationPhase;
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
  reducedMotion,
}: {
  textures: ProceduralTexturePack;
  isSelected: boolean;
  onSelect: () => void;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const bright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
  const hi = hovered || isSelected;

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

      {hi && (
        <mesh position={[0, 0.04, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.55, 2.85, 36]} />
          <meshBasicMaterial color="#f59bb8" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}
      <FloatingMarker
        y={4.25}
        color="#f59bb8"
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

export function InteractiveLocations({
  textures,
  selectedId,
  onSelectLocation,
  celebrationPhase,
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
    </group>
  );
}
