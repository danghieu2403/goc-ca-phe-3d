import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeatherMode } from '@cafe3d/shared';
import { BaristaNpc } from './BaristaNpc';

interface CafeArchitectureProps {
  weather: WeatherMode;
  musicPlaying: boolean;
  onFloorClick: (point: THREE.Vector3) => void;
  onCounterClick: () => void;
  onJukeboxClick: () => void;
}

function LowPolyTree({
  position,
  scale = 1,
  tint = '#456847',
}: {
  position: [number, number, number];
  scale?: number;
  tint?: string;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.24, 1.8, 6]} />
        <meshStandardMaterial color="#59402e" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 2.2, 0]} castShadow>
        <coneGeometry args={[1.15, 1.8, 7]} />
        <meshStandardMaterial color={tint} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 3.1, 0]} castShadow>
        <coneGeometry args={[0.82, 1.4, 7]} />
        <meshStandardMaterial color="#587c57" roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

function PottedPlant({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Matte moss-ceramic planter pot */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.25, 0.6, 8]} />
        <meshStandardMaterial color="#465c49" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.06, 8]} />
        <meshStandardMaterial color="#3b281c" roughness={1} />
      </mesh>
      {/* Lush foliage */}
      <mesh position={[0, 0.96, 0]} castShadow>
        <dodecahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color="#4f7a53" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0.2, 1.24, 0.12]} castShadow>
        <dodecahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#689469" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[-0.18, 1.14, -0.14]} castShadow>
        <dodecahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial color="#3c6140" roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

function PendantLamp({
  position,
  isLit,
}: {
  position: [number, number, number];
  isLit: boolean;
}) {
  return (
    <group position={position}>
      {/* Cord */}
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.3, 5]} />
        <meshStandardMaterial color="#252924" />
      </mesh>
      {/* Moss-green matte dome shade with brass collar */}
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.055, 0.07, 0.08, 8]} />
        <meshStandardMaterial color="#c9a25e" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0]} castShadow>
        <coneGeometry args={[0.34, 0.25, 10, 1, true]} />
        <meshStandardMaterial
          color="#3b523f"
          roughness={0.55}
          side={THREE.DoubleSide}
          flatShading
        />
      </mesh>
      {/* Warm Edison bulb */}
      <mesh position={[0, -0.06, 0]}>
        <sphereGeometry args={[0.095, 8, 8]} />
        <meshStandardMaterial
          color="#fff1c4"
          emissive="#ffae42"
          emissiveIntensity={isLit ? 2.4 : 0.45}
        />
      </mesh>
    </group>
  );
}

/**
 * Dedicated Specialty Coffee Grinder (Máy xay cà phê với phễu đựng hạt)
 */
function CoffeeGrinder({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base body */}
      <mesh position={[0, 0.17, 0]} castShadow>
        <boxGeometry args={[0.34, 0.34, 0.38]} />
        <meshStandardMaterial color="#252c26" roughness={0.45} metalness={0.25} />
      </mesh>
      {/* Moss-green front collar plate */}
      <mesh position={[0, 0.2, 0.195]}>
        <boxGeometry args={[0.24, 0.16, 0.02]} />
        <meshStandardMaterial color="#3d5642" roughness={0.5} />
      </mesh>
      {/* Chrome grind chute & portafilter fork */}
      <mesh position={[0, 0.22, 0.23]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.055, 0.12, 8]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.08, 0.24]}>
        <boxGeometry args={[0.14, 0.02, 0.12]} />
        <meshStandardMaterial color="#a1a1aa" metalness={0.65} roughness={0.3} />
      </mesh>
      {/* Dosing cup sitting on fork */}
      <mesh position={[0, 0.12, 0.24]} castShadow>
        <cylinderGeometry args={[0.055, 0.045, 0.085, 8]} />
        <meshStandardMaterial color="#d6d3d1" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Hopper collar */}
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.085, 0.075, 0.07, 10]} />
        <meshStandardMaterial color="#1f2421" roughness={0.5} />
      </mesh>
      {/* Transparent Conical Bean Hopper */}
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.075, 0.32, 12]} />
        <meshPhysicalMaterial color="#eef5f0" transparent opacity={0.34} roughness={0.12} />
      </mesh>
      {/* Roasted coffee beans inside hopper */}
      <mesh position={[0, 0.51, 0]}>
        <cylinderGeometry args={[0.14, 0.068, 0.2, 10]} />
        <meshStandardMaterial color="#3c2313" roughness={0.9} flatShading />
      </mesh>
      {/* Hopper lid */}
      <mesh position={[0, 0.73, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.03, 12]} />
        <meshStandardMaterial color="#232824" roughness={0.5} />
      </mesh>

      {/* Knock box & brass tamper neatly beside grinder */}
      <group position={[-0.3, 0, 0.08]}>
        <mesh position={[0, 0.065, 0]} castShadow>
          <boxGeometry args={[0.2, 0.13, 0.24]} />
          <meshStandardMaterial color="#2c332d" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.18, 6]} />
          <meshStandardMaterial color="#a1a1aa" metalness={0.5} />
        </mesh>
        {/* Tamper */}
        <mesh position={[0, 0.03, 0.22]} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 0.025, 10]} />
          <meshStandardMaterial color="#d4d4d8" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.075, 0.22]} castShadow>
          <cylinderGeometry args={[0.022, 0.032, 0.08, 8]} />
          <meshStandardMaterial color="#6e472c" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Commercial 2-Group Espresso Machine in Moss Green & Brushed Steel
 */
function EspressoMachine({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main back housing in deep moss green */}
      <mesh position={[0, 0.34, -0.08]} castShadow>
        <boxGeometry args={[1.18, 0.64, 0.44]} />
        <meshStandardMaterial color="#354a39" roughness={0.4} metalness={0.25} />
      </mesh>
      {/* Rear Customer-Facing Signature Brass Emblem Plate & Chrome Louvers (La Marzocco style!) */}
      <mesh position={[0, 0.44, -0.31]} castShadow>
        <boxGeometry args={[0.92, 0.14, 0.025]} />
        <meshStandardMaterial color="#c9a25e" metalness={0.62} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.44, -0.326]}>
        <boxGeometry args={[0.56, 0.055, 0.01]} />
        <meshStandardMaterial color="#243327" roughness={0.5} />
      </mesh>
      {[0.24, 0.16].map((vy) => (
        <mesh key={vy} position={[0, vy, -0.305]}>
          <boxGeometry args={[0.84, 0.028, 0.018]} />
          <meshStandardMaterial color="#cfd6d0" metalness={0.65} roughness={0.28} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, -0.305]}>
        <boxGeometry args={[1.16, 0.07, 0.02]} />
        <meshStandardMaterial color="#b89354" metalness={0.55} roughness={0.35} />
      </mesh>
      {/* Brushed steel upper hood */}
      <mesh position={[0, 0.56, 0.1]} castShadow>
        <boxGeometry args={[1.14, 0.2, 0.36]} />
        <meshStandardMaterial color="#d4d8d4" metalness={0.6} roughness={0.28} />
      </mesh>
      {/* Side panels trim */}
      {[-0.59, 0.59].map((sx) => (
        <mesh key={sx} position={[sx, 0.34, 0.04]} castShadow>
          <boxGeometry args={[0.04, 0.64, 0.64]} />
          <meshStandardMaterial color="#2b3d2f" roughness={0.45} />
        </mesh>
      ))}
      {/* Chrome drip tray */}
      <mesh position={[0, 0.05, 0.16]} receiveShadow>
        <boxGeometry args={[1.12, 0.1, 0.34]} />
        <meshStandardMaterial color="#bfc5c0" metalness={0.65} roughness={0.3} />
      </mesh>

      {/* Two Group Heads + Portafilters + Espresso Cups */}
      {[-0.28, 0.26].map((gx, i) => (
        <group key={gx} position={[gx, 0, 0.18]}>
          {/* Group head */}
          <mesh position={[0, 0.43, 0]}>
            <cylinderGeometry args={[0.095, 0.085, 0.08, 10]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.75} roughness={0.2} />
          </mesh>
          {/* Portafilter basket */}
          <mesh position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.075, 0.06, 0.07, 10]} />
            <meshStandardMaterial color="#a1a1aa" metalness={0.75} roughness={0.25} />
          </mesh>
          {/* Portafilter walnut handle */}
          <mesh position={[0, 0.36, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.026, 0.22, 8]} />
            <meshStandardMaterial color="#5e3a22" roughness={0.7} />
          </mesh>
          {/* Ceramic cup under group head */}
          <mesh position={[0, 0.15, 0.02]} castShadow>
            <cylinderGeometry args={[0.068, 0.052, 0.11, 8]} />
            <meshStandardMaterial color={i === 0 ? '#f6f0e4' : '#658068'} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Steam Wand + Milk Frothing Pitcher on right side */}
      <mesh position={[0.48, 0.34, 0.2]} rotation={[0.25, 0, -0.25]}>
        <cylinderGeometry args={[0.012, 0.012, 0.26, 6]} />
        <meshStandardMaterial color="#e4e4e7" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.52, 0.18, 0.24]} castShadow>
        <cylinderGeometry args={[0.065, 0.078, 0.16, 8]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.7} roughness={0.25} />
      </mesh>

      {/* Pressure gauge & warm indicator LEDs */}
      <mesh position={[-0.46, 0.56, 0.29]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.048, 0.048, 0.02, 10]} />
        <meshStandardMaterial color="#fefce8" roughness={0.3} />
      </mesh>
      <mesh position={[-0.36, 0.56, 0.29]}>
        <sphereGeometry args={[0.022, 6, 6]} />
        <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={1.8} />
      </mesh>
      <mesh position={[-0.29, 0.56, 0.29]}>
        <sphereGeometry args={[0.022, 6, 6]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.5} />
      </mesh>

      {/* Top Cup Warmer Rail + Stacked Ceramic Mugs */}
      <mesh position={[0, 0.72, -0.06]}>
        <boxGeometry args={[1.08, 0.025, 0.36]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.7} roughness={0.25} />
      </mesh>
      {[-0.36, -0.14, 0.08, 0.3].map((cx, idx) => (
        <mesh key={cx} position={[cx, 0.74, -0.08]} castShadow>
          <cylinderGeometry args={[0.068, 0.058, 0.12, 8]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#f4efe6' : '#4a634e'}
            roughness={0.45}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Artisanal Pour-Over V60 Station (Phễu pour-over, bình server thủy tinh, cân & ấm cổ ngỗng)
 */
function PourOverStation({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const steamRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!steamRef.current) return;
    const t = state.clock.elapsedTime * 1.5;
    steamRef.current.position.y = 0.52 + (t % 1) * 0.24;
    steamRef.current.scale.setScalar(0.75 + Math.sin((t % 1) * Math.PI) * 0.45);
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Warm walnut pour-over wooden tray mat */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[1.22, 0.03, 0.66]} />
        <meshStandardMaterial color="#684730" roughness={0.78} />
      </mesh>

      {/* 1. Digital Coffee Scale + Glass Server + Ceramic V60 Pour-Over Dripper */}
      <group position={[-0.24, 0.03, 0.02]}>
        {/* Matte black digital scale */}
        <mesh position={[0, 0.022, 0]} castShadow>
          <boxGeometry args={[0.28, 0.044, 0.3]} />
          <meshStandardMaterial color="#1f2321" roughness={0.45} />
        </mesh>
        {/* Tiny LED weight readout glow */}
        <mesh position={[0, 0.046, 0.11]}>
          <boxGeometry args={[0.1, 0.005, 0.03]} />
          <meshStandardMaterial color="#bbf7d0" emissive="#4ade80" emissiveIntensity={1.4} />
        </mesh>

        {/* Glass Range Server Carafe */}
        <mesh position={[0, 0.15, -0.02]} castShadow>
          <cylinderGeometry args={[0.078, 0.11, 0.2, 12]} />
          <meshPhysicalMaterial color="#f5faf7" transparent opacity={0.34} roughness={0.08} />
        </mesh>
        {/* Brewed amber specialty coffee inside glass server */}
        <mesh position={[0, 0.105, -0.02]}>
          <cylinderGeometry args={[0.088, 0.102, 0.1, 12]} />
          <meshStandardMaterial color="#592811" roughness={0.25} />
        </mesh>
        {/* Server handle */}
        <mesh position={[0.115, 0.15, -0.02]} rotation={[0, 0, -0.15]}>
          <torusGeometry args={[0.055, 0.012, 6, 10, Math.PI * 1.15]} />
          <meshStandardMaterial color="#27272a" roughness={0.5} />
        </mesh>

        {/* Ceramic V60 Fluted Pour-Over Dripper (Phễu Pour-Over!) */}
        {/* Dripper base collar ring */}
        <mesh position={[0, 0.255, -0.02]}>
          <cylinderGeometry args={[0.1, 0.1, 0.022, 12]} />
          <meshStandardMaterial color="#f3ede2" roughness={0.35} />
        </mesh>
        {/* Inverted V60 Cone (wide rim at top, narrow bottom!) */}
        <mesh position={[0, 0.345, -0.02]} castShadow>
          <cylinderGeometry args={[0.145, 0.035, 0.17, 12]} />
          <meshStandardMaterial color="#f5efe4" roughness={0.32} flatShading />
        </mesh>
        {/* White paper filter rim peeking out */}
        <mesh position={[0, 0.435, -0.02]}>
          <cylinderGeometry args={[0.152, 0.138, 0.032, 12, 1, true]} />
          <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
        {/* Fresh bloomed coffee grounds bed inside funnel */}
        <mesh position={[0, 0.405, -0.02]}>
          <cylinderGeometry args={[0.112, 0.112, 0.015, 10]} />
          <meshStandardMaterial color="#4a2713" roughness={0.95} />
        </mesh>
        {/* Rising hot pour-over aroma steam */}
        <group ref={steamRef} position={[0, 0.52, -0.02]}>
          <mesh>
            <dodecahedronGeometry args={[0.04, 0]} />
            <meshBasicMaterial color="#fffaf0" transparent opacity={0.48} />
          </mesh>
        </group>
      </group>

      {/* 2. Iconic Matte-Black Gooseneck Pour-Over Kettle (Ấm cổ ngỗng) */}
      <group position={[0.26, 0.03, 0.04]} rotation={[0, -0.45, 0]}>
        {/* Kettle base heater pad */}
        <mesh position={[0, 0.015, 0]}>
          <cylinderGeometry args={[0.13, 0.14, 0.03, 12]} />
          <meshStandardMaterial color="#181b19" roughness={0.5} />
        </mesh>
        {/* Matte black kettle body */}
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.125, 0.22, 12]} />
          <meshStandardMaterial color="#232825" roughness={0.38} metalness={0.35} />
        </mesh>
        {/* Lid + Walnut knob */}
        <mesh position={[0, 0.255, 0]}>
          <cylinderGeometry args={[0.092, 0.095, 0.02, 12]} />
          <meshStandardMaterial color="#2b312d" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.285, 0]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color="#7c5234" roughness={0.65} />
        </mesh>
        {/* Curved Gooseneck Spout (Vòi cổ ngỗng đặc trưng!) */}
        <mesh position={[-0.14, 0.13, 0]} rotation={[0, 0, 0.72]} castShadow>
          <cylinderGeometry args={[0.012, 0.02, 0.18, 8]} />
          <meshStandardMaterial color="#232825" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[-0.21, 0.23, 0]} rotation={[0, 0, 0.22]} castShadow>
          <cylinderGeometry args={[0.01, 0.012, 0.13, 8]} />
          <meshStandardMaterial color="#232825" metalness={0.4} roughness={0.35} />
        </mesh>
        {/* Kettle handle */}
        <mesh position={[0.135, 0.15, 0]}>
          <torusGeometry args={[0.07, 0.015, 6, 10, Math.PI * 1.15]} />
          <meshStandardMaterial color="#232825" roughness={0.5} />
        </mesh>
      </group>

      {/* 3. Second Moss-Green Ceramic Dripper + Filter Paper Holder at back */}
      <group position={[0.05, 0.03, -0.22]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.03, 0.11, 10]} />
          <meshStandardMaterial color="#46634b" roughness={0.4} flatShading />
        </mesh>
        {/* V-shaped filter paper rack */}
        <mesh position={[0.38, 0.08, 0]} rotation={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.18, 0.16, 0.06]} />
          <meshStandardMaterial color="#f5efe4" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

export function CafeArchitecture({
  weather,
  musicPlaying,
  onFloorClick,
  onCounterClick,
  onJukeboxClick,
}: CafeArchitectureProps) {
  const vinylRef = useRef<THREE.Mesh>(null);
  const isWarmLit = weather !== 'sunny';

  useFrame((_, rawDelta) => {
    if (vinylRef.current && musicPlaying) {
      vinylRef.current.rotation.y += Math.min(rawDelta, 0.05) * 1.9;
    }
  });

  // String lights across outdoor patio
  const stringBulbs = Array.from({ length: 11 }, (_, idx) => {
    const t = idx / 10;
    const x = -8.2 + t * 16.4;
    const sag = Math.sin(t * Math.PI) * 0.65;
    return [x, 3.65 - sag, 7.6] as [number, number, number];
  });

  const bookColors = [
    '#435c47',
    '#d9c7a7',
    '#667d62',
    '#8c5e3c',
    '#344738',
    '#c9a25e',
    '#e8e2d5',
  ];

  return (
    <group>
      {/* Exterior Meadow Ground spanning seamlessly under surrounding town & distant mountain range */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 1]} receiveShadow>
        <planeGeometry args={[380, 380]} />
        <meshStandardMaterial
          color={weather === 'rain' ? '#26362c' : weather === 'sunset' ? '#3f4f3b' : '#5e8258'}
          roughness={0.95}
        />
      </mesh>

      {/* Stepping stones outside the patio */}
      {[10.4, 11.7, 13.0].map((z, i) => (
        <mesh key={z} position={[i % 2 === 0 ? -0.3 : 0.35, -0.02, z]} receiveShadow>
          <cylinderGeometry args={[0.55, 0.6, 0.05, 7]} />
          <meshStandardMaterial color="#9fa398" roughness={0.9} flatShading />
        </mesh>
      ))}

      {/* Indoor Warm Oak Floor (clickable for Click/Tap-to-Move, ignores drags!) */}
      <mesh
        position={[0, 0, -1.5]}
        receiveShadow
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onFloorClick(e.point);
        }}
      >
        <boxGeometry args={[18, 0.08, 11]} />
        <meshStandardMaterial color="#a6815c" roughness={0.78} />
      </mesh>

      {/* Floor plank accent strips */}
      {[-5.5, -3.5, -1.5, 0.5, 2.5].map((z) => (
        <mesh key={z} position={[0, 0.042, z]} receiveShadow>
          <boxGeometry args={[17.9, 0.004, 0.04]} />
          <meshStandardMaterial color="#826344" roughness={0.9} />
        </mesh>
      ))}

      {/* Woven Rugs: Round Rug for Front-Left 2-Seat Table + Rectangular Rug for Left-Wing Communal Oak Table + Lounge Rug */}
      {/* 1. Thảm tròn cho bàn 2 ghế bên trái từ cửa vào */}
      <mesh position={[-6.35, 0.045, 1.85]} receiveShadow>
        <cylinderGeometry args={[1.56, 1.56, 0.015, 22]} />
        <meshStandardMaterial color="#455c48" roughness={0.95} />
      </mesh>
      <mesh position={[-6.35, 0.054, 1.85]} receiveShadow>
        <cylinderGeometry args={[1.32, 1.32, 0.008, 22]} />
        <meshStandardMaterial color="#dad4c5" roughness={0.95} />
      </mesh>

      {/* 2. Thảm chữ nhật cho bàn gỗ sồi dài ở cánh trái */}
      <mesh position={[-3.2, 0.045, -0.55]} receiveShadow>
        <boxGeometry args={[3.5, 0.015, 2.5]} />
        <meshStandardMaterial color="#455c48" roughness={0.95} />
      </mesh>
      <mesh position={[-3.2, 0.054, -0.55]} receiveShadow>
        <boxGeometry args={[3.16, 0.008, 2.16]} />
        <meshStandardMaterial color="#dad4c5" roughness={0.95} />
      </mesh>

      {/* 3. Thảm khu bàn sách góc phải */}
      <mesh position={[4.8, 0.046, -3.5]} receiveShadow>
        <boxGeometry args={[4.4, 0.015, 4.2]} />
        <meshStandardMaterial color="#3c5240" roughness={0.95} />
      </mesh>

      {/* Outdoor Wooden Patio Deck */}
      <mesh
        position={[0, -0.01, 6.75]}
        receiveShadow
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onFloorClick(e.point);
        }}
      >
        <boxGeometry args={[18, 0.08, 5.5]} />
        <meshStandardMaterial
          color={weather === 'rain' ? '#5e4b3c' : '#85674c'}
          roughness={weather === 'rain' ? 0.35 : 0.85}
        />
      </mesh>

      {/* Patio railings & corner lamp posts in deep moss-charcoal wood */}
      {[-8.8, 8.8].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.45, 6.75]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.9, 5.5]} />
            <meshStandardMaterial color="#3b4d3e" roughness={0.85} />
          </mesh>
          <mesh position={[x, 2.0, 9.25]} castShadow>
            <boxGeometry args={[0.2, 4.0, 0.2]} />
            <meshStandardMaterial color="#324235" roughness={0.85} />
          </mesh>
        </group>
      ))}
      <mesh position={[-5.6, 0.42, 9.42]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.84, 0.16]} />
        <meshStandardMaterial color="#3b4d3e" roughness={0.85} />
      </mesh>
      <mesh position={[5.6, 0.42, 9.42]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.84, 0.16]} />
        <meshStandardMaterial color="#3b4d3e" roughness={0.85} />
      </mesh>

      {/* String lights across patio */}
      {stringBulbs.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.085, 7, 7]} />
          <meshStandardMaterial
            color="#fff2c2"
            emissive="#ffae38"
            emissiveIntensity={isWarmLit ? 2.8 : 0.3}
          />
        </mesh>
      ))}

      {/* ================= MOSS GREEN & CREAM WALLS ================= */}
      {/* Back Wall (Z = -7) */}
      <group position={[0, 0, -7]}>
        {/* Soft sage-cream upper plaster */}
        <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[18.4, 4.6, 0.32]} />
          <meshStandardMaterial color="#e4e6dc" roughness={0.9} />
        </mesh>
        {/* Deep Moss-Green Accent Panel behind Bar & lower wainscoting */}
        <mesh position={[0, 0.72, 0.17]} receiveShadow>
          <boxGeometry args={[18, 1.44, 0.06]} />
          <meshStandardMaterial color="#3b503f" roughness={0.82} />
        </mesh>
        {/* Full moss-green accent feature wall behind the specialty bar */}
        <mesh position={[-4.7, 2.4, 0.17]} receiveShadow>
          <boxGeometry args={[7.8, 4.4, 0.06]} />
          <meshStandardMaterial color="#374c3b" roughness={0.85} />
        </mesh>

        {/* Specialty Coffee Menu Board + Floating Bean Shelves behind Bar */}
        <group position={[-4.7, 2.85, 0.24]}>
          {/* Minimalist Wooden Menu Board */}
          <mesh position={[-1.4, 0.1, 0]} castShadow>
            <boxGeometry args={[2.3, 1.35, 0.08]} />
            <meshStandardMaterial color="#593f2b" roughness={0.8} />
          </mesh>
          <mesh position={[-1.4, 0.1, 0.045]}>
            <boxGeometry args={[2.1, 1.16, 0.02]} />
            <meshStandardMaterial color="#263329" roughness={0.92} />
          </mesh>
          {[-0.25, 0.05, 0.35].map((y, idx) => (
            <mesh key={idx} position={[-1.65, y, 0.06]}>
              <boxGeometry args={[1.3 - idx * 0.15, 0.055, 0.01]} />
              <meshStandardMaterial color="#f2ead9" />
            </mesh>
          ))}

          {/* Floating Walnut Coffee Bean & Ceramic Shelves on right side of back-bar */}
          {[0.38, -0.32].map((sy, rIdx) => (
            <group key={sy} position={[1.45, sy, 0.12]}>
              <mesh castShadow>
                <boxGeometry args={[2.6, 0.08, 0.36]} />
                <meshStandardMaterial color="#6e4b30" roughness={0.75} />
              </mesh>
              {/* Specialty coffee bags & glass canisters */}
              {[-0.95, -0.45, 0.05, 0.55, 1.0].map((bx, i) =>
                (rIdx + i) % 2 === 0 ? (
                  <mesh key={bx} position={[bx, 0.18, 0]} castShadow>
                    <boxGeometry args={[0.24, 0.28, 0.16]} />
                    <meshStandardMaterial
                      color={['#d9ccb4', '#557058', '#c9a25e', '#e8e2d5', '#445c48'][i]}
                      roughness={0.85}
                    />
                  </mesh>
                ) : (
                  <mesh key={bx} position={[bx, 0.16, 0]} castShadow>
                    <cylinderGeometry args={[0.095, 0.095, 0.24, 10]} />
                    <meshStandardMaterial
                      color={i === 1 ? '#4a2f1d' : '#f2ede2'}
                      roughness={0.4}
                    />
                  </mesh>
                )
              )}
            </group>
          ))}
        </group>
      </group>

      {/* Left Wall (X = -9) */}
      <group position={[-9, 0, -1.5]}>
        <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 4.6, 11.3]} />
          <meshStandardMaterial color="#e4e6dc" roughness={0.9} />
        </mesh>
        {/* Moss-green lower wainscoting */}
        <mesh position={[0.17, 0.72, 0]} receiveShadow>
          <boxGeometry args={[0.06, 1.44, 11]} />
          <meshStandardMaterial color="#3b503f" roughness={0.82} />
        </mesh>
        {/* Brass trim chair-rail */}
        <mesh position={[0.19, 1.45, 0]}>
          <boxGeometry args={[0.05, 0.06, 11]} />
          <meshStandardMaterial color="#68472e" roughness={0.7} />
        </mesh>
        {/* Framed Botanical & Specialty Coffee Prints */}
        {[-2.4, 0.3, 3.0].map((z, i) => (
          <group key={z} position={[0.2, 2.5, z]}>
            <mesh castShadow>
              <boxGeometry args={[0.08, 1.25, 0.95]} />
              <meshStandardMaterial color="#4f3726" />
            </mesh>
            <mesh position={[0.045, 0, 0]}>
              <boxGeometry args={[0.02, 1.05, 0.76]} />
              <meshStandardMaterial color={['#dce3d5', '#ebe4d5', '#cfd9cb'][i]} />
            </mesh>
            <mesh position={[0.06, 0.05, 0]}>
              <sphereGeometry args={[0.22, 8, 8]} />
              <meshStandardMaterial color={['#3f5c43', '#7a5436', '#567558'][i]} flatShading />
            </mesh>
          </group>
        ))}
      </group>

      {/* Right Wall (X = 9) — Panoramic Glass Window */}
      <group position={[9, 0, -1.5]}>
        <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 1.16, 11.3]} />
          <meshStandardMaterial color="#3b503f" roughness={0.82} />
        </mesh>
        <mesh position={[0, 4.3, 0]} castShadow>
          <boxGeometry args={[0.34, 0.6, 11.3]} />
          <meshStandardMaterial color="#2f4033" roughness={0.8} />
        </mesh>
        {[-5.4, -1.8, 1.8, 5.4].map((z) => (
          <mesh key={z} position={[0, 2.55, z]} castShadow>
            <boxGeometry args={[0.26, 3.1, 0.24]} />
            <meshStandardMaterial color="#2f4033" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 2.55, 0]}>
          <boxGeometry args={[0.06, 3.0, 10.6]} />
          <meshPhysicalMaterial
            color={weather === 'rain' ? '#86accf' : '#dff1ff'}
            transparent
            opacity={weather === 'rain' ? 0.26 : 0.14}
            roughness={weather === 'rain' ? 0.18 : 0.08}
          />
        </mesh>
      </group>

      {/* Front Wall (Z = 4) — Moss-Green Panoramic Glass Storefront */}
      <group position={[0, 0, 4]}>
        <mesh position={[-5.6, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.8, 1.04, 0.22]} />
          <meshStandardMaterial color="#3b503f" roughness={0.8} />
        </mesh>
        <mesh position={[-5.6, 1.06, 0]} castShadow>
          <boxGeometry args={[6.9, 0.07, 0.28]} />
          <meshStandardMaterial color="#7d583a" roughness={0.7} />
        </mesh>
        <mesh position={[-5.6, 2.75, 0]}>
          <boxGeometry args={[6.5, 3.35, 0.05]} />
          <meshPhysicalMaterial color="#dff1ff" transparent opacity={0.12} roughness={0.08} />
        </mesh>
        <mesh position={[-2.3, 2.3, 0]} castShadow>
          <boxGeometry args={[0.2, 4.6, 0.24]} />
          <meshStandardMaterial color="#2f4033" />
        </mesh>
        <mesh position={[-2.3, 3.1, 0.22]}>
          <sphereGeometry args={[0.13, 8, 8]} />
          <meshStandardMaterial
            color="#fff2c2"
            emissive="#ffae38"
            emissiveIntensity={isWarmLit ? 2.4 : 0.4}
          />
        </mesh>

        <mesh position={[5.6, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.8, 1.04, 0.22]} />
          <meshStandardMaterial color="#3b503f" roughness={0.8} />
        </mesh>
        <mesh position={[5.6, 1.06, 0]} castShadow>
          <boxGeometry args={[6.9, 0.07, 0.28]} />
          <meshStandardMaterial color="#7d583a" roughness={0.7} />
        </mesh>
        <mesh position={[5.6, 2.75, 0]}>
          <boxGeometry args={[6.5, 3.35, 0.05]} />
          <meshPhysicalMaterial color="#dff1ff" transparent opacity={0.12} roughness={0.08} />
        </mesh>
        <mesh position={[2.3, 2.3, 0]} castShadow>
          <boxGeometry args={[0.2, 4.6, 0.24]} />
          <meshStandardMaterial color="#2f4033" />
        </mesh>
        <mesh position={[2.3, 3.1, 0.22]}>
          <sphereGeometry args={[0.13, 8, 8]} />
          <meshStandardMaterial
            color="#fff2c2"
            emissive="#ffae38"
            emissiveIntensity={isWarmLit ? 2.4 : 0.4}
          />
        </mesh>

        <mesh position={[0, 4.5, 0]}>
          <boxGeometry args={[18.2, 0.22, 0.26]} />
          <meshStandardMaterial color="#2f4033" roughness={0.8} />
        </mesh>
      </group>

      {/* One-way warm timber & moss ceiling (visible from eye-level 360° inside, clear from above) */}
      <mesh position={[0, 4.62, -1.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18.2, 11.2]} />
        <meshStandardMaterial color="#364739" roughness={0.9} side={THREE.FrontSide} />
      </mesh>
      {[-5.5, -3.0, -0.5, 2.0].map((z) => (
        <mesh key={z} position={[0, 4.52, z]}>
          <boxGeometry args={[18.1, 0.16, 0.22]} />
          <meshStandardMaterial color="#4f3726" roughness={0.88} />
        </mesh>
      ))}

      {/* Hanging Moss-Green Pendant Lamps */}
      <PendantLamp position={[-6.0, 3.35, -4.2]} isLit={isWarmLit} />
      <PendantLamp position={[-3.4, 3.35, -4.2]} isLit={isWarmLit} />
      <PendantLamp position={[-3.2, 3.45, -0.55]} isLit={isWarmLit} />
      <PendantLamp position={[4.8, 3.45, -3.5]} isLit={isWarmLit} />
      <PendantLamp position={[-6.35, 3.45, 1.85]} isLit={isWarmLit} />

      {/* ================= REARRANGED SPECIALTY COFFEE BAR COUNTER ================= */}
      {/* Workflow left -> right: Coffee Grinder -> 2-Group Espresso Machine -> V60 Pour-Over Station -> Vinyl Lofi Player */}
      <group position={[-4.7, 0, -4.4]}>
        {/* Main Fluted Moss-Green Counter Body */}
        <mesh
          position={[0, 0.52, 0]}
          castShadow
          receiveShadow
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            onCounterClick();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'default';
          }}
        >
          <boxGeometry args={[6.4, 1.04, 1.38]} />
          <meshStandardMaterial color="#384d3c" roughness={0.78} />
        </mesh>

        {/* Vertical fluted wood/moss front slats + warm brass plinth */}
        {Array.from({ length: 19 }, (_, idx) => {
          const sx = -2.95 + idx * 0.328;
          return (
            <mesh key={idx} position={[sx, 0.52, 0.7]}>
              <boxGeometry args={[0.07, 0.92, 0.04]} />
              <meshStandardMaterial color="#2b3d2f" roughness={0.82} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.05, 0.71]}>
          <boxGeometry args={[6.42, 0.1, 0.04]} />
          <meshStandardMaterial color="#b89354" metalness={0.45} roughness={0.4} />
        </mesh>

        {/* Matte Cream Terrazzo Stone Countertop */}
        <mesh
          position={[0, 1.08, 0.04]}
          castShadow
          receiveShadow
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            onCounterClick();
          }}
        >
          <boxGeometry args={[6.6, 0.1, 1.54]} />
          <meshStandardMaterial color="#f2ede3" roughness={0.42} />
        </mesh>

        {/* 1. Left: Coffee Grinder + Tamper/Knockbox (facing inward toward Barista!) */}
        <CoffeeGrinder position={[-2.38, 1.13, 0.04]} rotationY={Math.PI} />

        {/* 2. Center-Left: 2-Group Specialty Espresso Machine (facing inward toward Barista, brass back emblem toward guests!) */}
        <EspressoMachine position={[-1.02, 1.13, 0.06]} rotationY={Math.PI} />

        {/* 3. Center-Right: Artisanal V60 Pour-Over Bar + Scale + Gooseneck Kettle (facing inward toward Barista!) */}
        <PourOverStation position={[0.7, 1.13, 0.02]} rotationY={Math.PI} />

        {/* 4. Right Edge: Compact Pastry Cloche + Retro Moss-Walnut Vinyl Lofi Player */}
        <group position={[1.82, 1.13, -0.25]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.26, 0.28, 0.06, 12]} />
            <meshStandardMaterial color="#6e4b30" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.11, 0]} castShadow>
            <dodecahedronGeometry args={[0.13, 0]} />
            <meshStandardMaterial color="#d8974e" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <sphereGeometry args={[0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshPhysicalMaterial color="#ffffff" transparent opacity={0.22} roughness={0.08} />
          </mesh>
        </group>

        {/* Interactive Lofi Vinyl Turntable */}
        <group
          position={[2.55, 1.13, 0.08]}
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            onJukeboxClick();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'default';
          }}
        >
          <mesh position={[0, 0.09, 0]} castShadow>
            <boxGeometry args={[0.88, 0.18, 0.72]} />
            <meshStandardMaterial color="#344a38" roughness={0.55} />
          </mesh>
          <mesh ref={vinylRef} position={[-0.08, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.03, 16]} />
            <meshStandardMaterial color="#18181b" roughness={0.3} />
            <mesh position={[0, 0.018, 0]}>
              <cylinderGeometry args={[0.095, 0.095, 0.01, 12]} />
              <meshStandardMaterial
                color="#d9a44e"
                emissive="#f59e0b"
                emissiveIntensity={musicPlaying ? 0.95 : 0.15}
              />
            </mesh>
            <mesh position={[0.16, 0.018, 0]}>
              <boxGeometry args={[0.07, 0.01, 0.025]} />
              <meshStandardMaterial color="#fef3c7" />
            </mesh>
          </mesh>
          <mesh position={[0.26, 0.23, -0.1]} rotation={[0, 0.35, 0]}>
            <boxGeometry args={[0.03, 0.03, 0.4]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* ================= INTERACTIVE BARISTA NPC BEHIND BAR ================= */}
      {/* Low wooden barista deck mat behind counter so apron, pitcher & wave show clearly above counter */}
      <mesh position={[-4.55, 0.12, -5.58]} receiveShadow>
        <boxGeometry args={[4.4, 0.24, 1.05]} />
        <meshStandardMaterial color="#4a3423" roughness={0.85} />
      </mesh>
      <BaristaNpc position={[-4.55, 0.24, -5.55]} onInteract={onCounterClick} />

      {/* ================= COZY BOOKSHELF CORNER (BACK RIGHT) ================= */}
      <group position={[5.6, 0, -6.45]}>
        <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 3.0, 0.56]} />
          <meshStandardMaterial color="#593f2b" roughness={0.82} />
        </mesh>
        {[0.55, 1.25, 1.95, 2.65].map((y, row) => (
          <group key={y} position={[0, y, 0.08]}>
            <mesh>
              <boxGeometry args={[4.4, 0.08, 0.48]} />
              <meshStandardMaterial color="#4a3322" />
            </mesh>
            {Array.from({ length: 11 }, (_, idx) => {
              const bx = -1.9 + idx * 0.36;
              const h = 0.36 + ((row * 3 + idx) % 3) * 0.08;
              return (
                <mesh key={idx} position={[bx, h / 2 + 0.04, 0.06]} castShadow>
                  <boxGeometry args={[0.24, h, 0.3]} />
                  <meshStandardMaterial
                    color={bookColors[(row * 5 + idx) % bookColors.length]}
                    roughness={0.85}
                  />
                </mesh>
              );
            })}
          </group>
        ))}
        {/* Cute sleeping orange café cat */}
        <group position={[1.4, 3.16, 0.05]}>
          <mesh castShadow>
            <dodecahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#e89448" roughness={0.85} flatShading />
          </mesh>
          <mesh position={[0.22, 0.05, 0.06]} castShadow>
            <dodecahedronGeometry args={[0.16, 0]} />
            <meshStandardMaterial color="#e89448" roughness={0.85} flatShading />
          </mesh>
        </group>
      </group>

      {/* ================= RIGHT WINDOW BAR COUNTER ================= */}
      <group position={[8.25, 0, 1.25]}>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.85, 0.1, 4.2]} />
          <meshStandardMaterial color="#7d583a" roughness={0.7} />
        </mesh>
        {[-1.8, 0, 1.8].map((z) => (
          <mesh key={z} position={[0, 0.48, z]} castShadow>
            <boxGeometry args={[0.12, 0.96, 0.12]} />
            <meshStandardMaterial color="#2f4033" />
          </mesh>
        ))}
        {[-1.2, 0.6, 1.6].map((z) => (
          <group key={z} position={[0.2, 1.08, z]}>
            <mesh>
              <cylinderGeometry args={[0.1, 0.08, 0.16, 6]} />
              <meshStandardMaterial color="#465e49" flatShading />
            </mesh>
            <mesh position={[0, 0.13, 0]}>
              <dodecahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial color="#6fa370" flatShading />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= PLANTS & OUTDOOR TREES ================= */}
      <PottedPlant position={[-8.1, 0, 3.1]} scale={1.15} />
      <PottedPlant position={[-8.1, 0, 8.5]} scale={1.1} />
      <PottedPlant position={[8.1, 0, 8.5]} scale={1.1} />
      <PottedPlant position={[2.2, 0, -6.2]} scale={1.0} />

      <LowPolyTree position={[12.5, 0, -3.5]} scale={1.35} tint="#3e6644" />
      <LowPolyTree position={[13.8, 0, 1.2]} scale={1.15} tint="#4d7850" />
      <LowPolyTree position={[11.8, 0, 6.2]} scale={1.25} tint="#385e3e" />
      <LowPolyTree position={[-12.2, 0, 7.0]} scale={1.3} tint="#446e48" />
      <LowPolyTree position={[-11.8, 0, -4.0]} scale={1.2} tint="#4d7850" />
      <LowPolyTree position={[2.5, 0, -11.5]} scale={1.4} tint="#3c6341" />
      <LowPolyTree position={[-5.5, 0, -12.0]} scale={1.25} tint="#48734c" />
    </group>
  );
}
