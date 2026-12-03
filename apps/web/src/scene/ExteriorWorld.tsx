import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeatherMode } from '@cafe3d/shared';

interface ExteriorWorldProps {
  weather: WeatherMode;
}

interface DistantPeakSpec {
  pos: [number, number, number];
  radius: number;
  height: number;
  rotY: number;
}

// A few serene, misty distant mountain peaks rising softly out of the far ocean horizon
const DISTANT_SEA_PEAKS: DistantPeakSpec[] = [
  { pos: [148, -1.8, -42], radius: 42, height: 34, rotY: 0.4 },
  { pos: [152, -1.8, 48], radius: 38, height: 28, rotY: 1.1 },
  { pos: [108, -1.8, -112], radius: 44, height: 32, rotY: 0.25 },
  { pos: [28, -1.8, -138], radius: 40, height: 26, rotY: 0.75 },
  { pos: [118, -1.8, 108], radius: 36, height: 24, rotY: 1.5 },
];

/**
 * Iconic Striped Sea Lighthouse perched on a Rocky Ocean Islet
 * with a slowly rotating golden light beam!
 */
function SeaLighthouse({
  position,
  weather,
}: {
  position: [number, number, number];
  weather: WeatherMode;
}) {
  const beamGroupRef = useRef<THREE.Group>(null);
  const surfRef = useRef<THREE.Mesh>(null);
  const isDramatic = weather !== 'sunny';

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (beamGroupRef.current) {
      beamGroupRef.current.rotation.y += dt * 0.55;
    }
    if (surfRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.9) * 0.035;
      surfRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={position}>
      {/* Animated white sea-foam surf ring around rocky islet */}
      <mesh ref={surfRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
        <ringGeometry args={[7.4, 9.2, 18]} />
        <meshBasicMaterial color="#e8f7ff" transparent opacity={0.48} />
      </mesh>

      {/* Low-poly Rocky Sea Islet */}
      <mesh position={[0, 1.4, 0]} receiveShadow>
        <cylinderGeometry args={[5.8, 8.2, 3.0, 9]} />
        <meshStandardMaterial color="#5c6361" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[-2.6, 2.2, 2.2]}>
        <dodecahedronGeometry args={[2.5, 0]} />
        <meshStandardMaterial color="#4e5654" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[3.2, 1.8, -2.0]}>
        <dodecahedronGeometry args={[2.2, 0]} />
        <meshStandardMaterial color="#676e6b" roughness={0.95} flatShading />
      </mesh>
      {/* Mossy grassy island top */}
      <mesh position={[0, 2.92, 0]}>
        <cylinderGeometry args={[5.5, 5.9, 0.35, 9]} />
        <meshStandardMaterial
          color={weather === 'rain' ? '#2e473a' : '#4a7052'}
          roughness={0.92}
          flatShading
        />
      </mesh>

      {/* Tiny Keeper's White Cottage beside Lighthouse */}
      <group position={[-2.6, 3.1, -1.6]} rotation={[0, 0.4, 0]}>
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[2.6, 2.0, 2.2]} />
          <meshStandardMaterial color="#f2ece0" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.55, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[2.15, 1.3, 4]} />
          <meshStandardMaterial color="#b9483b" roughness={0.8} flatShading />
        </mesh>
        {/* Warm glowing keeper window */}
        <mesh position={[0, 1.1, 1.13]}>
          <boxGeometry args={[0.7, 0.7, 0.04]} />
          <meshStandardMaterial
            color={isDramatic ? '#ffe49e' : '#9cc3d9'}
            emissive={isDramatic ? '#ffb03b' : '#000000'}
            emissiveIntensity={isDramatic ? 1.8 : 0}
          />
        </mesh>
      </group>

      {/* Two Coastal Pine Trees on Islet */}
      {[
        [3.1, 3.0, 1.8, 0.9],
        [-3.4, 3.0, 2.4, 0.75],
      ].map(([tx, ty, tz, sc], idx) => (
        <group key={idx} position={[tx, ty, tz]} scale={sc}>
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 1.4, 6]} />
            <meshStandardMaterial color="#593f2b" flatShading />
          </mesh>
          <mesh position={[0, 1.9, 0]}>
            <coneGeometry args={[1.0, 2.0, 6]} />
            <meshStandardMaterial color="#3c6344" flatShading />
          </mesh>
        </group>
      ))}

      {/* Classic Red & White Striped Lighthouse Tower */}
      <group position={[0.6, 3.0, 0.2]}>
        {/* Stone base plinth */}
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[2.0, 2.35, 1.8, 12]} />
          <meshStandardMaterial color="#d9d5cc" roughness={0.88} flatShading />
        </mesh>
        {/* Alternating red & white tapered tower rings */}
        <mesh position={[0, 3.1, 0]}>
          <cylinderGeometry args={[1.72, 2.0, 2.6, 12]} />
          <meshStandardMaterial color="#c44536" roughness={0.78} flatShading />
        </mesh>
        <mesh position={[0, 5.7, 0]}>
          <cylinderGeometry args={[1.48, 1.72, 2.6, 12]} />
          <meshStandardMaterial color="#f5f0e6" roughness={0.8} flatShading />
        </mesh>
        <mesh position={[0, 8.3, 0]}>
          <cylinderGeometry args={[1.28, 1.48, 2.6, 12]} />
          <meshStandardMaterial color="#c44536" roughness={0.78} flatShading />
        </mesh>
        <mesh position={[0, 10.6, 0]}>
          <cylinderGeometry args={[1.14, 1.28, 2.0, 12]} />
          <meshStandardMaterial color="#f5f0e6" roughness={0.8} flatShading />
        </mesh>

        {/* Observation Gallery Deck & Dark Iron Railing */}
        <mesh position={[0, 11.75, 0]}>
          <cylinderGeometry args={[1.65, 1.35, 0.35, 12]} />
          <meshStandardMaterial color="#27322d" roughness={0.65} />
        </mesh>
        <mesh position={[0, 12.25, 0]}>
          <cylinderGeometry args={[1.62, 1.62, 0.55, 12, 1, true]} />
          <meshStandardMaterial color="#27322d" wireframe />
        </mesh>

        {/* Glass Lantern Room + Glowing Beacon Core (OFF in bright sunny daylight, bright at sunset/night/rain!) */}
        <mesh position={[0, 12.9, 0]}>
          <cylinderGeometry args={[1.0, 1.0, 1.9, 10]} />
          <meshPhysicalMaterial
            color={isDramatic ? '#fff6d6' : '#d6e4eb'}
            transparent
            opacity={0.35}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, 12.9, 0]}>
          <sphereGeometry args={[0.68, 12, 10]} />
          {isDramatic ? (
            <meshBasicMaterial color="#fff3b0" fog={false} />
          ) : (
            <meshStandardMaterial color="#b9c6cc" roughness={0.35} metalness={0.25} />
          )}
        </mesh>

        {/* Conical Red Cupola Roof + Spire */}
        <mesh position={[0, 14.45, 0]}>
          <coneGeometry args={[1.26, 1.4, 10]} />
          <meshStandardMaterial color="#b53d2e" roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0, 15.4, 0]}>
          <cylinderGeometry args={[0.06, 0.1, 0.7, 6]} />
          <meshStandardMaterial color="#27322d" />
        </mesh>

        {/* Slowly Rotating Twin Lighthouse Light Beams (active at sunset, starry night & rain!) */}
        {isDramatic && (
          <group ref={beamGroupRef} position={[0, 12.9, 0]}>
            <mesh position={[14, -0.8, 0]} rotation={[0, 0, Math.PI / 2 - 0.06]}>
              <coneGeometry args={[3.4, 28, 14, 1, true]} />
              <meshBasicMaterial
                color="#ffe599"
                transparent
                opacity={weather === 'night' ? 0.3 : 0.24}
                side={THREE.DoubleSide}
                depthWrite={false}
                fog={false}
              />
            </mesh>
            <mesh position={[-14, -0.8, 0]} rotation={[0, 0, -Math.PI / 2 + 0.06]}>
              <coneGeometry args={[3.4, 28, 14, 1, true]} />
              <meshBasicMaterial
                color="#ffe599"
                transparent
                opacity={weather === 'night' ? 0.3 : 0.24}
                side={THREE.DoubleSide}
                depthWrite={false}
                fog={false}
              />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

function LowPolyCloud({
  position,
  scale = 1,
  color,
  isNight = false,
}: {
  position: [number, number, number];
  scale?: number;
  color: string;
  isNight?: boolean;
}) {
  const matProps = isNight
    ? {
        color: '#3b5675',
        emissive: '#1e3554',
        emissiveIntensity: 0.65,
        roughness: 0.95,
        flatShading: true,
        fog: false,
        transparent: true,
        opacity: 0.68,
      }
    : {
        color,
        roughness: 0.95,
        flatShading: true,
        fog: false,
      };
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0, 0]}>
        <dodecahedronGeometry args={[3.4, 0]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh position={[-2.9, -0.45, 0.2]}>
        <dodecahedronGeometry args={[2.4, 0]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh position={[3.0, -0.35, -0.1]}>
        <dodecahedronGeometry args={[2.6, 0]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
    </group>
  );
}

/**
 * Graceful Low-Poly Seagulls circling peacefully over the ocean
 */
function CirclingSeagulls() {
  const flockRef = useRef<THREE.Group>(null);
  const birds = useMemo(
    () => [
      { r: 26, h: 14, angle: 0.4, speed: 0.24 },
      { r: 31, h: 16.5, angle: 1.9, speed: 0.2 },
      { r: 28, h: 12.5, angle: 3.6, speed: 0.22 },
      { r: 36, h: 18, angle: 5.1, speed: 0.18 },
    ],
    []
  );

  useFrame((state) => {
    if (!flockRef.current) return;
    const t = state.clock.elapsedTime;
    flockRef.current.children.forEach((bird, idx) => {
      const b = birds[idx];
      if (!b) return;
      const a = b.angle + t * b.speed;
      bird.position.set(
        Math.cos(a) * b.r + 12,
        b.h + Math.sin(t * 2.2 + idx) * 0.45,
        Math.sin(a) * b.r + 8
      );
      bird.rotation.y = -a;
      // Subtle wing flap on left & right wing children
      const flap = Math.sin(t * 5.2 + idx * 1.4) * 0.28;
      if (bird.children[0]) bird.children[0].rotation.z = 0.22 + flap;
      if (bird.children[1]) bird.children[1].rotation.z = -0.22 - flap;
    });
  });

  return (
    <group ref={flockRef}>
      {birds.map((_, i) => (
        <group key={i}>
          <mesh position={[-0.36, 0, 0]}>
            <boxGeometry args={[0.72, 0.05, 0.22]} />
            <meshBasicMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0.36, 0, 0]}>
            <boxGeometry args={[0.72, 0.05, 0.22]} />
            <meshBasicMaterial color="#f8fafc" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Twinkling Night Sky Starfield Dome (1 InstancedMesh draw call, visible on clear starry nights!)
 */
function StarryNightSky() {
  const starsRef = useRef<THREE.InstancedMesh>(null);
  const starCount = 180;
  const stars = useMemo(() => {
    const arr: Array<{ x: number; y: number; z: number; size: number; phase: number; speed: number }> = [];
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const elev = 0.14 + Math.random() * 0.82; // above ocean horizon
      const r = 175 + Math.random() * 45;
      const horiz = Math.cos(elev * (Math.PI / 2)) * r;
      arr.push({
        x: Math.cos(theta) * horiz,
        y: Math.sin(elev * (Math.PI / 2)) * r,
        z: Math.sin(theta) * horiz,
        size: 0.45 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        speed: 1.4 + Math.random() * 2.2,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!starsRef.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < starCount; i++) {
      const s = stars[i];
      const twinkle = s.size * (0.65 + 0.35 * Math.sin(t * s.speed + s.phase));
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.setScalar(twinkle);
      dummy.updateMatrix();
      starsRef.current.setMatrixAt(i, dummy.matrix);
    }
    starsRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={starsRef} args={[undefined, undefined, starCount]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#eef6ff" fog={false} />
    </instancedMesh>
  );
}

export function ExteriorWorld({ weather }: ExteriorWorldProps) {
  const cloudsRef = useRef<THREE.Group>(null);
  const sunHaloRef = useRef<THREE.Mesh>(null);
  const wavesRef = useRef<THREE.InstancedMesh>(null);

  const waveCount = 85;
  const waveData = useMemo(() => {
    const arr: Array<{ x: number; z: number; len: number; phase: number; speed: number }> = [];
    for (let i = 0; i < waveCount; i++) {
      // Distribute shimmering ocean crests all around the ship (keeping clear of the hull footprint!)
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 115;
      arr.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist + 2,
        len: 2.2 + Math.random() * 4.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 0.7,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.009;
    }
    if (sunHaloRef.current && weather === 'sunset') {
      const pulse = 1 + Math.sin(t * 1.4) * 0.04;
      sunHaloRef.current.scale.setScalar(pulse);
    }

    // Gently animate sparkling ocean wave crests across the sea
    if (wavesRef.current) {
      for (let i = 0; i < waveCount; i++) {
        const w = waveData[i];
        const driftX = w.x + Math.sin(t * 0.35 + w.phase) * 1.4;
        const bobY = -1.56 + Math.sin(t * w.speed + w.phase) * 0.05;
        const scalePulse = 0.75 + Math.sin(t * w.speed * 1.2 + w.phase) * 0.25;
        dummy.position.set(driftX, bobY, w.z);
        dummy.rotation.set(0, 0.15, 0);
        dummy.scale.set(w.len * scalePulse, 1, 0.35);
        dummy.updateMatrix();
        wavesRef.current.setMatrixAt(i, dummy.matrix);
      }
      wavesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const oceanMainColor =
    weather === 'sunny'
      ? '#1986b5'
      : weather === 'sunset'
      ? '#1e4a69'
      : weather === 'night'
      ? '#0c2740'
      : '#123547';
  const oceanDeepColor =
    weather === 'sunny'
      ? '#0e608a'
      : weather === 'sunset'
      ? '#142f47'
      : weather === 'night'
      ? '#071729'
      : '#0b2230';
  const waveCrestColor =
    weather === 'sunny'
      ? '#c8f1ff'
      : weather === 'sunset'
      ? '#ffd7b0'
      : weather === 'night'
      ? '#90c8eb'
      : '#7ea5b8';

  const peakColor =
    weather === 'sunny'
      ? '#6d9cb0'
      : weather === 'sunset'
      ? '#70556b'
      : weather === 'night'
      ? '#192d42'
      : '#263c47';
  const cloudColor =
    weather === 'sunny'
      ? '#ffffff'
      : weather === 'sunset'
      ? '#ffb78a'
      : weather === 'night'
      ? '#2d435c'
      : '#526575';

  return (
    <group>
      {/* ================= VAST DEEP-BLUE OCEAN ================= */}
      {/* Deep seabed under-layer for rich ocean depth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]}>
        <planeGeometry args={[520, 520]} />
        <meshBasicMaterial color={oceanDeepColor} />
      </mesh>

      {/* Main shimmering turquoise-blue ocean surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.65, 0]} receiveShadow>
        <planeGeometry args={[500, 500]} />
        <meshStandardMaterial
          color={oceanMainColor}
          roughness={weather === 'rain' ? 0.28 : 0.2}
          metalness={0.22}
        />
      </mesh>

      {/* Animated sparkling ocean wave crests (1 draw call via InstancedMesh!) */}
      <instancedMesh ref={wavesRef} args={[undefined, undefined, waveCount]} frustumCulled={false}>
        <boxGeometry args={[1, 0.04, 1]} />
        <meshBasicMaterial color={waveCrestColor} transparent opacity={0.42} />
      </instancedMesh>

      {/* Shimmering Golden Sunset Reflection Path on the Ocean Surface */}
      {weather === 'sunset' && (
        <group position={[62, -1.59, 9]} rotation={[0, -0.1, 0]}>
          {[0, 14, 28, 42, 56, 70].map((dx, i) => (
            <mesh key={dx} position={[dx - 26, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[9.5, 4.5 + i * 1.4]} />
              <meshBasicMaterial
                color="#ffbe76"
                transparent
                opacity={0.24 - i * 0.02}
                fog={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Shimmering Silver Moonbeam Reflection Path on the Night Ocean */}
      {weather === 'night' && (
        <group position={[58, -1.59, 14]} rotation={[0, -0.18, 0]}>
          {[0, 14, 28, 42, 56, 70].map((dx, i) => (
            <mesh key={dx} position={[dx - 26, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[8.5, 3.6 + i * 1.1]} />
              <meshBasicMaterial
                color="#cfe8ff"
                transparent
                opacity={0.2 - i * 0.018}
                fog={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* ================= ICONIC SEA LIGHTHOUSE ON ROCKY ISLET ================= */}
      {/* Positioned clearly in view out the panoramic right window & outdoor ship bow deck */}
      <SeaLighthouse position={[46, -1.7, 15]} weather={weather} />

      {/* ================= MISTY DISTANT MOUNTAIN PEAKS ON FAR SEA HORIZON ================= */}
      {DISTANT_SEA_PEAKS.map((p, idx) => (
        <group key={idx} position={p.pos} rotation={[0, p.rotY, 0]}>
          <mesh position={[0, p.height / 2, 0]}>
            <coneGeometry args={[p.radius, p.height, 6]} />
            <meshStandardMaterial color={peakColor} roughness={0.96} flatShading />
          </mesh>
        </group>
      ))}

      {/* ================= CIRCLING SEAGULLS (daytime & golden hour) ================= */}
      {(weather === 'sunny' || weather === 'sunset') && <CirclingSeagulls />}

      {/* ================= RADIANT SUN, FULL MOON & STARRY NIGHT SKY ================= */}
      {weather === 'sunset' && (
        <group position={[145, 22, 10]}>
          <mesh>
            <sphereGeometry args={[9.6, 20, 16]} />
            <meshBasicMaterial color="#ffe294" fog={false} />
          </mesh>
          <mesh ref={sunHaloRef}>
            <sphereGeometry args={[14.5, 20, 16]} />
            <meshBasicMaterial color="#ff8547" transparent opacity={0.32} fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[22.0, 18, 14]} />
            <meshBasicMaterial color="#ff5e5b" transparent opacity={0.13} fog={false} />
          </mesh>
        </group>
      )}

      {weather === 'sunny' && (
        <group position={[118, 56, 16]}>
          <mesh>
            <sphereGeometry args={[7.2, 16, 14]} />
            <meshBasicMaterial color="#fff9d6" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[11.2, 16, 14]} />
            <meshBasicMaterial color="#ffe899" transparent opacity={0.26} fog={false} />
          </mesh>
        </group>
      )}

      {weather === 'night' && (
        <>
          <StarryNightSky />
          {/* Luminous Silver-Cream Full Moon over the Night Sea */}
          <group position={[118, 46, 24]}>
            <mesh>
              <sphereGeometry args={[7.2, 20, 16]} />
              <meshBasicMaterial color="#f5f8ff" fog={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[11.5, 18, 14]} />
              <meshBasicMaterial color="#9cc8ff" transparent opacity={0.22} fog={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[17.5, 16, 12]} />
              <meshBasicMaterial color="#6ca6eb" transparent opacity={0.09} fog={false} />
            </mesh>
          </group>
        </>
      )}

      {/* ================= DRIFTING SEA CLOUDS ================= */}
      <group ref={cloudsRef}>
        <LowPolyCloud position={[82, 34, 20]} scale={1.9} color={cloudColor} isNight={weather === 'night'} />
        <LowPolyCloud position={[68, 39, -46]} scale={1.7} color={cloudColor} isNight={weather === 'night'} />
        <LowPolyCloud position={[-36, 36, -72]} scale={1.8} color={cloudColor} isNight={weather === 'night'} />
        <LowPolyCloud position={[-80, 33, 16]} scale={1.7} color={cloudColor} isNight={weather === 'night'} />
        <LowPolyCloud position={[-20, 36, 78]} scale={1.8} color={cloudColor} isNight={weather === 'night'} />
      </group>
    </group>
  );
}
