import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SECRET_HEARTS } from './cityLayout';
import { ProceduralTexturePack } from '../utils/textures';
import { SecretHeartDef } from '../types/city';

interface SecretHeartsProps {
  textures: ProceduralTexturePack;
  foundIds: string[];
  onFindHeart: (heart: SecretHeartDef) => void;
  reducedMotion: boolean;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const x = 0;
  const y = 0;
  shape.moveTo(x, y + 0.14);
  shape.bezierCurveTo(x, y + 0.26, x - 0.2, y + 0.26, x - 0.2, y + 0.1);
  shape.bezierCurveTo(x - 0.2, y - 0.04, x, y - 0.14, x, y - 0.24);
  shape.bezierCurveTo(x, y - 0.14, x + 0.2, y - 0.04, x + 0.2, y + 0.1);
  shape.bezierCurveTo(x + 0.2, y + 0.26, x, y + 0.26, x, y + 0.14);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function HeartMesh({
  heart,
  heartGeo,
  textures,
  onFind,
  reducedMotion,
}: {
  heart: SecretHeartDef;
  heartGeo: THREE.ExtrudeGeometry;
  textures: ProceduralTexturePack;
  onFind: () => void;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const phase = heart.position[0] * 1.7 + heart.position[2];
    ref.current.position.y =
      heart.position[1] + (reducedMotion ? 0 : Math.sin(t * 2.4 + phase) * 0.14);
    ref.current.rotation.y = reducedMotion ? 0 : t * 1.35 + phase;
    ref.current.scale.setScalar(hovered ? 1.35 : 1.0);
  });

  return (
    <group
      ref={ref}
      position={heart.position}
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
        onFind();
      }}
    >
      <mesh geometry={heartGeo}>
        <meshStandardMaterial
          color="#ff6b9d"
          emissive="#ff2e7a"
          emissiveIntensity={hovered ? 3.2 : 2.1}
          roughness={0.22}
          metalness={0.4}
        />
      </mesh>
      <sprite scale={[hovered ? 1.7 : 1.2, hovered ? 1.7 : 1.2, 1]}>
        <spriteMaterial
          map={textures.glowSprite}
          color="#ff77aa"
          transparent
          opacity={hovered ? 0.92 : 0.62}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

export function SecretHearts({
  textures,
  foundIds,
  onFindHeart,
  reducedMotion,
}: SecretHeartsProps) {
  const heartGeo = useMemo(() => createHeartGeometry(), []);

  useEffect(() => {
    return () => {
      heartGeo.dispose();
    };
  }, [heartGeo]);

  return (
    <group name="secret-hearts">
      {SECRET_HEARTS.filter((h) => !foundIds.includes(h.id)).map((heart) => (
        <HeartMesh
          key={heart.id}
          heart={heart}
          heartGeo={heartGeo}
          textures={textures}
          onFind={() => onFindHeart(heart)}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}
