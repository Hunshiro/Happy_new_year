import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CITY_BUILDINGS, PLAZA_RADIUS, SECRET_HEARTS } from './cityLayout';
import { ProceduralTexturePack } from '../utils/textures';
import { SecretHeartDef } from '../types/city';

export interface WalkTarget {
  x: number;
  z: number;
  id: number;
}

interface WalkingCollectorProps {
  textures: ProceduralTexturePack;
  foundHeartIds: string[];
  onCollectHeart: (heart: SecretHeartDef) => void;
  walkTarget: WalkTarget | null;
  onClearWalkTarget: () => void;
  onPositionUpdate?: (x: number, z: number) => void;
  reducedMotion: boolean;
  celebrationTrigger: number;
  active: boolean;
  onSelectWalker: () => void;
}

// Pre-allocated vectors for zero-GC useFrame math
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

const START_POS: [number, number] = [0.4, 3.3];
const WALK_SPEED = 4.6;
const PICKUP_RADIUS = 1.12;
const ISLAND_WALK_MAX_R = 15.6;
const CLOCK_TOWER_MIN_R = 1.65;

const SPARKLE_COUNT = 28;

export function WalkingCollector({
  textures,
  foundHeartIds,
  onCollectHeart,
  walkTarget,
  onClearWalkTarget,
  onPositionUpdate,
  reducedMotion,
  celebrationTrigger,
  active,
  onSelectWalker,
}: WalkingCollectorProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const hairTailRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const sparkleRef = useRef<THREE.Points>(null);

  const posRef = useRef<{ x: number; z: number }>({ x: START_POS[0], z: START_POS[1] });
  const headingRef = useRef(0);
  const strideRef = useRef(0);
  const cheerTimerRef = useRef(0);
  const lastCelebTriggerRef = useRef(celebrationTrigger);
  const keysRef = useRef<Record<string, boolean>>({});
  const collectedGuardRef = useRef<Set<string>>(new Set());
  const foundRef = useRef<string[]>(foundHeartIds);
  const targetRef = useRef<WalkTarget | null>(walkTarget);
  const lastReportedPosRef = useRef<{ x: number; z: number; t: number }>({ x: 0, z: 0, t: 0 });
  const [hovered, setHovered] = useState(false);

  // Sync latest refs cleanly without re-creating useFrame closures
  useEffect(() => {
    foundRef.current = foundHeartIds;
    // Allow re-collecting if hearts were reset
    if (foundHeartIds.length === 0) {
      collectedGuardRef.current.clear();
    }
  }, [foundHeartIds]);

  useEffect(() => {
    targetRef.current = walkTarget;
  }, [walkTarget]);

  // Pre-allocated sparkle burst geometry
  const sparkleLifeRef = useRef(0);
  const { sparkleGeo, sparkleVel } = useMemo(() => {
    const pos = new Float32Array(SPARKLE_COUNT * 3);
    const col = new Float32Array(SPARKLE_COUNT * 3);
    const vel = new Float32Array(SPARKLE_COUNT * 3);
    const pal = [
      new THREE.Color('#ff6b9d'),
      new THREE.Color('#ffd166'),
      new THREE.Color('#fff4d8'),
      new THREE.Color('#f7a6c4'),
    ];
    for (let i = 0; i < SPARKLE_COUNT; i++) {
      const angle = (i / SPARKLE_COUNT) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 1.1 + Math.random() * 1.8;
      vel[i * 3] = Math.cos(angle) * spd;
      vel[i * 3 + 1] = 2.0 + Math.random() * 2.2;
      vel[i * 3 + 2] = Math.sin(angle) * spd;
      const c = pal[i % pal.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { sparkleGeo: geo, sparkleVel: vel };
  }, []);

  useEffect(() => {
    return () => {
      sparkleGeo.dispose();
    };
  }, [sparkleGeo]);

  // Burst sparkles when collecting a heart
  useEffect(() => {
    if (celebrationTrigger !== lastCelebTriggerRef.current) {
      lastCelebTriggerRef.current = celebrationTrigger;
      cheerTimerRef.current = 1.4;
      sparkleLifeRef.current = 1.0;
      const arr = sparkleGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < SPARKLE_COUNT; i++) {
        arr[i * 3] = posRef.current.x;
        arr[i * 3 + 1] = 0.72;
        arr[i * 3 + 2] = posRef.current.z;
      }
      sparkleGeo.attributes.position.needsUpdate = true;
    }
  }, [celebrationTrigger, sparkleGeo]);

  // Keyboard listener (WASD + Arrow Keys), ignoring text inputs
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        keysRef.current[e.code] = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Helper: clamp onto island & gently slide around central Clock Tower and solid buildings
  const resolveCollisions = (nx: number, nz: number): [number, number] => {
    let x = nx;
    let z = nz;

    // Keep outside central Clock Tower pedestal
    const dc = Math.hypot(x, z);
    if (dc < CLOCK_TOWER_MIN_R) {
      if (dc < 0.001) {
        x = CLOCK_TOWER_MIN_R;
        z = 0;
      } else {
        x = (x / dc) * CLOCK_TOWER_MIN_R;
        z = (z / dc) * CLOCK_TOWER_MIN_R;
      }
    }

    // Gently push out of solid residential/skyscraper footprints
    for (let i = 0; i < CITY_BUILDINGS.length; i++) {
      const b = CITY_BUILDINGS[i];
      const pad = 0.42;
      const halfW = b.w * 0.5 + pad;
      const halfD = b.d * 0.5 + pad;
      const dx = x - b.x;
      const dz = z - b.z;
      if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
        const penX = halfW - Math.abs(dx);
        const penZ = halfD - Math.abs(dz);
        if (penX < penZ) {
          x += dx >= 0 ? penX : -penX;
        } else {
          z += dz >= 0 ? penZ : -penZ;
        }
      }
    }

    // Keep safely on top of the circular miniature island
    const dr = Math.hypot(x, z);
    if (dr > ISLAND_WALK_MAX_R) {
      x = (x / dr) * ISLAND_WALK_MAX_R;
      z = (z / dr) * ISLAND_WALK_MAX_R;
    }

    return [x, z];
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    let moving = false;
    _moveDir.set(0, 0, 0);

    // 1. Check keyboard input (camera-relative)
    if (active) {
      const k = keysRef.current;
      const forward = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      const strafe = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);

      if (forward !== 0 || strafe !== 0) {
        // Manual steering cancels any pending tap-to-walk target
        if (targetRef.current) {
          targetRef.current = null;
          onClearWalkTarget();
        }
        state.camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() < 0.0001) _camForward.set(0, 0, -1);
        _camForward.normalize();
        _camRight.crossVectors(_camForward, _up).normalize();

        _moveDir
          .addScaledVector(_camForward, forward)
          .addScaledVector(_camRight, strafe);
        if (_moveDir.lengthSq() > 0) _moveDir.normalize();
        moving = true;
      }
    }

    // 2. Otherwise walk smoothly toward tap/auto-guide target
    if (!moving && targetRef.current) {
      const dx = targetRef.current.x - posRef.current.x;
      const dz = targetRef.current.z - posRef.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.22) {
        _moveDir.set(dx / dist, 0, dz / dist);
        moving = true;
      } else {
        targetRef.current = null;
        onClearWalkTarget();
      }
    }

    // 3. Apply movement + gentle collision resolution
    if (moving) {
      const step = WALK_SPEED * dt;
      const rawX = posRef.current.x + _moveDir.x * step;
      const rawZ = posRef.current.z + _moveDir.z * step;
      const [rx, rz] = resolveCollisions(rawX, rawZ);

      // If walking to a target and completely stuck near a building edge, try sliding tangentially
      if (targetRef.current && Math.hypot(rx - posRef.current.x, rz - posRef.current.z) < step * 0.15) {
        const [sx, sz] = resolveCollisions(
          posRef.current.x - _moveDir.z * step,
          posRef.current.z + _moveDir.x * step,
        );
        posRef.current.x = sx;
        posRef.current.z = sz;
      } else {
        posRef.current.x = rx;
        posRef.current.z = rz;
      }

      const desiredHeading = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = desiredHeading - headingRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      headingRef.current += diff * Math.min(1, dt * 11);

      strideRef.current += dt * 12.5;
    }

    // Throttled position report if parent wants to read it
    if (onPositionUpdate && t - lastReportedPosRef.current.t > 0.2) {
      const moved = Math.hypot(
        posRef.current.x - lastReportedPosRef.current.x,
        posRef.current.z - lastReportedPosRef.current.z,
      );
      if (moved > 0.25) {
        lastReportedPosRef.current = { x: posRef.current.x, z: posRef.current.z, t };
        onPositionUpdate(posRef.current.x, posRef.current.z);
      }
    }

    // 4. Proximity check to collect unfound secret hearts
    if (active) {
      for (let i = 0; i < SECRET_HEARTS.length; i++) {
        const heart = SECRET_HEARTS[i];
        if (foundRef.current.includes(heart.id) || collectedGuardRef.current.has(heart.id)) {
          continue;
        }
        const d = Math.hypot(
          posRef.current.x - heart.position[0],
          posRef.current.z - heart.position[2],
        );
        if (d < PICKUP_RADIUS) {
          collectedGuardRef.current.add(heart.id);
          // Clear target if we were walking to this heart
          if (targetRef.current) {
            targetRef.current = null;
            onClearWalkTarget();
          }
          onCollectHeart(heart);
          break;
        }
      }
    }

    // 5. Update character ground height, hop cheer, and walk cycle animation
    const groundY = Math.hypot(posRef.current.x, posRef.current.z) <= PLAZA_RADIUS ? 0.08 : 0.0;

    let hopY = 0;
    let cheerSpin = 0;
    if (cheerTimerRef.current > 0) {
      cheerTimerRef.current = Math.max(0, cheerTimerRef.current - dt);
      const p = cheerTimerRef.current / 1.4;
      hopY = Math.abs(Math.sin(p * Math.PI * 3)) * 0.42 * p;
      cheerSpin = (1 - p) * Math.PI * 2;
    }

    if (rootRef.current) {
      rootRef.current.position.set(posRef.current.x, groundY, posRef.current.z);
      rootRef.current.rotation.y = headingRef.current + cheerSpin;
    }

    const walkBob = moving && !reducedMotion ? Math.abs(Math.sin(strideRef.current)) * 0.07 : 0;
    const idleBreath = !moving && !reducedMotion ? Math.sin(t * 2.6) * 0.015 : 0;
    if (bodyRef.current) {
      bodyRef.current.position.y = hopY + walkBob + idleBreath;
    }

    const legSwing = moving && !reducedMotion ? Math.sin(strideRef.current) * 0.62 : 0;
    const armSwing = moving && !reducedMotion ? Math.sin(strideRef.current) * 0.55 : cheerTimerRef.current > 0 ? -0.95 : 0;

    if (leftLegRef.current) leftLegRef.current.rotation.x = legSwing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -legSwing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -armSwing;
    if (rightArmRef.current) rightArmRef.current.rotation.x = cheerTimerRef.current > 0 ? -1.4 : armSwing * 0.45 - 0.35;

    if (hairTailRef.current && !reducedMotion) {
      hairTailRef.current.rotation.x = 0.25 + (moving ? Math.abs(Math.sin(strideRef.current)) * 0.28 : Math.sin(t * 2.1) * 0.06);
    }

    // 6. Animate ground walk-target ring
    if (rippleRef.current) {
      const tgt = targetRef.current;
      if (tgt) {
        rippleRef.current.visible = true;
        const tgtGroundY = Math.hypot(tgt.x, tgt.z) <= PLAZA_RADIUS ? 0.11 : 0.04;
        rippleRef.current.position.set(tgt.x, tgtGroundY, tgt.z);
        const pulse = 0.85 + 0.22 * Math.sin(t * 6.0);
        rippleRef.current.scale.set(pulse, pulse, 1);
      } else {
        rippleRef.current.visible = false;
      }
    }

    // 7. Animate heart pickup sparkle burst
    if (sparkleRef.current) {
      const mat = sparkleRef.current.material as THREE.PointsMaterial;
      if (sparkleLifeRef.current > 0) {
        sparkleLifeRef.current = Math.max(0, sparkleLifeRef.current - dt * 0.9);
        const arr = sparkleGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < SPARKLE_COUNT; i++) {
          arr[i * 3] += sparkleVel[i * 3] * dt;
          arr[i * 3 + 1] += (sparkleVel[i * 3 + 1] - 2.6 * (1 - sparkleLifeRef.current)) * dt;
          arr[i * 3 + 2] += sparkleVel[i * 3 + 2] * dt;
        }
        sparkleGeo.attributes.position.needsUpdate = true;
        mat.opacity = sparkleLifeRef.current;
        sparkleRef.current.visible = true;
      } else {
        sparkleRef.current.visible = false;
      }
    }
  });

  return (
    <>
      <group
        ref={rootRef}
        name="walking-collector"
        position={[START_POS[0], 0.08, START_POS[1]]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelectWalker();
        }}
      >
        {/* Grounded contact shadow & subtle locator halo ring */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.38, 20]} />
          <meshBasicMaterial color="#090c1c" transparent opacity={0.48} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, hovered ? 0.56 : 0.5, 28]} />
          <meshBasicMaterial
            color="#ff8ab5"
            transparent
            opacity={hovered ? 0.85 : 0.52}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Animated articulated body */}
        <group ref={bodyRef}>
          {/* Left Leg + Boot */}
          <group ref={leftLegRef} position={[-0.1, 0.36, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.05, 0.28, 8]} />
              <meshStandardMaterial color="#343852" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.31, 0.03]} castShadow>
              <boxGeometry args={[0.11, 0.08, 0.17]} />
              <meshStandardMaterial color="#4a2e2b" roughness={0.55} />
            </mesh>
          </group>

          {/* Right Leg + Boot */}
          <group ref={rightLegRef} position={[0.1, 0.36, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.05, 0.28, 8]} />
              <meshStandardMaterial color="#343852" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.31, 0.03]} castShadow>
              <boxGeometry args={[0.11, 0.08, 0.17]} />
              <meshStandardMaterial color="#4a2e2b" roughness={0.55} />
            </mesh>
          </group>

          {/* Cozy Flared Rose-Berry Winter Coat */}
          <mesh position={[0, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.28, 0.52, 12]} />
            <meshStandardMaterial color="#e05c8a" roughness={0.72} />
          </mesh>
          {/* Cream hem trim */}
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.278, 0.285, 0.06, 12]} />
            <meshStandardMaterial color="#fff3e2" roughness={0.9} />
          </mesh>
          {/* Golden coat buttons */}
          <mesh position={[0, 0.55, 0.195]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#ffd166" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.67, 0.175]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#ffd166" metalness={0.8} roughness={0.25} />
          </mesh>

          {/* Warm Cream Knit Scarf */}
          <mesh position={[0, 0.84, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.15, 0.055, 8, 16]} />
            <meshStandardMaterial color="#fff0d4" roughness={0.92} />
          </mesh>
          {/* Scarf trailing tail */}
          <mesh position={[0.09, 0.72, -0.16]} rotation={[0.25, 0, -0.2]}>
            <boxGeometry args={[0.075, 0.26, 0.03]} />
            <meshStandardMaterial color="#ffd99a" roughness={0.92} />
          </mesh>

          {/* Left Arm */}
          <group ref={leftArmRef} position={[-0.21, 0.78, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.048, 0.3, 8]} />
              <meshStandardMaterial color="#d84e7d" roughness={0.72} />
            </mesh>
            <mesh position={[0, -0.32, 0]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial color="#ffd8be" roughness={0.6} />
            </mesh>
          </group>

          {/* Right Arm Holding a Tiny Glowing Heart Lantern */}
          <group ref={rightArmRef} position={[0.21, 0.78, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.048, 0.3, 8]} />
              <meshStandardMaterial color="#d84e7d" roughness={0.72} />
            </mesh>
            <mesh position={[0, -0.32, 0]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial color="#ffd8be" roughness={0.6} />
            </mesh>
            {/* Tiny brass lantern handle & warm globe */}
            <mesh position={[0, -0.38, 0.14]}>
              <cylinderGeometry args={[0.012, 0.012, 0.2, 6]} />
              <meshStandardMaterial color="#d8ab5b" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.49, 0.14]}>
              <sphereGeometry args={[0.095, 10, 10]} />
              <meshStandardMaterial
                color="#fff3c9"
                emissive="#ffca64"
                emissiveIntensity={2.8}
                roughness={0.2}
              />
            </mesh>
            <sprite position={[0, -0.49, 0.14]} scale={[0.9, 0.9, 1]}>
              <spriteMaterial
                map={textures.glowSprite}
                color="#ffd166"
                transparent
                opacity={0.72}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </sprite>
          </group>

          {/* Head */}
          <mesh position={[0, 1.05, 0]} castShadow>
            <sphereGeometry args={[0.2, 16, 14]} />
            <meshStandardMaterial color="#ffd8be" roughness={0.58} />
          </mesh>

          {/* Rosy cheeks & cute eyes facing +Z */}
          <mesh position={[-0.075, 1.06, 0.178]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#231c2e" roughness={0.3} />
          </mesh>
          <mesh position={[0.075, 1.06, 0.178]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#231c2e" roughness={0.3} />
          </mesh>
          <mesh position={[-0.115, 1.01, 0.16]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#ff99b8" roughness={0.85} />
          </mesh>
          <mesh position={[0.115, 1.01, 0.16]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#ff99b8" roughness={0.85} />
          </mesh>

          {/* Dark Hair Cap & Cute Bobbing Ponytail */}
          <mesh position={[0, 1.11, -0.02]} castShadow>
            <sphereGeometry args={[0.215, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color="#2a1c2e" roughness={0.78} />
          </mesh>
          <mesh ref={hairTailRef} position={[0, 1.06, -0.22]} rotation={[0.25, 0, 0]} castShadow>
            <coneGeometry args={[0.09, 0.28, 8]} />
            <meshStandardMaterial color="#2a1c2e" roughness={0.78} />
          </mesh>
          {/* Tiny golden hair bow */}
          <mesh position={[0, 1.17, -0.17]}>
            <boxGeometry args={[0.14, 0.06, 0.05]} />
            <meshStandardMaterial color="#ff85b0" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* Tap-to-walk glowing ripple ring on ground */}
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.32, 0.48, 28]} />
        <meshBasicMaterial
          color="#ffd166"
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Heart Pickup Sparkle Burst */}
      <points ref={sparkleRef} geometry={sparkleGeo} visible={false}>
        <pointsMaterial
          size={0.55}
          map={textures.glowSprite}
          vertexColors
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </>
  );
}
