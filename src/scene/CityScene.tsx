import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { createProceduralTexturePack } from '../utils/textures';
import { CityBuildings } from './CityBuildings';
import { ClockTower } from './ClockTower';
import { InteractiveLocations } from './InteractiveLocations';
import { MovingCars } from './MovingCars';
import { CityLights } from './CityLights';
import { StarField } from './StarField';
import { FloatingParticles } from './FloatingParticles';
import { Fireworks } from './Fireworks';
import { CelebrationController } from './CelebrationController';
import { HarborBoats } from './HarborBoats';
import { SecretHearts } from './SecretHearts';
import { WalkingCollector, WalkTarget } from './WalkingCollector';
import {
  CelebrationPhase,
  ExperiencePhase,
  LocationId,
  PastryId,
  SecretHeartDef,
  SkyMood,
  WaterLantern,
  WeatherMode,
  WishEntry,
} from '../types/city';
import { INTERACTIVE_LOCATIONS } from './cityLayout';

export interface CitySceneProps {
  experiencePhase: ExperiencePhase;
  celebrationPhase: CelebrationPhase;
  selectedLocation: LocationId | null;
  onSelectLocation: (id: LocationId | null) => void;
  lampStates: Record<string, boolean>;
  onToggleLamp: (id: string) => void;
  clockSpinTrigger: number;
  moonBurstTrigger: number;
  bakeryBurstTrigger: number;
  bakeryBellTrigger: number;
  bakeryBaking: boolean;
  activePastry: PastryId;
  cafeSteamTrigger: number;
  ferrisSpinTrigger: number;
  skyMood: SkyMood;
  weatherMode: WeatherMode;
  constellationLit: boolean;
  onConstellationClick: () => void;
  waterLanterns: WaterLantern[];
  onBoatClick: (angle: number, radius: number) => void;
  onCarHonk: (color: string) => void;
  foundHeartIds: string[];
  onFindHeart: (heart: SecretHeartDef) => void;
  onCollectHeart: (heart: SecretHeartDef) => void;
  walkTarget: WalkTarget | null;
  onWalkTo: (x: number, z: number) => void;
  onClearWalkTarget: () => void;
  walkerCelebrateTrigger: number;
  onSelectWalker: () => void;
  onMoonClick: () => void;
  wishes: WishEntry[];
  reducedMotion: boolean;
  isSoftwareGl: boolean;
  onSceneReady: () => void;
  onLaunchSound: () => void;
  onBurstSound: (intensity?: number) => void;
}

const DEFAULT_EXPLORE_POS = new THREE.Vector3(21, 16.5, 23);
const DEFAULT_EXPLORE_TARGET = new THREE.Vector3(0, 2.2, 0);
const INTRO_START_POS = new THREE.Vector3(0, 36, 44);
const INTRO_REVEAL_POS = new THREE.Vector3(24, 21, 28);
const CELEBRATION_CAM_POS = new THREE.Vector3(0, 14.5, 31.5);
const CELEBRATION_TARGET = new THREE.Vector3(0, 7.6, -1.5);

function CameraRig({
  experiencePhase,
  celebrationPhase,
  selectedLocation,
  reducedMotion,
  isSoftwareGl,
}: {
  experiencePhase: ExperiencePhase;
  celebrationPhase: CelebrationPhase;
  selectedLocation: LocationId | null;
  reducedMotion: boolean;
  isSoftwareGl: boolean;
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const goalPosRef = useRef<THREE.Vector3 | null>(new THREE.Vector3().copy(INTRO_START_POS));
  const goalTargetRef = useRef<THREE.Vector3 | null>(new THREE.Vector3(0, 2.0, 0));
  const userInteractingRef = useRef(false);
  const lastPhaseRef = useRef<ExperiencePhase>(experiencePhase);
  const lastCelebRef = useRef<CelebrationPhase>(celebrationPhase);
  const lastLocRef = useRef<LocationId | null>(selectedLocation);

  // Subtle responsive distance multiplier for narrow portrait mobile screens
  const aspectFactor = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 0.72) return 1.48;
    if (aspect < 0.95) return 1.25;
    if (aspect < 1.15) return 1.1;
    return 1.0;
  }, [size.width, size.height]);

  useEffect(() => {
    if (experiencePhase === 'intro-stars') {
      camera.position.copy(INTRO_START_POS).multiplyScalar(aspectFactor);
      goalPosRef.current = INTRO_START_POS.clone().multiplyScalar(aspectFactor);
      goalTargetRef.current = new THREE.Vector3(0, 1.8, 0);
    } else if (experiencePhase === 'intro-reveal' || experiencePhase === 'intro-ready') {
      goalPosRef.current = INTRO_REVEAL_POS.clone().multiplyScalar(aspectFactor);
      goalTargetRef.current = new THREE.Vector3(0, 2.6, 0);
    } else if (experiencePhase === 'explore' && lastPhaseRef.current !== 'explore') {
      userInteractingRef.current = false;
      goalPosRef.current = DEFAULT_EXPLORE_POS.clone().multiplyScalar(aspectFactor);
      goalTargetRef.current = DEFAULT_EXPLORE_TARGET.clone();
    }
    lastPhaseRef.current = experiencePhase;
  }, [experiencePhase, aspectFactor, camera]);

  useEffect(() => {
    if (celebrationPhase === 'dimming' || celebrationPhase === 'finale') {
      if (lastCelebRef.current !== celebrationPhase) {
        userInteractingRef.current = false;
        goalPosRef.current = CELEBRATION_CAM_POS.clone().multiplyScalar(aspectFactor);
        goalTargetRef.current = CELEBRATION_TARGET.clone();
      }
    }
    lastCelebRef.current = celebrationPhase;
  }, [celebrationPhase, aspectFactor]);

  useEffect(() => {
    if (selectedLocation && selectedLocation !== lastLocRef.current && experiencePhase === 'explore' && celebrationPhase === 'idle') {
      const def = INTERACTIVE_LOCATIONS.find((l) => l.id === selectedLocation);
      if (def) {
        userInteractingRef.current = false;
        goalPosRef.current = new THREE.Vector3(...def.cameraPos).multiplyScalar(aspectFactor);
        goalTargetRef.current = new THREE.Vector3(...def.cameraTarget);
      }
    }
    lastLocRef.current = selectedLocation;
  }, [selectedLocation, experiencePhase, celebrationPhase, aspectFactor]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const controls = controlsRef.current;

    if (goalPosRef.current && goalTargetRef.current && !userInteractingRef.current) {
      const speed =
        reducedMotion
          ? 20
          : experiencePhase === 'intro-reveal'
          ? 1.15
          : celebrationPhase === 'dimming' || celebrationPhase === 'finale'
          ? 1.65
          : 2.8;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPosRef.current.x, speed, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPosRef.current.y, speed, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPosRef.current.z, speed, dt);

      if (controls) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTargetRef.current.x, speed, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTargetRef.current.y, speed, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTargetRef.current.z, speed, dt);
        controls.update();
      } else {
        camera.lookAt(goalTargetRef.current);
      }

      const dPos = camera.position.distanceTo(goalPosRef.current);
      if (dPos < 0.08 && experiencePhase !== 'intro-ready') {
        goalPosRef.current = null;
        goalTargetRef.current = null;
      }
    } else if (experiencePhase === 'intro-ready' && !reducedMotion && !userInteractingRef.current) {
      // Gentle living orbit while waiting on intro ready screen
      const t = state.clock.elapsedTime * 0.14;
      const r = 34 * aspectFactor;
      camera.position.x = Math.sin(t + 0.72) * r;
      camera.position.z = Math.cos(t + 0.72) * r;
      camera.position.y = 19.5 * aspectFactor;
      controls?.target.set(0, 2.5, 0);
      controls?.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.055}
      enablePan={false}
      enabled={experiencePhase === 'explore'}
      minDistance={10}
      maxDistance={52}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2 - 0.12}
      onStart={() => {
        userInteractingRef.current = true;
        goalPosRef.current = null;
        goalTargetRef.current = null;
      }}
    />
  );
}

function SceneInner(props: CitySceneProps) {
  const { gl } = useThree();
  const textures = useMemo(
    () => createProceduralTexturePack(gl.capabilities.getMaxAnisotropy()),
    [gl],
  );

  useEffect(() => {
    props.onSceneReady();
    return () => {
      textures.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textures]);

  const bgHex =
    props.skyMood === 'twilight'
      ? '#160d28'
      : props.skyMood === 'aurora'
      ? '#05121d'
      : '#060918';
  const fogHex =
    props.skyMood === 'twilight'
      ? '#211438'
      : props.skyMood === 'aurora'
      ? '#091f2d'
      : '#0a102a';

  return (
    <>
      <color attach="background" args={[bgHex]} />
      <fogExp2 attach="fog" args={[fogHex, 0.013]} />

      <CameraRig
        experiencePhase={props.experiencePhase}
        celebrationPhase={props.celebrationPhase}
        selectedLocation={props.selectedLocation}
        reducedMotion={props.reducedMotion}
        isSoftwareGl={props.isSoftwareGl}
      />

      <CityLights
        textures={textures}
        lampStates={props.lampStates}
        onToggleLamp={props.onToggleLamp}
        celebrationPhase={props.celebrationPhase}
        skyMood={props.skyMood}
        isSoftwareGl={props.isSoftwareGl}
      />

      <StarField
        textures={textures}
        skyMood={props.skyMood}
        moonBurstTrigger={props.moonBurstTrigger}
        onMoonClick={props.onMoonClick}
        constellationLit={props.constellationLit}
        onConstellationClick={props.onConstellationClick}
        reducedMotion={props.reducedMotion}
      />

      <CityBuildings
        textures={textures}
        celebrationPhase={props.celebrationPhase}
        reducedMotion={props.reducedMotion}
      />

      <ClockTower
        textures={textures}
        celebrationPhase={props.celebrationPhase}
        clockSpinTrigger={props.clockSpinTrigger}
        isSelected={props.selectedLocation === 'clock-tower'}
        onSelect={() => props.onSelectLocation('clock-tower')}
      />

      <InteractiveLocations
        textures={textures}
        selectedId={props.selectedLocation}
        onSelectLocation={(id) => props.onSelectLocation(id)}
        celebrationPhase={props.celebrationPhase}
        bakeryBurstTrigger={props.bakeryBurstTrigger}
        bakeryBellTrigger={props.bakeryBellTrigger}
        bakeryBaking={props.bakeryBaking}
        activePastry={props.activePastry}
        cafeSteamTrigger={props.cafeSteamTrigger}
        ferrisSpinTrigger={props.ferrisSpinTrigger}
        reducedMotion={props.reducedMotion}
      />

      <MovingCars
        textures={textures}
        celebrationPhase={props.celebrationPhase}
        reducedMotion={props.reducedMotion}
        onCarHonk={props.onCarHonk}
      />

      <HarborBoats
        textures={textures}
        lanterns={props.waterLanterns}
        onBoatClick={props.onBoatClick}
        reducedMotion={props.reducedMotion}
      />

      {/* Tap-to-walk transparent ground plane (only fires on crisp click, never orbit drag) */}
      <mesh
        position={[0, 0.095, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          if (props.experiencePhase !== 'explore') return;
          if (e.delta > 6) return;
          e.stopPropagation();
          props.onWalkTo(e.point.x, e.point.z);
        }}
      >
        <circleGeometry args={[16.0, 48]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <SecretHearts
        textures={textures}
        foundIds={props.foundHeartIds}
        onFindHeart={props.onFindHeart}
        reducedMotion={props.reducedMotion}
      />

      <WalkingCollector
        textures={textures}
        foundHeartIds={props.foundHeartIds}
        onCollectHeart={props.onCollectHeart}
        walkTarget={props.walkTarget}
        onClearWalkTarget={props.onClearWalkTarget}
        reducedMotion={props.reducedMotion}
        celebrationTrigger={props.walkerCelebrateTrigger}
        active={props.experiencePhase === 'explore'}
        onSelectWalker={props.onSelectWalker}
      />

      <FloatingParticles
        textures={textures}
        weatherMode={props.weatherMode}
        wishes={props.wishes}
        reducedMotion={props.reducedMotion}
      />

      <Fireworks
        textures={textures}
        celebrationPhase={props.celebrationPhase}
        reducedMotion={props.reducedMotion}
        onLaunchSound={props.onLaunchSound}
        onBurstSound={props.onBurstSound}
      />

      <CelebrationController
        textures={textures}
        celebrationPhase={props.celebrationPhase}
        reducedMotion={props.reducedMotion}
      />
    </>
  );
}

class SceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function CityScene(props: CitySceneProps) {
  const [contextLost, setContextLost] = useState(false);

  const fallbackView = (
    <div className="flex h-full w-full items-center justify-center bg-[#060918] p-6 text-center">
      <div className="glass-panel max-w-md rounded-2xl p-8">
        <p className="font-display text-2xl text-[#ffe5a3]">Happy New Year 2027</p>
        <p className="mt-3 text-sm leading-relaxed text-[#cfd4e8]">
          Your browser paused 3D rendering for this miniature city. Reload the page to bring the lights back to life.
        </p>
      </div>
    </div>
  );

  if (contextLost) return fallbackView;

  return (
    <SceneErrorBoundary fallback={fallbackView}>
      <div className="h-full w-full">
        <Canvas
          shadows={!props.isSoftwareGl}
          dpr={props.isSoftwareGl ? 1 : [1, 2]}
          camera={{ fov: 38, near: 0.5, far: 220, position: [0, 36, 44] }}
          gl={{
            antialias: !props.isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
          }}
          onPointerMissed={() => {
            if (props.selectedLocation) props.onSelectLocation(null);
          }}
        >
          <SceneInner {...props} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
