import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeatherMode } from '@cafe3d/shared';

interface ExteriorWorldProps {
  weather: WeatherMode;
}

interface HouseSpec {
  pos: [number, number, number];
  rotY: number;
  width: number;
  height: number;
  depth: number;
  wallColor: string;
  roofColor: string;
  roofStyle: 'gable' | 'flat';
}

// Sparse, thoughtfully spaced neighborhood cottages (removed all back houses & the 2 closest front red/green roof houses!)
const NEIGHBORHOOD_HOUSES: HouseSpec[] = [
  // Front street — far-left & far-right only, keeping the entire front entrance view wide open
  {
    pos: [-20.5, 0, 23.8],
    rotY: Math.PI,
    width: 5.8,
    height: 4.9,
    depth: 4.8,
    wallColor: '#e6decb',
    roofColor: '#8d5642',
    roofStyle: 'gable',
  },
  {
    pos: [14.8, 0, 25.5],
    rotY: -Math.PI * 0.78,
    width: 5.0,
    height: 4.0,
    depth: 4.5,
    wallColor: '#d8cfc0',
    roofColor: '#4e6352',
    roofStyle: 'flat',
  },

  // Across the right side-street — only 2 spaced cottages so the panoramic window has a wide view of the far mountains & setting sun
  {
    pos: [26.0, 0, -13.0],
    rotY: -Math.PI / 2,
    width: 5.4,
    height: 4.8,
    depth: 4.6,
    wallColor: '#e8e0cf',
    roofColor: '#8f5944',
    roofStyle: 'gable',
  },
  {
    pos: [26.0, 0, 10.5],
    rotY: -Math.PI / 2,
    width: 5.0,
    height: 4.1,
    depth: 4.4,
    wallColor: '#dfd1bd',
    roofColor: '#485d4c',
    roofStyle: 'flat',
  },

  // Single quiet cottage far on the left side
  {
    pos: [-23.5, 0, 3.5],
    rotY: Math.PI / 2,
    width: 5.4,
    height: 4.4,
    depth: 4.6,
    wallColor: '#e3dbc9',
    roofColor: '#4b614e',
    roofStyle: 'gable',
  },
];

interface MountainSpec {
  pos: [number, number, number];
  radius: number;
  height: number;
  layer: 'near' | 'far';
  rotY: number;
}

// Distant serene mountain range ONLY on the far right & back-right horizon (no front or left mountains!)
const MOUNTAINS: MountainSpec[] = [
  // Far panoramic horizon peaks framing the distant sunset sun
  { pos: [122, 0, -24], radius: 38, height: 35, layer: 'far', rotY: 0.4 },
  { pos: [124, 0, 38], radius: 36, height: 31, layer: 'far', rotY: 1.1 },
  { pos: [92, 0, -82], radius: 40, height: 33, layer: 'far', rotY: 0.25 },
  { pos: [38, 0, -106], radius: 38, height: 28, layer: 'far', rotY: 0.7 },

  // Mid-distant foothills forming a gentle valley saddle right below the setting sun
  { pos: [96, 0, -10], radius: 24, height: 17, layer: 'near', rotY: 0.8 },
  { pos: [100, 0, 30], radius: 26, height: 18, layer: 'near', rotY: 1.4 },
];

function SmallBuilding({ spec, isLit }: { spec: HouseSpec; isLit: boolean }) {
  const { pos, rotY, width, height, depth, wallColor, roofColor, roofStyle } = spec;
  const winCols = width > 5.4 ? [-1.5, 0, 1.5] : [-1.1, 1.1];
  const winRows = height > 4.6 ? [1.7, 3.4] : [1.85];

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[width + 0.14, 0.7, depth + 0.14]} />
        <meshStandardMaterial color="#6e655c" roughness={0.92} />
      </mesh>
      {roofStyle === 'gable' ? (
        <mesh position={[0, height + 1.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[Math.max(width, depth) * 0.78, 2.3, 4]} />
          <meshStandardMaterial color={roofColor} roughness={0.82} flatShading />
        </mesh>
      ) : (
        <mesh position={[0, height + 0.22, 0]} castShadow>
          <boxGeometry args={[width + 0.36, 0.44, depth + 0.36]} />
          <meshStandardMaterial color={roofColor} roughness={0.82} />
        </mesh>
      )}
      <mesh position={[0, 0.95, depth / 2 + 0.04]}>
        <boxGeometry args={[1.05, 1.85, 0.08]} />
        <meshStandardMaterial color="#593f2b" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.02, depth / 2 + 0.38]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[1.7, 0.1, 0.75]} />
        <meshStandardMaterial color={roofColor} roughness={0.8} />
      </mesh>
      {winRows.map((wy) =>
        winCols.map((wx) => {
          if (wy < 2.2 && Math.abs(wx) < 0.4) return null;
          return (
            <group key={`${wy}_${wx}`} position={[wx, wy, depth / 2 + 0.04]}>
              <mesh>
                <boxGeometry args={[0.92, 1.02, 0.06]} />
                <meshStandardMaterial color="#4a382b" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0, 0.03]}>
                <boxGeometry args={[0.74, 0.84, 0.02]} />
                <meshStandardMaterial
                  color={isLit ? '#ffdf9e' : '#a9c7d9'}
                  emissive={isLit ? '#ffae42' : '#000000'}
                  emissiveIntensity={isLit ? 1.5 : 0}
                  roughness={0.25}
                />
              </mesh>
            </group>
          );
        })
      )}
    </group>
  );
}

function StreetLamp({ position, isLit }: { position: [number, number, number]; isLit: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.1, 4.2, 6]} />
        <meshStandardMaterial color="#2b382d" roughness={0.7} />
      </mesh>
      <mesh position={[0, 4.15, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.75, 6]} />
        <meshStandardMaterial color="#2b382d" roughness={0.7} />
      </mesh>
      <mesh position={[0, 4.12, 0.68]}>
        <coneGeometry args={[0.24, 0.18, 7]} />
        <meshStandardMaterial color="#2b382d" flatShading />
      </mesh>
      <mesh position={[0, 3.92, 0.68]}>
        <sphereGeometry args={[0.16, 8, 8]} />
        <meshStandardMaterial
          color="#fff4cc"
          emissive="#ffb444"
          emissiveIntensity={isLit ? 2.6 : 0.2}
        />
      </mesh>
    </group>
  );
}

function LowPolyCloud({
  position,
  scale = 1,
  color,
}: {
  position: [number, number, number];
  scale?: number;
  color: string;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0, 0]}>
        <dodecahedronGeometry args={[3.2, 0]} />
        <meshStandardMaterial color={color} roughness={0.95} flatShading fog={false} />
      </mesh>
      <mesh position={[-2.8, -0.45, 0.2]}>
        <dodecahedronGeometry args={[2.3, 0]} />
        <meshStandardMaterial color={color} roughness={0.95} flatShading fog={false} />
      </mesh>
      <mesh position={[2.9, -0.35, -0.1]}>
        <dodecahedronGeometry args={[2.5, 0]} />
        <meshStandardMaterial color={color} roughness={0.95} flatShading fog={false} />
      </mesh>
    </group>
  );
}

export function ExteriorWorld({ weather }: ExteriorWorldProps) {
  const cloudsRef = useRef<THREE.Group>(null);
  const sunHaloRef = useRef<THREE.Mesh>(null);
  const isWarmLit = weather !== 'sunny';

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.009;
    }
    if (sunHaloRef.current && weather === 'sunset') {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.4) * 0.04;
      sunHaloRef.current.scale.setScalar(pulse);
    }
  });

  const roadColor = weather === 'rain' ? '#333b3f' : '#4a4e50';
  const sidewalkColor = weather === 'rain' ? '#6c736d' : '#b7b3a4';

  const mountainNearColor =
    weather === 'sunny' ? '#4f7556' : weather === 'sunset' ? '#624d5e' : '#2a3e40';
  const mountainFarColor =
    weather === 'sunny' ? '#749985' : weather === 'sunset' ? '#7a5469' : '#23333b';
  const cloudColor =
    weather === 'sunny' ? '#ffffff' : weather === 'sunset' ? '#ffb78a' : '#526575';

  return (
    <group>
      {/* ================= ROADS, SIDEWALKS & CROSSWALK ================= */}
      <mesh position={[0, -0.02, 15.2]} receiveShadow>
        <boxGeometry args={[150, 0.05, 6.2]} />
        <meshStandardMaterial color={roadColor} roughness={weather === 'rain' ? 0.3 : 0.92} />
      </mesh>
      <mesh position={[17.5, -0.018, 2]} receiveShadow>
        <boxGeometry args={[5.4, 0.05, 130]} />
        <meshStandardMaterial color={roadColor} roughness={weather === 'rain' ? 0.3 : 0.92} />
      </mesh>

      {/* Pale Stone Sidewalks */}
      <mesh position={[-12, 0.01, 11.4]} receiveShadow>
        <boxGeometry args={[52, 0.1, 1.6]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.9} />
      </mesh>
      <mesh position={[44, 0.01, 11.4]} receiveShadow>
        <boxGeometry args={[46, 0.1, 1.6]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.01, 19.1]} receiveShadow>
        <boxGeometry args={[140, 0.1, 1.7]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.9} />
      </mesh>
      <mesh position={[14.0, 0.01, -18]} receiveShadow>
        <boxGeometry args={[1.6, 0.1, 58]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.9} />
      </mesh>
      <mesh position={[21.0, 0.01, -18]} receiveShadow>
        <boxGeometry args={[1.6, 0.1, 58]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.9} />
      </mesh>

      {/* Dashed Center Road Lines */}
      {Array.from({ length: 20 }, (_, i) => {
        const x = -54 + i * 5.8;
        if (x > 13.5 && x < 21.5) return null;
        return (
          <mesh key={`fl_${i}`} position={[x, 0.012, 15.2]}>
            <boxGeometry args={[2.6, 0.01, 0.16]} />
            <meshStandardMaterial color="#f5e6c4" roughness={0.85} />
          </mesh>
        );
      })}
      {Array.from({ length: 16 }, (_, i) => {
        const z = -40 + i * 5.8;
        if (z > 11 && z < 19.5) return null;
        return (
          <mesh key={`sl_${i}`} position={[17.5, 0.012, z]}>
            <boxGeometry args={[0.16, 0.01, 2.6]} />
            <meshStandardMaterial color="#f5e6c4" roughness={0.85} />
          </mesh>
        );
      })}

      {/* Zebra Crosswalk */}
      {[-1.8, -0.9, 0, 0.9, 1.8].map((dz) => (
        <mesh key={dz} position={[12.8, 0.014, 15.2 + dz]}>
          <boxGeometry args={[2.2, 0.01, 0.42]} />
          <meshStandardMaterial color="#f2efe9" roughness={0.85} />
        </mesh>
      ))}

      {/* Vintage Streetlamps */}
      <StreetLamp position={[-9.5, 0, 11.4]} isLit={isWarmLit} />
      <StreetLamp position={[6.5, 0, 11.4]} isLit={isWarmLit} />
      <StreetLamp position={[-2.0, 0, 19.0]} isLit={isWarmLit} />
      <StreetLamp position={[13.8, 0, 3.0]} isLit={isWarmLit} />
      <StreetLamp position={[13.8, 0, -9.0]} isLit={isWarmLit} />

      {/* Parked Moss-Green Scooter outside the Café */}
      <group position={[6.4, 0.06, 10.6]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.22, -0.42]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.12, 10]} />
          <meshStandardMaterial color="#27272a" />
        </mesh>
        <mesh position={[0, 0.22, 0.44]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.12, 10]} />
          <meshStandardMaterial color="#27272a" />
        </mesh>
        <mesh position={[0, 0.42, -0.1]} castShadow>
          <boxGeometry args={[0.42, 0.34, 0.95]} />
          <meshStandardMaterial color="#68876d" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.62, -0.25]} castShadow>
          <boxGeometry args={[0.36, 0.12, 0.56]} />
          <meshStandardMaterial color="#6b472d" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.72, 0.42]} rotation={[-0.2, 0, 0]} castShadow>
          <boxGeometry args={[0.32, 0.62, 0.16]} />
          <meshStandardMaterial color="#68876d" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.95, 0.52]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial
            color="#fff7d6"
            emissive="#ffca64"
            emissiveIntensity={isWarmLit ? 1.8 : 0.2}
          />
        </mesh>
      </group>

      {/* ================= SPARSE COZY NEIGHBORHOOD BUILDINGS ================= */}
      {NEIGHBORHOOD_HOUSES.map((spec, idx) => (
        <SmallBuilding key={idx} spec={spec} isLit={isWarmLit} />
      ))}

      {/* ================= FARAWAY LAYERED MOUNTAIN RANGE (RIGHT & BACK-RIGHT ONLY) ================= */}
      {MOUNTAINS.map((m, idx) => (
        <group key={idx} position={m.pos} rotation={[0, m.rotY, 0]}>
          <mesh position={[0, m.height / 2 - 0.5, 0]}>
            <coneGeometry args={[m.radius, m.height, 6]} />
            <meshStandardMaterial
              color={m.layer === 'near' ? mountainNearColor : mountainFarColor}
              roughness={0.95}
              flatShading
            />
          </mesh>
          {m.layer === 'far' && m.height >= 30 && (
            <mesh position={[0, m.height * 0.84, 0]}>
              <coneGeometry args={[m.radius * 0.25, m.height * 0.26, 6]} />
              <meshStandardMaterial
                color={
                  weather === 'sunset'
                    ? '#e0967e'
                    : weather === 'sunny'
                    ? '#e2eee9'
                    : '#4b5d69'
                }
                roughness={0.92}
                flatShading
              />
            </mesh>
          )}
        </group>
      ))}

      {/* ================= DISTANT RADIANT SUN OVER FAR MOUNTAINS ================= */}
      {weather === 'sunset' && (
        <group position={[132, 23, 12]}>
          {/* Bright glowing sunset sun disc */}
          <mesh>
            <sphereGeometry args={[9.2, 20, 16]} />
            <meshBasicMaterial color="#ffe294" fog={false} />
          </mesh>
          {/* Inner warm orange corona halo */}
          <mesh ref={sunHaloRef}>
            <sphereGeometry args={[13.8, 20, 16]} />
            <meshBasicMaterial color="#ff8547" transparent opacity={0.32} fog={false} />
          </mesh>
          {/* Outer atmospheric sunset bloom */}
          <mesh>
            <sphereGeometry args={[21.0, 18, 14]} />
            <meshBasicMaterial color="#ff5e5b" transparent opacity={0.13} fog={false} />
          </mesh>
        </group>
      )}

      {weather === 'sunny' && (
        <group position={[110, 56, 16]}>
          <mesh>
            <sphereGeometry args={[7.0, 16, 14]} />
            <meshBasicMaterial color="#fff9d6" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[11.0, 16, 14]} />
            <meshBasicMaterial color="#ffe899" transparent opacity={0.26} fog={false} />
          </mesh>
        </group>
      )}

      {/* ================= HIGH DRIFTING LOW-POLY CLOUDS ================= */}
      <group ref={cloudsRef}>
        <LowPolyCloud position={[78, 34, 20]} scale={1.8} color={cloudColor} />
        <LowPolyCloud position={[64, 38, -42]} scale={1.6} color={cloudColor} />
        <LowPolyCloud position={[-32, 36, -68]} scale={1.8} color={cloudColor} />
        <LowPolyCloud position={[-76, 33, 12]} scale={1.6} color={cloudColor} />
        <LowPolyCloud position={[-18, 35, 72]} scale={1.7} color={cloudColor} />
      </group>
    </group>
  );
}
