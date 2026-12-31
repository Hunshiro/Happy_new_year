import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTexturePack } from '../utils/textures';
import { CelebrationPhase } from '../types/city';

interface FireworksProps {
  textures: ProceduralTexturePack;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
  onLaunchSound: () => void;
  onBurstSound: (intensity?: number) => void;
}

const SPARKS_PER_BURST = 96;
const MAX_BURSTS = 7;
const TOTAL_SPARKS = SPARKS_PER_BURST * MAX_BURSTS;
const CONFETTI_COUNT = 240;

interface BurstSlot {
  active: boolean;
  mode: 'rocket' | 'explode';
  age: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  color: THREE.Color;
  vel: Float32Array;
  base: Float32Array;
}

const FIREWORK_COLORS = [
  '#ffd166',
  '#56e0f5',
  '#f59bb8',
  '#9c89ff',
  '#7ce0b5',
  '#fff2b8',
  '#ff8a75',
];

export function Fireworks({
  textures,
  celebrationPhase,
  reducedMotion,
  onLaunchSound,
  onBurstSound,
}: FireworksProps) {
  const sparkPointsRef = useRef<THREE.Points>(null);
  const confettiRef = useRef<THREE.InstancedMesh>(null);
  const spawnTimerRef = useRef(0);
  const nextSlotRef = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorHelper = useMemo(() => new THREE.Color(), []);

  // Pre-allocated firework burst slots (zero GC in render loop!)
  const slots = useMemo<BurstSlot[]>(() => {
    return Array.from({ length: MAX_BURSTS }, () => ({
      active: false,
      mode: 'rocket',
      age: 0,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      targetY: 16,
      color: new THREE.Color('#ffd166'),
      vel: new Float32Array(SPARKS_PER_BURST * 3),
      base: new Float32Array(SPARKS_PER_BURST * 3),
    }));
  }, []);

  const sparkGeo = useMemo(() => {
    const pos = new Float32Array(TOTAL_SPARKS * 3);
    const col = new Float32Array(TOTAL_SPARKS * 3);
    for (let i = 0; i < TOTAL_SPARKS; i++) {
      pos[i * 3 + 1] = -999; // hidden below scene
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, []);

  // Falling golden confetti & rising stars state
  const confettiData = useMemo(() => {
    const items = Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
      x: (Math.random() - 0.5) * 32,
      y: 4 + Math.random() * 24,
      z: (Math.random() - 0.5) * 32,
      vy: i % 5 === 0 ? 1.2 + Math.random() * 1.4 : -(1.1 + Math.random() * 1.8),
      rotSpeed: 1.5 + Math.random() * 3.0,
      phase: Math.random() * Math.PI * 2,
      color: FIREWORK_COLORS[i % FIREWORK_COLORS.length],
    }));
    return items;
  }, []);

  useEffect(() => {
    if (confettiRef.current) {
      confettiData.forEach((c, i) => {
        colorHelper.set(c.color);
        confettiRef.current!.setColorAt(i, colorHelper);
      });
      if (confettiRef.current.instanceColor) {
        confettiRef.current.instanceColor.needsUpdate = true;
      }
    }
    return () => {
      sparkGeo.dispose();
    };
  }, [confettiData, colorHelper, sparkGeo]);

  const launchBurst = (x: number, z: number, targetY: number, hex: string, instantExplode = false) => {
    const slot = slots[nextSlotRef.current % MAX_BURSTS];
    nextSlotRef.current++;
    slot.active = true;
    slot.mode = instantExplode ? 'explode' : 'rocket';
    slot.age = 0;
    slot.x = x;
    slot.y = instantExplode ? targetY : 1.0;
    slot.z = z;
    slot.vx = (Math.random() - 0.5) * 1.0;
    slot.vy = 16 + Math.random() * 5;
    slot.vz = (Math.random() - 0.5) * 1.0;
    slot.targetY = targetY;
    slot.color.set(hex);

    // Build beautiful spherical chrysanthemum/willow velocity distribution
    for (let i = 0; i < SPARKS_PER_BURST; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / SPARKS_PER_BURST);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const spd = (i % 4 === 0 ? 1.15 : 0.85) * (5.2 + Math.random() * 3.6);
      slot.vel[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      slot.vel[i * 3 + 1] = Math.cos(phi) * spd;
      slot.vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
      slot.base[i * 3] = x;
      slot.base[i * 3 + 1] = targetY;
      slot.base[i * 3 + 2] = z;
    }

    if (instantExplode) {
      onBurstSound(1.0);
    } else {
      onLaunchSound();
    }
  };

  // Trigger dramatic opening salvo immediately on entering finale
  const lastPhaseRef = useRef<CelebrationPhase>('idle');
  useEffect(() => {
    if (celebrationPhase === 'finale' && lastPhaseRef.current !== 'finale') {
      launchBurst(0, -4, 18.5, '#ffd166', true);
      launchBurst(-8.5, -5, 16.5, '#56e0f5', true);
      launchBurst(8.5, -5, 16.5, '#f59bb8', true);
      spawnTimerRef.current = 0.65;
    }
    lastPhaseRef.current = celebrationPhase;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrationPhase]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const isActive = celebrationPhase === 'finale' || celebrationPhase === 'complete';

    if (isActive && !reducedMotion) {
      spawnTimerRef.current -= dt;
      if (spawnTimerRef.current <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 4 + Math.random() * 12;
        const hex = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
        launchBurst(
          Math.cos(ang) * rad,
          Math.sin(ang) * rad - 3.5,
          14.5 + Math.random() * 6.5,
          hex,
          false,
        );
        spawnTimerRef.current = celebrationPhase === 'finale' ? 0.58 : 1.55;
      }
    }

    // Update spark particles
    const posArr = sparkGeo.attributes.position.array as Float32Array;
    const colArr = sparkGeo.attributes.color.array as Float32Array;
    let dirty = false;

    for (let s = 0; s < MAX_BURSTS; s++) {
      const slot = slots[s];
      const offset = s * SPARKS_PER_BURST;

      if (!slot.active) {
        if (posArr[offset * 3 + 1] > -500) {
          for (let i = 0; i < SPARKS_PER_BURST; i++) {
            posArr[(offset + i) * 3 + 1] = -999;
          }
          dirty = true;
        }
        continue;
      }

      dirty = true;
      slot.age += dt;

      if (slot.mode === 'rocket') {
        slot.x += slot.vx * dt;
        slot.y += slot.vy * dt;
        slot.z += slot.vz * dt;
        // Rocket trail sparks clustered near nose
        for (let i = 0; i < SPARKS_PER_BURST; i++) {
          const tail = (i / SPARKS_PER_BURST) * 2.2;
          posArr[(offset + i) * 3] = slot.x + (Math.random() - 0.5) * 0.12;
          posArr[(offset + i) * 3 + 1] = slot.y - tail;
          posArr[(offset + i) * 3 + 2] = slot.z + (Math.random() - 0.5) * 0.12;
          const fade = Math.max(0, 1 - tail / 2.2);
          colArr[(offset + i) * 3] = 1.0 * fade;
          colArr[(offset + i) * 3 + 1] = 0.85 * fade;
          colArr[(offset + i) * 3 + 2] = 0.45 * fade;
        }
        if (slot.y >= slot.targetY) {
          slot.mode = 'explode';
          slot.age = 0;
          for (let i = 0; i < SPARKS_PER_BURST; i++) {
            slot.base[i * 3] = slot.x;
            slot.base[i * 3 + 1] = slot.y;
            slot.base[i * 3 + 2] = slot.z;
          }
          onBurstSound(0.95);
        }
      } else {
        const life = 2.15;
        const p = slot.age / life;
        if (p >= 1) {
          slot.active = false;
          continue;
        }
        const drag = 1 - Math.exp(-slot.age * 1.45);
        const fade = Math.pow(1 - p, 1.55);
        const gravity = 2.6 * slot.age * slot.age;
        for (let i = 0; i < SPARKS_PER_BURST; i++) {
          const idx = (offset + i) * 3;
          posArr[idx] = slot.base[i * 3] + slot.vel[i * 3] * drag * 1.08;
          posArr[idx + 1] = slot.base[i * 3 + 1] + slot.vel[i * 3 + 1] * drag * 1.08 - gravity;
          posArr[idx + 2] = slot.base[i * 3 + 2] + slot.vel[i * 3 + 2] * drag * 1.08;
          colArr[idx] = slot.color.r * fade * 1.4;
          colArr[idx + 1] = slot.color.g * fade * 1.4;
          colArr[idx + 2] = slot.color.b * fade * 1.4;
        }
      }
    }

    if (dirty) {
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
    }

    // Update celebration confetti & floating stars
    if (confettiRef.current) {
      confettiRef.current.visible = isActive;
      if (isActive) {
        confettiData.forEach((c, i) => {
          if (!reducedMotion) {
            c.y += c.vy * dt;
            if (c.vy < 0 && c.y < 0.2) {
              c.y = 22 + Math.random() * 6;
            } else if (c.vy > 0 && c.y > 28) {
              c.y = 1.2 + Math.random() * 3;
            }
          }
          dummy.position.set(
            c.x + Math.sin(t * 0.9 + c.phase) * 0.6,
            c.y,
            c.z + Math.cos(t * 0.8 + c.phase) * 0.6,
          );
          dummy.rotation.set(t * c.rotSpeed + c.phase, t * c.rotSpeed * 0.7, c.phase);
          const sc = i % 5 === 0 ? 1.55 : 0.95;
          dummy.scale.set(sc, sc * 0.55, sc);
          dummy.updateMatrix();
          confettiRef.current!.setMatrixAt(i, dummy.matrix);
        });
        confettiRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="fireworks-system">
      <points ref={sparkPointsRef} geometry={sparkGeo} frustumCulled={false}>
        <pointsMaterial
          size={1.25}
          map={textures.glowSprite}
          vertexColors
          transparent
          opacity={1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      <instancedMesh
        ref={confettiRef}
        args={[undefined, undefined, CONFETTI_COUNT]}
        visible={false}
        frustumCulled={false}
      >
        <planeGeometry args={[0.26, 0.16]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}
