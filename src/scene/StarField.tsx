import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTexturePack } from '../utils/textures';
import { SkyMood } from '../types/city';

interface StarFieldProps {
  textures: ProceduralTexturePack;
  skyMood: SkyMood;
  moonBurstTrigger: number;
  onMoonClick: () => void;
  constellationLit: boolean;
  onConstellationClick: () => void;
  reducedMotion: boolean;
}

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform float uTime;
  uniform float uTwilight;
  uniform float uAurora;
  varying vec3 vWorldPos;
  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = dir.y;

    // Midnight palette
    vec3 midHorizon = vec3(0.095, 0.085, 0.25);
    vec3 midMid = vec3(0.045, 0.055, 0.165);
    vec3 midZenith = vec3(0.02, 0.024, 0.082);
    vec3 midnightCol = mix(midHorizon, midMid, smoothstep(-0.15, 0.35, h));
    midnightCol = mix(midnightCol, midZenith, smoothstep(0.28, 0.92, h));
    float midBand = exp(-pow((h - 0.06) * 5.0, 2.0));
    midnightCol += vec3(0.11, 0.04, 0.16) * midBand * 0.65;

    // Twilight palette (warm peach/lavender dusk into deep violet)
    vec3 twiHorizon = vec3(0.32, 0.17, 0.28);
    vec3 twiMid = vec3(0.17, 0.11, 0.28);
    vec3 twiZenith = vec3(0.055, 0.045, 0.155);
    vec3 twilightCol = mix(twiHorizon, twiMid, smoothstep(-0.12, 0.34, h));
    twilightCol = mix(twilightCol, twiZenith, smoothstep(0.28, 0.92, h));
    float twiBand = exp(-pow((h - 0.04) * 5.8, 2.0));
    twilightCol += vec3(0.24, 0.11, 0.09) * twiBand * 0.58;

    // Aurora palette (arctic navy with shimmering emerald-cyan-violet curtains)
    vec3 aurHorizon = vec3(0.04, 0.12, 0.2);
    vec3 aurMid = vec3(0.02, 0.06, 0.14);
    vec3 aurZenith = vec3(0.012, 0.022, 0.075);
    vec3 auroraCol = mix(aurHorizon, aurMid, smoothstep(-0.15, 0.36, h));
    auroraCol = mix(auroraCol, aurZenith, smoothstep(0.28, 0.92, h));
    float wave1 = sin(dir.x * 5.2 + uTime * 0.38 + sin(dir.z * 3.1 + uTime * 0.22));
    float wave2 = sin(dir.x * 3.6 - dir.z * 4.4 - uTime * 0.28);
    float curtain = smoothstep(0.04, 0.28, h) * smoothstep(0.72, 0.22, h);
    float ribbon = pow(max(0.0, 0.5 + 0.5 * wave1), 2.4) * 0.65
                 + pow(max(0.0, 0.5 + 0.5 * wave2), 3.0) * 0.45;
    auroraCol += mix(vec3(0.06, 0.46, 0.38), vec3(0.24, 0.18, 0.52), 0.5 + 0.5 * sin(dir.x * 2.5 + uTime * 0.2)) * curtain * ribbon * 0.78;

    vec3 col = midnightCol;
    col = mix(col, twilightCol, uTwilight);
    col = mix(col, auroraCol, uAurora);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const MOON_POS = new THREE.Vector3(-18, 22, -28);
const CONSTELLATION_POS = new THREE.Vector3(14, 20.5, -24);

function createVPConstellationTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  // Soft warm glow behind letters
  const grad = ctx.createRadialGradient(256, 96, 18, 256, 96, 200);
  grad.addColorStop(0, 'rgba(255, 220, 150, 0.42)');
  grad.addColorStop(0.55, 'rgba(245, 155, 184, 0.18)');
  grad.addColorStop(1, 'rgba(245, 155, 184, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 600 92px Georgia, "Times New Roman", serif';
  ctx.shadowColor = 'rgba(255, 209, 102, 0.95)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#fff5da';
  ctx.fillText('V & P', 256, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ShootingStarState {
  active: boolean;
  progress: number;
  cooldown: number;
  start: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
}

export function StarField({
  textures,
  skyMood,
  moonBurstTrigger,
  onMoonClick,
  constellationLit,
  onConstellationClick,
  reducedMotion,
}: StarFieldProps) {
  const [moonHovered, setMoonHovered] = useState(false);
  const [clusterHovered, setClusterHovered] = useState(false);
  const cloudsRef = useRef<THREE.Group>(null);
  const burstPointsRef = useRef<THREE.Points>(null);
  const burstLifeRef = useRef(0);
  const lastTriggerRef = useRef(0);
  const constellationGroupRef = useRef<THREE.Group>(null);
  const constellationGlowRef = useRef(0);
  const shootingRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Sky dome shader material with mood blend uniforms
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uTwilight: { value: 0 },
          uAurora: { value: 0 },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );

  // Twinkling multi-colored starfield geometry
  const { starGeo, starMat } = useMemo(() => {
    const count = 920;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const palette = [
      new THREE.Color('#fff7e6'),
      new THREE.Color('#a6d8ff'),
      new THREE.Color('#ffd9ec'),
      new THREE.Color('#ffe08a'),
    ];

    for (let i = 0; i < count; i++) {
      const r = 46 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 1.15 - 0.15);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.95 + 1.5;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        attribute float aPhase;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        void main() {
          vColor = color;
          vTwinkle = 0.55 + 0.45 * sin(uTime * 1.9 + aPhase);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp((135.0 / -mvPos.z) * (0.75 + 0.5 * vTwinkle), 1.5, 6.5);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.0);
          gl_FragColor = vec4(vColor, glow * vTwinkle);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { starGeo: geo, starMat: mat };
  }, []);

  // Heart constellation line & star coordinates + "V & P" canvas glow
  const { heartLineObj, heartStarPositions, vpTex, heartLineMat } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const starPts: [number, number, number][] = [];
    const segments = 16;
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.25;
      const hy =
        (13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)) *
        0.25;
      pts.push(new THREE.Vector3(hx, hy, 0));
      if (i < segments && i % 2 === 0) {
        starPts.push([hx, hy, 0.04]);
      }
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: '#ffd166',
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lineObj = new THREE.Line(geo, mat);
    return {
      heartLineObj: lineObj,
      heartStarPositions: starPts,
      vpTex: createVPConstellationTexture(),
      heartLineMat: mat,
    };
  }, []);

  // Periodic shooting stars state pool
  const shootingStates = useRef<ShootingStarState[]>([
    {
      active: false,
      progress: 0,
      cooldown: 1.8,
      start: new THREE.Vector3(-28, 32, -26),
      dir: new THREE.Vector3(0.84, -0.34, 0.24).normalize(),
      speed: 36,
    },
    {
      active: false,
      progress: 0,
      cooldown: 5.5,
      start: new THREE.Vector3(24, 35, -30),
      dir: new THREE.Vector3(-0.78, -0.38, 0.3).normalize(),
      speed: 32,
    },
    {
      active: false,
      progress: 0,
      cooldown: 9.2,
      start: new THREE.Vector3(-12, 36, -34),
      dir: new THREE.Vector3(0.7, -0.44, 0.28).normalize(),
      speed: 40,
    },
  ]);

  // Moon magic particle burst pool
  const { burstGeo, burstVelocities } = useMemo(() => {
    const count = 90;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const vels = new Float32Array(count * 3);
    const pal = [
      new THREE.Color('#fff5cc'),
      new THREE.Color('#ffd166'),
      new THREE.Color('#a6e7ff'),
      new THREE.Color('#f5a6cc'),
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = MOON_POS.x;
      pos[i * 3 + 1] = MOON_POS.y;
      pos[i * 3 + 2] = MOON_POS.z;
      const c = pal[i % pal.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 4 + Math.random() * 8;
      vels[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      vels[i * 3 + 1] = Math.cos(phi) * spd;
      vels[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { burstGeo: g, burstVelocities: vels };
  }, []);

  useEffect(() => {
    return () => {
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      burstGeo.dispose();
      heartLineObj.geometry.dispose();
      heartLineMat.dispose();
      vpTex.dispose();
    };
  }, [skyMat, starGeo, starMat, burstGeo, heartLineObj, heartLineMat, vpTex]);

  // Stylized drifting low-poly clouds
  const clouds = useMemo(
    () => [
      { pos: [-16, 16, -12], scale: 1.35, speed: 0.25 },
      { pos: [14, 18.5, -16], scale: 1.55, speed: 0.18 },
      { pos: [20, 14, 6], scale: 1.15, speed: 0.22 },
      { pos: [-22, 13.5, 10], scale: 1.25, speed: 0.2 },
      { pos: [4, 21, -24], scale: 1.4, speed: 0.15 },
    ],
    [],
  );

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Smoothly blend sky mood shader uniforms
    skyMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    skyMat.uniforms.uTwilight.value = THREE.MathUtils.damp(
      skyMat.uniforms.uTwilight.value,
      skyMood === 'twilight' ? 1 : 0,
      2.2,
      dt,
    );
    skyMat.uniforms.uAurora.value = THREE.MathUtils.damp(
      skyMat.uniforms.uAurora.value,
      skyMood === 'aurora' ? 1 : 0,
      2.2,
      dt,
    );

    if (!reducedMotion) {
      starMat.uniforms.uTime.value = t;
    }

    // Gentle cloud drift
    if (cloudsRef.current && !reducedMotion) {
      cloudsRef.current.children.forEach((cloud, i) => {
        const sp = clouds[i]?.speed ?? 0.2;
        cloud.position.x += sp * dt;
        if (cloud.position.x > 34) cloud.position.x = -34;
      });
    }

    // Orient constellation subtly toward the camera
    if (constellationGroupRef.current) {
      constellationGroupRef.current.lookAt(state.camera.position);
      const targetGlow = constellationLit ? 1 : clusterHovered ? 0.45 : 0.16;
      constellationGlowRef.current = THREE.MathUtils.damp(
        constellationGlowRef.current,
        targetGlow,
        3.2,
        dt,
      );
      heartLineMat.opacity =
        constellationGlowRef.current *
        (constellationLit ? 0.85 + 0.15 * Math.sin(t * 2.4) : 0.55);
    }

    // Periodic shooting stars streaking across the upper night sky
    if (!reducedMotion) {
      const up = new THREE.Vector3(0, 1, 0);
      shootingStates.current.forEach((s, i) => {
        const mesh = shootingRefs.current[i];
        if (!mesh) return;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (!s.active) {
          s.cooldown -= dt;
          mesh.visible = false;
          if (s.cooldown <= 0) {
            s.active = true;
            s.progress = 0;
            const side = Math.random() > 0.5 ? 1 : -1;
            s.start.set(-side * (16 + Math.random() * 18), 27 + Math.random() * 12, -24 - Math.random() * 14);
            s.dir.set(side * (0.72 + Math.random() * 0.28), -(0.28 + Math.random() * 0.18), 0.15 + Math.random() * 0.15).normalize();
            s.speed = 30 + Math.random() * 14;
            mesh.quaternion.setFromUnitVectors(up, s.dir);
          }
          return;
        }
        s.progress += dt;
        const maxDur = 1.25;
        if (s.progress >= maxDur) {
          s.active = false;
          s.cooldown = 4.2 + Math.random() * 5.5;
          mesh.visible = false;
          return;
        }
        const dist = s.progress * s.speed;
        mesh.position.copy(s.start).addScaledVector(s.dir, dist);
        const fade = Math.sin((s.progress / maxDur) * Math.PI);
        mat.opacity = fade * 0.92;
        mesh.visible = true;
      });
    } else {
      shootingRefs.current.forEach((m) => {
        if (m) m.visible = false;
      });
    }

    // Moon magical particle burst animation
    if (moonBurstTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = moonBurstTrigger;
      burstLifeRef.current = 1.0;
      const arr = burstGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < arr.length / 3; i++) {
        arr[i * 3] = MOON_POS.x;
        arr[i * 3 + 1] = MOON_POS.y;
        arr[i * 3 + 2] = MOON_POS.z;
      }
      burstGeo.attributes.position.needsUpdate = true;
    }

    if (burstPointsRef.current) {
      const mat = burstPointsRef.current.material as THREE.PointsMaterial;
      if (burstLifeRef.current > 0) {
        burstLifeRef.current = Math.max(0, burstLifeRef.current - dt * 0.42);
        const arr = burstGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < arr.length / 3; i++) {
          arr[i * 3] += burstVelocities[i * 3] * dt;
          arr[i * 3 + 1] += (burstVelocities[i * 3 + 1] - 1.2) * dt;
          arr[i * 3 + 2] += burstVelocities[i * 3 + 2] * dt;
        }
        burstGeo.attributes.position.needsUpdate = true;
        mat.opacity = burstLifeRef.current;
        burstPointsRef.current.visible = true;
      } else {
        burstPointsRef.current.visible = false;
      }
    }
  });

  const cloudColor =
    skyMood === 'twilight' ? '#4a2f56' : skyMood === 'aurora' ? '#1b3e4e' : '#272b58';

  return (
    <group name="sky-and-moon">
      {/* Night Gradient Sky Dome with Mood & Aurora Shader */}
      <mesh material={skyMat}>
        <sphereGeometry args={[105, 36, 22]} />
      </mesh>

      {/* Twinkling Stars */}
      <points geometry={starGeo} material={starMat} />

      {/* Periodic Shooting Stars */}
      {[0, 1, 2].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            shootingRefs.current[idx] = el;
          }}
          visible={false}
        >
          <cylinderGeometry args={[0.02, 0.16, 6.2, 6]} />
          <meshBasicMaterial
            color={idx === 1 ? '#ffe8b0' : '#d6f4ff'}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Clickable V & P Heart Constellation */}
      <group
        ref={constellationGroupRef}
        position={CONSTELLATION_POS.toArray()}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setClusterHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setClusterHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onConstellationClick();
        }}
      >
        {/* Invisible easy-hit target covering the star cluster */}
        <mesh visible={false}>
          <planeGeometry args={[10.5, 9.5]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>

        {/* Heart constellation connecting line */}
        <primitive object={heartLineObj} />

        {/* Glowing corner stars along the heart */}
        {heartStarPositions.map((pos, i) => (
          <sprite
            key={i}
            position={pos}
            scale={[constellationLit ? 1.55 : clusterHovered ? 1.2 : 0.85, constellationLit ? 1.55 : clusterHovered ? 1.2 : 0.85, 1]}
          >
            <spriteMaterial
              map={textures.glowSprite}
              color={i % 2 === 0 ? '#ffd166' : '#f7a6c4'}
              transparent
              opacity={constellationLit ? 0.95 : clusterHovered ? 0.72 : 0.45}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        ))}

        {/* Soft ambient halo around the cluster so visitors spot it naturally */}
        <sprite scale={[constellationLit ? 14 : 9.5, constellationLit ? 12 : 8.5, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color={constellationLit ? '#f59bb8' : '#a8d4ff'}
            transparent
            opacity={constellationLit ? 0.34 : clusterHovered ? 0.24 : 0.14}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>

        {/* Revealed "V & P" initials glowing inside the heart constellation */}
        {constellationLit && (
          <mesh position={[0, 0.15, 0.12]}>
            <planeGeometry args={[6.4, 2.4]} />
            <meshBasicMaterial
              map={vpTex}
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Interactive Glowing Full Moon */}
      <group
        position={MOON_POS.toArray()}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setMoonHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setMoonHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onMoonClick();
        }}
      >
        <mesh>
          <sphereGeometry args={[3.4, 28, 28]} />
          <meshStandardMaterial
            map={textures.moonMap}
            emissive="#fff3cc"
            emissiveMap={textures.moonMap}
            emissiveIntensity={moonHovered ? 1.7 : 1.18}
            roughness={0.85}
          />
        </mesh>
        {/* Atmospheric lunar halo */}
        <sprite scale={[moonHovered ? 17 : 14.5, moonHovered ? 17 : 14.5, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color={skyMood === 'aurora' ? '#b8f5ec' : skyMood === 'twilight' ? '#ffd9c2' : '#d8e4ff'}
            transparent
            opacity={moonHovered ? 0.62 : 0.42}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>

      {/* Moon Click Magical Particle Burst */}
      <points ref={burstPointsRef} geometry={burstGeo} visible={false}>
        <pointsMaterial
          size={1.45}
          map={textures.glowSprite}
          vertexColors
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Stylized Drifting Twilight Clouds */}
      <group ref={cloudsRef}>
        {clouds.map((c, idx) => (
          <group
            key={idx}
            position={c.pos as [number, number, number]}
            scale={c.scale}
          >
            <mesh position={[0, 0, 0]}>
              <dodecahedronGeometry args={[1.35, 1]} />
              <meshStandardMaterial color={cloudColor} roughness={0.95} transparent opacity={0.62} />
            </mesh>
            <mesh position={[1.25, -0.22, 0.25]}>
              <dodecahedronGeometry args={[0.98, 1]} />
              <meshStandardMaterial color={cloudColor} roughness={0.95} transparent opacity={0.56} />
            </mesh>
            <mesh position={[-1.2, -0.25, -0.15]}>
              <dodecahedronGeometry args={[1.05, 1]} />
              <meshStandardMaterial color={cloudColor} roughness={0.95} transparent opacity={0.56} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

