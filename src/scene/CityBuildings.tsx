import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CITY_BUILDINGS, CITY_TREES, ISLAND_RADIUS, PLAZA_RADIUS, RING_ROAD_INNER, RING_ROAD_OUTER } from './cityLayout';
import { ProceduralTexturePack } from '../utils/textures';
import { CelebrationPhase } from '../types/city';

interface CityBuildingsProps {
  textures: ProceduralTexturePack;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function CityBuildings({
  textures,
  celebrationPhase,
  reducedMotion,
}: CityBuildingsProps) {
  const resMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const skyMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const pineTopRef = useRef<THREE.InstancedMesh>(null);
  const roundTopRef = useRef<THREE.InstancedMesh>(null);

  const pineTrees = useMemo(() => CITY_TREES.filter((t) => t.pine), []);
  const roundTrees = useMemo(() => CITY_TREES.filter((t) => !t.pine), []);

  // Build shared PBR materials for residential facades & skyscraper glass
  const { resMaterials, skyMaterials, roofGeo, pyramidRoofGeo } = useMemo(() => {
    const resMats = textures.residential.map(
      (pair) =>
        new THREE.MeshStandardMaterial({
          map: pair.map,
          emissive: new THREE.Color('#ffcf78'),
          emissiveMap: pair.emissiveMap,
          emissiveIntensity: 0.95,
          roughness: 0.72,
          metalness: 0.12,
        }),
    );

    const skyMats = textures.skyscraper.map(
      (pair) =>
        new THREE.MeshStandardMaterial({
          map: pair.map,
          emissive: new THREE.Color('#ffffff'),
          emissiveMap: pair.emissiveMap,
          emissiveIntensity: 1.05,
          roughness: 0.24,
          metalness: 0.65,
        }),
    );

    const rGeo = new THREE.ConeGeometry(0.76, 1.0, 4);
    rGeo.rotateY(Math.PI / 4);
    const pGeo = new THREE.ConeGeometry(0.72, 1.1, 4);
    pGeo.rotateY(Math.PI / 4);

    return {
      resMaterials: resMats,
      skyMaterials: skyMats,
      roofGeo: rGeo,
      pyramidRoofGeo: pGeo,
    };
  }, [textures]);

  useEffect(() => {
    resMatsRef.current = resMaterials;
    skyMatsRef.current = skyMaterials;
    return () => {
      resMaterials.forEach((m) => m.dispose());
      skyMaterials.forEach((m) => m.dispose());
      roofGeo.dispose();
      pyramidRoofGeo.dispose();
    };
  }, [resMaterials, skyMaterials, roofGeo, pyramidRoofGeo]);

  // Populate instanced trees (trunks, pine cones, round crowns) with per-instance color tint
  useEffect(() => {
    if (trunkRef.current) {
      CITY_TREES.forEach((t, i) => {
        _dummy.position.set(t.x, 0.36 * t.scale, t.z);
        _dummy.rotation.set(0, i * 0.7, 0);
        _dummy.scale.set(t.scale, t.scale, t.scale);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();
    }

    if (pineTopRef.current) {
      pineTrees.forEach((t, i) => {
        _dummy.position.set(t.x, 1.12 * t.scale, t.z);
        _dummy.rotation.set(0, i * 0.9, 0);
        _dummy.scale.set(t.scale, t.scale * 1.12, t.scale);
        _dummy.updateMatrix();
        pineTopRef.current!.setMatrixAt(i, _dummy.matrix);
        _color.set(t.tint);
        pineTopRef.current!.setColorAt(i, _color);
      });
      pineTopRef.current.instanceMatrix.needsUpdate = true;
      if (pineTopRef.current.instanceColor) pineTopRef.current.instanceColor.needsUpdate = true;
      pineTopRef.current.computeBoundingSphere();
    }

    if (roundTopRef.current) {
      roundTrees.forEach((t, i) => {
        _dummy.position.set(t.x, 1.05 * t.scale, t.z);
        _dummy.rotation.set(0, i * 1.1, 0);
        _dummy.scale.set(t.scale * 1.05, t.scale * 0.92, t.scale * 1.05);
        _dummy.updateMatrix();
        roundTopRef.current!.setMatrixAt(i, _dummy.matrix);
        _color.set(t.tint);
        roundTopRef.current!.setColorAt(i, _color);
      });
      roundTopRef.current.instanceMatrix.needsUpdate = true;
      if (roundTopRef.current.instanceColor) roundTopRef.current.instanceColor.needsUpdate = true;
      roundTopRef.current.computeBoundingSphere();
    }
  }, [pineTrees, roundTrees]);

  // Animate subtle window flicker, celebration dimming/illumination wave, and gentle tree sway
  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    const targetBase =
      celebrationPhase === 'dimming'
        ? 0.14
        : celebrationPhase === 'countdown'
        ? 0.24
        : celebrationPhase === 'finale' || celebrationPhase === 'complete'
        ? 2.25
        : 0.98;

    resMatsRef.current.forEach((mat, i) => {
      const flicker = reducedMotion ? 0 : Math.sin(t * (1.2 + i * 0.45) + i * 2.1) * 0.07;
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        Math.max(0.05, targetBase + flicker),
        celebrationPhase === 'finale' ? 7 : 3.2,
        dt,
      );
    });

    skyMatsRef.current.forEach((mat, i) => {
      const flicker = reducedMotion ? 0 : Math.sin(t * (0.9 + i * 0.35) + i * 1.7) * 0.08;
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        Math.max(0.08, targetBase * 1.1 + flicker),
        celebrationPhase === 'finale' ? 7 : 3.2,
        dt,
      );
    });

    // Subtle tree wind sway (skip when reducedMotion)
    if (!reducedMotion && pineTopRef.current && roundTopRef.current) {
      pineTrees.forEach((tree, i) => {
        const sway = Math.sin(t * 1.1 + i * 0.9) * 0.045;
        _dummy.position.set(tree.x, 1.12 * tree.scale, tree.z);
        _dummy.rotation.set(sway, i * 0.9, sway * 0.6);
        _dummy.scale.set(tree.scale, tree.scale * 1.12, tree.scale);
        _dummy.updateMatrix();
        pineTopRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      pineTopRef.current.instanceMatrix.needsUpdate = true;

      roundTrees.forEach((tree, i) => {
        const sway = Math.cos(t * 0.95 + i * 1.2) * 0.05;
        _dummy.position.set(tree.x, 1.05 * tree.scale, tree.z);
        _dummy.rotation.set(sway * 0.7, i * 1.1, sway);
        _dummy.scale.set(tree.scale * 1.05, tree.scale * 0.92, tree.scale * 1.05);
        _dummy.updateMatrix();
        roundTopRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      roundTopRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Ring road dashed line segments around centerpiece
  const roadDashes = useMemo(() => {
    const dashes: { x: number; z: number; rotY: number }[] = [];
    const count = 32;
    const r = (RING_ROAD_INNER + RING_ROAD_OUTER) / 2;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      dashes.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, rotY: -a });
    }
    return dashes;
  }, []);

  return (
    <group name="city-world-base">
      {/* Stepped Diorama Island Plinth */}
      <mesh position={[0, -0.55, 0]} receiveShadow>
        <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS - 1.1, 1.1, 64]} />
        <meshStandardMaterial color="#181c38" roughness={0.78} metalness={0.18} />
      </mesh>
      {/* Stone retaining rim */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <torusGeometry args={[ISLAND_RADIUS - 0.12, 0.24, 12, 72]} />
        <meshStandardMaterial color="#3c3f63" roughness={0.62} metalness={0.32} />
      </mesh>
      {/* Decorative brushed brass plinth band */}
      <mesh position={[0, -0.45, 0]}>
        <torusGeometry args={[ISLAND_RADIUS - 0.22, 0.08, 10, 72]} />
        <meshStandardMaterial color="#c99c52" roughness={0.3} metalness={0.85} />
      </mesh>
      {/* Soft top ground deck */}
      <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[ISLAND_RADIUS - 0.2, 64]} />
        <meshStandardMaterial color="#141a33" roughness={0.88} metalness={0.08} />
      </mesh>

      {/* Reflective Twilight Water Halo / Harbor Moat surrounding the diorama */}
      <mesh position={[0, -0.95, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[ISLAND_RADIUS - 0.9, 68, 72]} />
        <meshStandardMaterial
          color="#0a1230"
          roughness={0.18}
          metalness={0.72}
          emissive="#141d46"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Central Cobblestone Square Plaza */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[PLAZA_RADIUS, PLAZA_RADIUS + 0.22, 0.08, 48]} />
        <meshStandardMaterial
          map={textures.plazaCobble}
          roughness={0.68}
          metalness={0.14}
        />
      </mesh>
      {/* Plaza gold inlay curb ring */}
      <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[PLAZA_RADIUS - 0.06, 0.06, 8, 56]} />
        <meshStandardMaterial color="#d8ab5b" roughness={0.32} metalness={0.8} />
      </mesh>

      {/* Asphalt Inner Ring Road (offset >= 0.02 above base to prevent Z-fighting) */}
      <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[RING_ROAD_INNER, RING_ROAD_OUTER, 64]} />
        <meshStandardMaterial color="#1a1f36" roughness={0.82} metalness={0.1} />
      </mesh>

      {/* Dashed Lane Markings on Ring Road */}
      {roadDashes.map((d, i) => (
        <mesh key={i} position={[d.x, 0.032, d.z]} rotation={[0, d.rotY, 0]}>
          <boxGeometry args={[0.07, 0.01, 0.56]} />
          <meshStandardMaterial
            color="#f5d27a"
            emissive="#ffd166"
            emissiveIntensity={0.28}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* Cardinal Connecting Boulevards */}
      <mesh position={[0, 0.02, 11.4]} receiveShadow>
        <boxGeometry args={[1.95, 0.02, 9.2]} />
        <meshStandardMaterial color="#1a1f36" roughness={0.84} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.02, -11.4]} receiveShadow>
        <boxGeometry args={[1.95, 0.02, 9.2]} />
        <meshStandardMaterial color="#1a1f36" roughness={0.84} metalness={0.1} />
      </mesh>
      <mesh position={[11.4, 0.02, 0]} receiveShadow>
        <boxGeometry args={[9.2, 0.02, 1.95]} />
        <meshStandardMaterial color="#1a1f36" roughness={0.84} metalness={0.1} />
      </mesh>
      <mesh position={[-11.4, 0.02, 0]} receiveShadow>
        <boxGeometry args={[9.2, 0.02, 1.95]} />
        <meshStandardMaterial color="#1a1f36" roughness={0.84} metalness={0.1} />
      </mesh>

      {/* Subtle boulevard dashes */}
      {[-14.2, -12.4, -10.6, -8.8, 8.8, 10.6, 12.4, 14.2].map((pos) => (
        <group key={pos}>
          <mesh position={[0, 0.035, pos]}>
            <boxGeometry args={[0.07, 0.01, 0.7]} />
            <meshStandardMaterial color="#e8c876" emissive="#ffd166" emissiveIntensity={0.2} />
          </mesh>
          <mesh position={[pos, 0.035, 0]}>
            <boxGeometry args={[0.7, 0.01, 0.07]} />
            <meshStandardMaterial color="#e8c876" emissive="#ffd166" emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}

      {/* Composite City Buildings (Skyscrapers + Townhouses + Shops) */}
      {CITY_BUILDINGS.map((b) => {
        if (b.kind === 'skyscraper') {
          const mat = skyMaterials[b.texIndex % skyMaterials.length];
          const midH = b.h * 0.68;
          const topH = b.h * 0.32;
          return (
            <group key={b.id} position={[b.x, 0, b.z]} rotation={[0, b.rotY, 0]}>
              {/* Grounded stone podium */}
              <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
                <boxGeometry args={[b.w + 0.24, 0.56, b.d + 0.24]} />
                <meshStandardMaterial color="#1f2544" roughness={0.7} metalness={0.35} />
              </mesh>
              {/* Main glass tower shaft */}
              <mesh position={[0, 0.56 + midH / 2, 0]} material={mat} castShadow receiveShadow>
                <boxGeometry args={[b.w, midH, b.d]} />
              </mesh>
              {/* Terraced setback crown tier */}
              <mesh
                position={[0, 0.56 + midH + topH / 2, 0]}
                material={mat}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[b.w * 0.74, topH, b.d * 0.74]} />
              </mesh>
              {/* Glowing neon architectural cornice band */}
              <mesh position={[0, 0.56 + midH + 0.06, 0]}>
                <boxGeometry args={[b.w * 1.03, 0.12, b.d * 1.03]} />
                <meshStandardMaterial
                  color={b.crownColor || '#56e0f5'}
                  emissive={b.crownColor || '#56e0f5'}
                  emissiveIntensity={celebrationPhase === 'finale' || celebrationPhase === 'complete' ? 2.8 : 1.3}
                  roughness={0.25}
                />
              </mesh>
              {/* Cap parapet */}
              <mesh position={[0, 0.56 + b.h + 0.16, 0]} castShadow>
                <boxGeometry args={[b.w * 0.78, 0.32, b.d * 0.78]} />
                <meshStandardMaterial color={b.roofColor} roughness={0.42} metalness={0.62} />
              </mesh>
              {/* Upper crown halo strip */}
              <mesh position={[0, 0.56 + b.h + 0.36, 0]}>
                <boxGeometry args={[b.w * 0.58, 0.1, b.d * 0.58]} />
                <meshStandardMaterial
                  color={b.crownColor || '#ffd166'}
                  emissive={b.crownColor || '#ffd166'}
                  emissiveIntensity={1.8}
                />
              </mesh>
              {b.hasSpire && (
                <group position={[0, 0.56 + b.h + 0.4, 0]}>
                  <mesh position={[0, 0.85, 0]}>
                    <cylinderGeometry args={[0.04, 0.16, 1.7, 10]} />
                    <meshStandardMaterial color="#d2dce8" roughness={0.22} metalness={0.9} />
                  </mesh>
                  <mesh position={[0, 1.75, 0]}>
                    <sphereGeometry args={[0.11, 10, 10]} />
                    <meshStandardMaterial
                      color={b.crownColor || '#ffd166'}
                      emissive={b.crownColor || '#ffd166'}
                      emissiveIntensity={2.6}
                    />
                  </mesh>
                </group>
              )}
            </group>
          );
        }

        // Residential house or cozy corner shop (5-6 distinct parts)
        const mat = resMaterials[b.texIndex % resMaterials.length];
        return (
          <group key={b.id} position={[b.x, 0, b.z]} rotation={[0, b.rotY, 0]}>
            {/* Stone plinth */}
            <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
              <boxGeometry args={[b.w + 0.16, 0.24, b.d + 0.16]} />
              <meshStandardMaterial color="#313352" roughness={0.8} metalness={0.1} />
            </mesh>
            {/* Main facade box */}
            <mesh position={[0, 0.24 + b.h / 2, 0]} material={mat} castShadow receiveShadow>
              <boxGeometry args={[b.w, b.h, b.d]} />
            </mesh>
            {/* Cornice ledge */}
            <mesh position={[0, 0.24 + b.h, 0]}>
              <boxGeometry args={[b.w + 0.22, 0.16, b.d + 0.22]} />
              <meshStandardMaterial color="#a68f7a" roughness={0.72} metalness={0.12} />
            </mesh>
            {/* Pitched roof */}
            <mesh
              geometry={b.kind === 'house' ? roofGeo : pyramidRoofGeo}
              position={[0, 0.24 + b.h + 0.56, 0]}
              scale={[b.w, 1.0, b.d]}
              castShadow
            >
              <meshStandardMaterial color={b.roofColor} roughness={0.68} metalness={0.22} />
            </mesh>
            {/* Chimney */}
            <mesh position={[b.w * 0.26, 0.24 + b.h + 0.85, -b.d * 0.18]} castShadow>
              <boxGeometry args={[0.28, 0.65, 0.28]} />
              <meshStandardMaterial color="#6e575a" roughness={0.85} />
            </mesh>
            {/* Glowing storefront canopy for shops */}
            {b.kind === 'shop' && (
              <group position={[0, 0.92, b.d / 2 + 0.2]}>
                <mesh rotation={[0.35, 0, 0]}>
                  <boxGeometry args={[b.w * 0.82, 0.08, 0.44]} />
                  <meshStandardMaterial color="#e689a6" roughness={0.72} />
                </mesh>
                <mesh position={[0, -0.35, -0.18]}>
                  <planeGeometry args={[b.w * 0.66, 0.62]} />
                  <meshStandardMaterial
                    color="#ffe7ad"
                    emissive="#ffca64"
                    emissiveIntensity={1.45}
                  />
                </mesh>
              </group>
            )}
          </group>
        );
      })}

      {/* Instanced Tree Trunks */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, CITY_TREES.length]}
        castShadow
      >
        <cylinderGeometry args={[0.09, 0.15, 0.72, 7]} />
        <meshStandardMaterial color="#4e3730" roughness={0.9} metalness={0.05} />
      </instancedMesh>

      {/* Instanced Pine Crowns */}
      <instancedMesh
        ref={pineTopRef}
        args={[undefined, undefined, pineTrees.length]}
        castShadow
      >
        <coneGeometry args={[0.62, 1.55, 7]} />
        <meshStandardMaterial roughness={0.78} metalness={0.05} />
      </instancedMesh>

      {/* Instanced Rounded & Blossom Crowns */}
      <instancedMesh
        ref={roundTopRef}
        args={[undefined, undefined, roundTrees.length]}
        castShadow
      >
        <dodecahedronGeometry args={[0.64, 1]} />
        <meshStandardMaterial roughness={0.74} metalness={0.05} />
      </instancedMesh>
    </group>
  );
}
