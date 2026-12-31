import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { STREET_LAMPS } from './cityLayout';
import { ProceduralTexturePack } from '../utils/textures';
import { CelebrationPhase, SkyMood } from '../types/city';

interface CityLightsProps {
  textures: ProceduralTexturePack;
  lampStates: Record<string, boolean>;
  onToggleLamp: (id: string) => void;
  celebrationPhase: CelebrationPhase;
  skyMood: SkyMood;
  isSoftwareGl: boolean;
}

const HEMI_SKY_COLORS: Record<SkyMood, string> = {
  midnight: '#7ca0f5',
  twilight: '#e5a3c2',
  aurora: '#6ee0cc',
};

export function CityLights({
  textures,
  lampStates,
  onToggleLamp,
  celebrationPhase,
  skyMood,
  isSoftwareGl,
}: CityLightsProps) {
  const targetHemiSky = useMemo(() => new THREE.Color(), []);
  const { gl, scene } = useThree();
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const squareLightRef = useRef<THREE.PointLight>(null);

  // Mandatory procedural studio RoomEnvironment map for rich brass/glass PBR reflections
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();
    return () => {
      envTarget.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  // Smooth lighting choreography tied to celebration phase
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const isDim = celebrationPhase === 'dimming' || celebrationPhase === 'countdown';
    const isFinale = celebrationPhase === 'finale' || celebrationPhase === 'complete';

    if (keyLightRef.current) {
      const target = isDim ? 0.45 : isFinale ? 1.85 : 1.25;
      keyLightRef.current.intensity = THREE.MathUtils.damp(
        keyLightRef.current.intensity,
        target,
        3.0,
        dt,
      );
    }
    if (hemiLightRef.current) {
      const target = isDim ? 0.25 : isFinale ? 0.92 : skyMood === 'twilight' ? 0.72 : 0.62;
      hemiLightRef.current.intensity = THREE.MathUtils.damp(
        hemiLightRef.current.intensity,
        target,
        3.0,
        dt,
      );
      targetHemiSky.set(HEMI_SKY_COLORS[skyMood]);
      hemiLightRef.current.color.lerp(targetHemiSky, Math.min(1, dt * 2.5));
    }
    if (squareLightRef.current) {
      const target = isDim ? 0.6 : isFinale ? 18.0 : 9.5;
      squareLightRef.current.intensity = THREE.MathUtils.damp(
        squareLightRef.current.intensity,
        target,
        3.8,
        dt,
      );
    }
  });

  // Festive overhead string light arcs around the central square
  const festoonBulbs = useMemo(() => {
    const bulbs: { pos: [number, number, number]; color: string }[] = [];
    const palette = ['#ffd166', '#ffe8a8', '#f59bb8', '#56e0f5'];
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const a1 = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
      const p0x = Math.cos(a0) * 4.3;
      const p0z = Math.sin(a0) * 4.3;
      const p1x = Math.cos(a1) * 4.3;
      const p1z = Math.sin(a1) * 4.3;
      const steps = 6;
      for (let s = 1; s < steps; s++) {
        const f = s / steps;
        const sag = Math.sin(f * Math.PI) * 0.42;
        bulbs.push({
          pos: [
            THREE.MathUtils.lerp(p0x, p1x, f),
            1.78 - sag,
            THREE.MathUtils.lerp(p0z, p1z, f),
          ],
          color: palette[(i + s) % palette.length],
        });
      }
    }
    return bulbs;
  }, []);

  const handleLampClick = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onToggleLamp(id);
  };

  return (
    <group name="city-lights-rig">
      {/* Cool indigo twilight sky / warm deep slate ground hemisphere fill */}
      <hemisphereLight
        ref={hemiLightRef}
        args={['#7ca0f5', '#2a1d38', 0.62]}
      />

      {/* Primary moonlight directional key light */}
      <directionalLight
        ref={keyLightRef}
        position={[-16, 28, 18]}
        intensity={1.25}
        color="#d8e4ff"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={2}
        shadow-camera-far={72}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />

      {/* Opposite warm golden rim light for cinematic silhouette separation */}
      <directionalLight
        ref={rimLightRef}
        position={[18, 14, -18]}
        intensity={0.75}
        color="#ffc470"
      />

      {/* Warm central plaza radiance */}
      <pointLight
        ref={squareLightRef}
        position={[0, 4.4, 0]}
        color="#ffcb6b"
        intensity={9.5}
        distance={16}
        decay={2}
      />

      {/* Soft accent pools at corner districts (Memory Cafe blush, Bakery honey-gold, Dream Tower cyan, Park emerald) */}
      <pointLight position={[-5.6, 2.2, 8.6]} color="#f59bb8" intensity={5.2} distance={9} decay={2} />
      <pointLight position={[3.1, 2.5, 12.6]} color="#ffcf78" intensity={6.2} distance={9} decay={2} />
      <pointLight position={[-7.6, 6.5, -7.2]} color="#56e0f5" intensity={7.0} distance={14} decay={2} />
      <pointLight position={[7.6, 2.6, 7.2]} color="#ffe08a" intensity={5.8} distance={10} decay={2} />
      <pointLight position={[7.6, 3.0, -7.6]} color="#ffd166" intensity={5.5} distance={10} decay={2} />
      <pointLight position={[14.4, 5.8, 11.8]} color="#f59bb8" intensity={6.5} distance={14} decay={2} />

      {/* Festive Overhead String-Light Bulbs */}
      {festoonBulbs.map((b, i) => {
        const isBright = celebrationPhase === 'finale' || celebrationPhase === 'complete';
        const isDim = celebrationPhase === 'dimming' || celebrationPhase === 'countdown';
        return (
          <mesh key={i} position={b.pos}>
            <sphereGeometry args={[0.065, 6, 6]} />
            <meshStandardMaterial
              color={b.color}
              emissive={b.color}
              emissiveIntensity={isDim ? 0.35 : isBright ? 2.8 : 1.7}
            />
          </mesh>
        );
      })}

      {/* Interactive Clickable Street Lamps */}
      {STREET_LAMPS.map((lamp) => {
        const baseY = lamp.y ?? 0;
        const userOn = lampStates[lamp.id] ?? true;
        const forceDim = celebrationPhase === 'dimming' || celebrationPhase === 'countdown';
        const isLit = userOn && !forceDim;
        const isFinale = celebrationPhase === 'finale' || celebrationPhase === 'complete';

        return (
          <group
            key={lamp.id}
            position={[lamp.x, baseY, lamp.z]}
            onClick={handleLampClick(lamp.id)}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
            }}
          >
            {/* Base collar */}
            <mesh position={[0, 0.12, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.14, 0.24, 8]} />
              <meshStandardMaterial color="#2a2d45" roughness={0.45} metalness={0.75} />
            </mesh>
            {/* Cast-iron post */}
            <mesh position={[0, 0.92, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.065, 1.48, 8]} />
              <meshStandardMaterial color="#24273e" roughness={0.42} metalness={0.82} />
            </mesh>
            {/* Brass cap collar */}
            <mesh position={[0, 1.68, 0]}>
              <cylinderGeometry args={[0.13, 0.09, 0.08, 8]} />
              <meshStandardMaterial color="#c99c52" roughness={0.3} metalness={0.85} />
            </mesh>
            {/* Lantern glass globe */}
            <mesh position={[0, 1.82, 0]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial
                color={isLit ? '#fff2c2' : '#434b66'}
                emissive={isLit ? '#ffca64' : '#000000'}
                emissiveIntensity={isLit ? (isFinale ? 3.2 : 2.3) : 0}
                roughness={0.22}
              />
            </mesh>
            {/* Roof finial */}
            <mesh position={[0, 1.98, 0]}>
              <coneGeometry args={[0.11, 0.14, 8]} />
              <meshStandardMaterial color="#23263d" roughness={0.45} metalness={0.8} />
            </mesh>
            {/* Additive soft golden halo */}
            {isLit && (
              <sprite position={[0, 1.82, 0]} scale={[isFinale ? 1.8 : 1.35, isFinale ? 1.8 : 1.35, 1]}>
                <spriteMaterial
                  map={textures.glowSprite}
                  color="#ffd166"
                  transparent
                  opacity={isFinale ? 0.8 : 0.56}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </sprite>
            )}
            {/* Subtle ground pool when lit */}
            {isLit && (
              <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[1.05, 18]} />
                <meshBasicMaterial
                  color="#ffcb6b"
                  transparent
                  opacity={isFinale ? 0.24 : 0.14}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
