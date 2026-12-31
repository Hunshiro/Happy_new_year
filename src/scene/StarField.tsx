import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralTexturePack } from '../utils/textures';

interface StarFieldProps {
  textures: ProceduralTexturePack;
  moonBurstTrigger: number;
  onMoonClick: () => void;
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
  varying vec3 vWorldPos;
  void main() {
    float h = normalize(vWorldPos).y;
    vec3 horizon = vec3(0.095, 0.085, 0.25);
    vec3 mid = vec3(0.045, 0.055, 0.165);
    vec3 zenith = vec3(0.02, 0.024, 0.082);
    vec3 col = mix(horizon, mid, smoothstep(-0.15, 0.35, h));
    col = mix(col, zenith, smoothstep(0.28, 0.92, h));
    // Soft twilight magenta/cyan band near low horizon
    float band = exp(-pow((h - 0.06) * 5.0, 2.0));
    col += vec3(0.11, 0.04, 0.16) * band * 0.65;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const MOON_POS = new THREE.Vector3(-18, 22, -28);

export function StarField({
  textures,
  moonBurstTrigger,
  onMoonClick,
  reducedMotion,
}: StarFieldProps) {
  const [moonHovered, setMoonHovered] = useState(false);
  const cloudsRef = useRef<THREE.Group>(null);
  const burstPointsRef = useRef<THREE.Points>(null);
  const burstLifeRef = useRef(0);
  const lastTriggerRef = useRef(0);

  // Twinkling multi-colored starfield geometry
  const { starGeo, starMat } = useMemo(() => {
    const count = 900;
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
      starGeo.dispose();
      starMat.dispose();
      burstGeo.dispose();
    };
  }, [starGeo, starMat, burstGeo]);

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
    if (!reducedMotion) {
      starMat.uniforms.uTime.value = state.clock.elapsedTime;
    }

    // Gentle cloud drift
    if (cloudsRef.current && !reducedMotion) {
      cloudsRef.current.children.forEach((cloud, i) => {
        const sp = clouds[i]?.speed ?? 0.2;
        cloud.position.x += sp * dt;
        if (cloud.position.x > 34) cloud.position.x = -34;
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

  return (
    <group name="sky-and-moon">
      {/* Night Gradient Sky Dome */}
      <mesh>
        <sphereGeometry args={[105, 32, 20]} />
        <shaderMaterial
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Twinkling Stars */}
      <points geometry={starGeo} material={starMat} />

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
            color="#d8e4ff"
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
              <meshStandardMaterial color="#272b58" roughness={0.95} transparent opacity={0.62} />
            </mesh>
            <mesh position={[1.25, -0.22, 0.25]}>
              <dodecahedronGeometry args={[0.98, 1]} />
              <meshStandardMaterial color="#212650" roughness={0.95} transparent opacity={0.58} />
            </mesh>
            <mesh position={[-1.2, -0.25, -0.15]}>
              <dodecahedronGeometry args={[1.05, 1]} />
              <meshStandardMaterial color="#2e3166" roughness={0.95} transparent opacity={0.58} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
