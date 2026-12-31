import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CelebrationPhase } from '../types/city';
import { ProceduralTexturePack } from '../utils/textures';

interface CelebrationControllerProps {
  textures: ProceduralTexturePack;
  celebrationPhase: CelebrationPhase;
  reducedMotion: boolean;
}

function createSkyHeadlineTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Outer warm golden radiance
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top line: HAPPY NEW YEAR
  ctx.font = '600 66px Georgia, "Fraunces", serif';
  ctx.shadowColor = 'rgba(255, 204, 102, 0.9)';
  ctx.shadowBlur = 24;
  const g1 = ctx.createLinearGradient(0, 75, 0, 145);
  g1.addColorStop(0, '#fffdf4');
  g1.addColorStop(0.55, '#ffe194');
  g1.addColorStop(1, '#f0a63a');
  ctx.fillStyle = g1;
  ctx.fillText('HAPPY NEW YEAR', w / 2, 118);

  // Hero year: 2027
  ctx.font = '700 184px Georgia, "Fraunces", serif';
  ctx.shadowColor = 'rgba(255, 209, 102, 0.95)';
  ctx.shadowBlur = 34;
  const g2 = ctx.createLinearGradient(0, 165, 0, 345);
  g2.addColorStop(0, '#ffffff');
  g2.addColorStop(0.45, '#ffeaab');
  g2.addColorStop(1, '#e89d2f');
  ctx.fillStyle = g2;
  ctx.fillText('2027', w / 2, 260);

  // Crisp highlight outline on 2027
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 250, 230, 0.72)';
  ctx.strokeText('2027', w / 2, 260);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function CelebrationController({
  textures,
  celebrationPhase,
  reducedMotion,
}: CelebrationControllerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const scaleRef = useRef(0.01);

  const headlineTex = useMemo(() => createSkyHeadlineTexture(4), []);

  useEffect(() => {
    return () => {
      headlineTex.dispose();
    };
  }, [headlineTex]);

  const show = celebrationPhase === 'finale' || celebrationPhase === 'complete';

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const targetScale = show ? 1.0 : 0.001;
    scaleRef.current = THREE.MathUtils.damp(scaleRef.current, targetScale, 3.8, dt);

    if (groupRef.current) {
      groupRef.current.visible = scaleRef.current > 0.02;
      groupRef.current.scale.setScalar(scaleRef.current);
      groupRef.current.position.y = reducedMotion
        ? 15.8
        : 15.8 + Math.sin(t * 0.95) * 0.35;
      // Gently face toward the default isometric viewer angle
      groupRef.current.lookAt(state.camera.position.x, groupRef.current.position.y, state.camera.position.z);
    }
  });

  return (
    <group
      ref={groupRef}
      name="celebration-sky-typography"
      position={[0, 15.8, -4.5]}
      visible={false}
    >
      {/* Layered stacked planes give genuine 3D metallic thickness to the sky typography */}
      {[-0.36, -0.24, -0.12].map((zOff, i) => (
        <mesh key={i} position={[0, 0, zOff]}>
          <planeGeometry args={[18.2, 6.8]} />
          <meshBasicMaterial
            map={headlineTex}
            color="#a86d1f"
            transparent
            opacity={0.42}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* Front luminous golden face */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[18.2, 6.8]} />
        <meshBasicMaterial
          map={headlineTex}
          transparent
          opacity={1}
          depthWrite={false}
        />
      </mesh>
      {/* Soft warm sky halo behind typography */}
      <sprite position={[0, 0, -0.6]} scale={[26, 11, 1]}>
        <spriteMaterial
          map={textures.glowSprite}
          color="#ffd166"
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}
