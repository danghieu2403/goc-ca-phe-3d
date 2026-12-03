import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeatherMode } from '@cafe3d/shared';
import { BaristaNpc } from './BaristaNpc';
import { BowLogoFlag } from './BowLogoFlag';

interface CafeArchitectureProps {
  weather: WeatherMode;
  musicPlaying: boolean;
  onFloorClick: (point: THREE.Vector3) => void;
  onCounterClick: () => void;
  onJukeboxClick: () => void;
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
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.25, 0.6, 8]} />
        <meshStandardMaterial color="#465c49" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.06, 8]} />
        <meshStandardMaterial color="#3b281c" roughness={1} />
      </mesh>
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
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.3, 5]} />
        <meshStandardMaterial color="#252924" />
      </mesh>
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
      <mesh position={[0, -0.06, 0]}>
        <sphereGeometry args={[0.095, 8, 8]} />
        <meshStandardMaterial
          color={isLit ? '#fff1c4' : '#cbd4d6'}
          emissive={isLit ? '#ffae42' : '#000000'}
          emissiveIntensity={isLit ? 2.4 : 0}
          roughness={isLit ? 0.45 : 0.25}
        />
      </mesh>
    </group>
  );
}

/**
 * Red & White Classic Sailor Life Buoy hung on Ship Railings
 */
function LifeBuoy({
  position,
  rotation = [0, Math.PI / 2, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <torusGeometry args={[0.34, 0.095, 8, 16]} />
        <meshStandardMaterial color="#f5f0e6" roughness={0.6} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
        <mesh key={i} rotation={[0, 0, ang]}>
          <torusGeometry args={[0.34, 0.1, 8, 6, Math.PI * 0.24]} />
          <meshStandardMaterial color="#c94638" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Wooden Oak Ship Barrel (Thùng gỗ hải lý trên boong tàu)
 */
function OakBarrel({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.3, 0.84, 10]} />
        <meshStandardMaterial color="#6e482c" roughness={0.85} flatShading />
      </mesh>
      {[0.2, 0.64].map((ry) => (
        <mesh key={ry} position={[0, ry, 0]}>
          <cylinderGeometry args={[0.335, 0.335, 0.06, 10]} />
          <meshStandardMaterial color="#2f3330" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Captain's Wooden Ship Wheel (Bánh Lái Tàu Gỗ) + Brass Compass Binnacle at Foredeck Overlook
 */
function ShipHelmWheel({
  position,
  isWarmLit,
}: {
  position: [number, number, number];
  isWarmLit: boolean;
}) {
  const wheelRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (wheelRef.current) {
      // Gentle slow autonomous nautical trim oscillation
      wheelRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.45) * 0.22;
    }
  });

  return (
    <group position={position}>
      {/* Teak Helm Pedestal */}
      <mesh position={[0, 0.56, 0]} castShadow>
        <boxGeometry args={[0.42, 1.12, 0.32]} />
        <meshStandardMaterial color="#593a24" roughness={0.8} />
      </mesh>
      {/* Brass Compass Binnacle on front side of pedestal */}
      <mesh position={[0, 1.18, 0.02]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.14, 10]} />
        <meshStandardMaterial color="#c9a25e" metalness={0.6} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.26, 0.02]}>
        <cylinderGeometry args={[0.13, 0.13, 0.02, 10]} />
        <meshStandardMaterial
          color="#f2efe6"
          emissive={isWarmLit ? '#ffe599' : '#000000'}
          emissiveIntensity={isWarmLit ? 0.5 : 0}
        />
      </mesh>

      {/* Rotating Wooden 8-Spoke Ship Wheel facing the Captain (-Z) */}
      <group ref={wheelRef} position={[0, 1.02, -0.24]}>
        {/* Outer wooden rim */}
        <mesh castShadow>
          <torusGeometry args={[0.46, 0.042, 8, 18]} />
          <meshStandardMaterial color="#7c5030" roughness={0.65} />
        </mesh>
        {/* Brass center hub */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.14, 10]} />
          <meshStandardMaterial color="#d4af64" metalness={0.65} roughness={0.3} />
        </mesh>
        {/* 8 turned wooden spokes & outer grip handles */}
        {Array.from({ length: 8 }, (_, idx) => {
          const angle = (idx / 8) * Math.PI * 2;
          return (
            <group key={idx} rotation={[0, 0, angle]}>
              <mesh position={[0, 0.31, 0]} castShadow>
                <cylinderGeometry args={[0.022, 0.028, 0.62, 6]} />
                <meshStandardMaterial color="#6e4427" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.62, 0]}>
                <sphereGeometry args={[0.036, 6, 6]} />
                <meshStandardMaterial color="#c9a25e" metalness={0.5} roughness={0.35} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/**
 * Grand Wooden Ship Hull, Tapered Pointed Bow, Bowsprit, Anchor, Stern & Tall Mast with Sail!
 * Wraps seamlessly around the café cabin & foredeck without touching any walkable interior tile.
 */
function WoodenShipStructure({ isWarmLit }: { isWarmLit: boolean }) {
  const flagRef = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);

  // Sculpted ship planform shape (shapeX = worldX, shapeY = -worldZ)
  const hullGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    // Start stern-left (worldX = -9.45, worldZ = -7.6 -> shapeY = +7.6)
    shape.moveTo(-9.45, 7.6);
    // Curved rounded stern (worldZ = -11.4 -> shapeY = +11.4)
    shape.quadraticCurveTo(-9.1, 11.1, -6.2, 11.4);
    shape.lineTo(6.2, 11.4);
    shape.quadraticCurveTo(9.1, 11.1, 9.45, 7.6);
    // Straight midship starboard side down to foredeck end (worldZ = +9.6 -> shapeY = -9.6)
    shape.lineTo(9.45, -9.6);
    // Graceful pointed ship bow tapering out to prow at worldZ = +19.2 (shapeY = -19.2)
    shape.quadraticCurveTo(8.6, -15.2, 0, -19.2);
    shape.quadraticCurveTo(-8.6, -15.2, -9.45, -9.6);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 1.55,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.14,
      bevelSegments: 2,
    });
  }, []);

  const lowerHullGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-8.7, 7.2);
    shape.quadraticCurveTo(-8.3, 10.4, -5.6, 10.7);
    shape.lineTo(5.6, 10.7);
    shape.quadraticCurveTo(8.3, 10.4, 8.7, 7.2);
    shape.lineTo(8.7, -9.2);
    shape.quadraticCurveTo(7.7, -14.3, 0, -17.8);
    shape.quadraticCurveTo(-7.7, -14.3, -8.7, -9.2);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 1.4,
      bevelEnabled: false,
    });
  }, []);

  // Crisp sea-foam outline hugging the hull waterline
  const wakeGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-10.1, 7.8);
    shape.quadraticCurveTo(-9.7, 11.8, -6.6, 12.1);
    shape.lineTo(6.6, 12.1);
    shape.quadraticCurveTo(9.7, 11.8, 10.1, 7.8);
    shape.lineTo(10.1, -9.9);
    shape.quadraticCurveTo(9.1, -15.9, 0, -20.3);
    shape.quadraticCurveTo(-9.1, -15.9, -10.1, -9.9);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(t * 3.4) * 0.24;
    }
    if (foamRef.current) {
      const s = 1 + Math.sin(t * 1.8) * 0.015;
      foamRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group>
      {/* White Sea-Foam Waterline Wake around Ship Hull */}
      <mesh
        ref={foamRef}
        geometry={wakeGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.61, 0]}
      >
        <meshBasicMaterial color="#e6f7ff" transparent opacity={0.52} />
      </mesh>

      {/* Lower Submerged Dark Timber Hull */}
      <mesh
        geometry={lowerHullGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -2.35, 0]}
      >
        <meshStandardMaterial color="#3a2315" roughness={0.9} flatShading />
      </mesh>

      {/* Upper Main Teak Wooden Ship Hull & Foredeck Bow Platform (sits cleanly 3cm below cabin floor & rugs!) */}
      <mesh
        geometry={hullGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.72, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color="#5e3c24" roughness={0.82} flatShading />
      </mesh>

      {/* Warm Teak Fore-Bow Planking Surface (cleanly below cabin floor, cleanly visible on the pointed bow!) */}
      <mesh
        geometry={lowerHullGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.42, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#87613f" roughness={0.82} />
      </mesh>

      {/* Golden Brass Rubbing Strake Trim along Port & Starboard Sides */}
      {[-9.62, 9.62].map((sx) => (
        <mesh key={sx} position={[sx, -0.35, 1.0]}>
          <boxGeometry args={[0.12, 0.14, 17.2]} />
          <meshStandardMaterial color="#c9a25e" metalness={0.55} roughness={0.35} />
        </mesh>
      ))}

      {/* Bow Raised Gunwale Railings (Left & Right converging to Prow Tip!) */}
      <mesh position={[-4.7, 0.42, 14.3]} rotation={[0, 0.76, 0]} castShadow>
        <boxGeometry args={[0.26, 0.78, 12.6]} />
        <meshStandardMaterial color="#4e311d" roughness={0.82} />
      </mesh>
      <mesh position={[4.7, 0.42, 14.3]} rotation={[0, -0.76, 0]} castShadow>
        <boxGeometry args={[0.26, 0.78, 12.6]} />
        <meshStandardMaterial color="#4e311d" roughness={0.82} />
      </mesh>

      {/* Bowsprit Spar (Cần Mũi Tàu) jutting out over the blue ocean */}
      <mesh position={[0, 1.45, 20.6]} rotation={[1.32, 0, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.28, 8.6, 8]} />
        <meshStandardMaterial color="#6e472b" roughness={0.8} flatShading />
      </mesh>
      {/* Glowing Brass Bow Lantern hanging under bowsprit tip */}
      <group position={[0, 2.05, 24.3]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.5, 5]} />
          <meshStandardMaterial color="#2b2b2b" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.22, 8, 8]} />
          <meshStandardMaterial
            color={isWarmLit ? '#fff4cc' : '#cbd4d6'}
            emissive={isWarmLit ? '#ffae38' : '#000000'}
            emissiveIntensity={isWarmLit ? 2.6 : 0}
            roughness={isWarmLit ? 0.45 : 0.25}
          />
        </mesh>
      </group>

      {/* Heavy Iron Ship Anchor mounted at Starboard Bow */}
      <group position={[5.6, -0.25, 13.8]} rotation={[0, 0.65, 0.15]}>
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 1.35, 6]} />
          <meshStandardMaterial color="#2e3438" metalness={0.6} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.72, 6]} />
          <meshStandardMaterial color="#2e3438" metalness={0.6} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.45, 0]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.42, 0.075, 6, 10, Math.PI]} />
          <meshStandardMaterial color="#2e3438" metalness={0.6} roughness={0.45} />
        </mesh>
      </group>

      {/* UKVN Study Circle Bow Flag fluttering in the ocean breeze at the front prow! */}
      <BowLogoFlag position={[-0.42, -0.02, 17.3]} rotationY={-0.36} />

      {/* Captain's Ship Wheel (Bánh Lái Tàu) overlooking the Bow & Ocean */}
      <ShipHelmWheel position={[0, 0, 9.25]} isWarmLit={isWarmLit} />

      {/* Oak Barrels & Coiled Rope Props on the Fore-Bow Deck */}
      <OakBarrel position={[-5.2, 0.04, 11.4]} scale={1.0} />
      <OakBarrel position={[-4.35, 0.04, 11.8]} scale={0.86} />
      <OakBarrel position={[5.3, 0.04, 11.4]} scale={0.96} />
      {/* Coiled Hemp Rope on Deck */}
      <mesh position={[3.9, 0.08, 12.1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.09, 6, 12]} />
        <meshStandardMaterial color="#c9a875" roughness={0.92} />
      </mesh>

      {/* Life Buoys mounted neatly on Port & Starboard Foredeck Railings */}
      <LifeBuoy position={[-8.95, 0.65, 6.8]} rotation={[0, Math.PI / 2, 0]} />
      <LifeBuoy position={[8.95, 0.65, 6.8]} rotation={[0, Math.PI / 2, 0]} />

      {/* Stern Raised Wooden Taffrail & Dual Brass Stern Lanterns behind Cabin (Z = -10.6) */}
      <mesh position={[0, 0.65, -10.8]} castShadow>
        <boxGeometry args={[12.8, 0.9, 0.24]} />
        <meshStandardMaterial color="#4e311d" roughness={0.82} />
      </mesh>
      {[-5.4, 5.4].map((lx) => (
        <group key={lx} position={[lx, 1.55, -10.8]}>
          <mesh position={[0, -0.25, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 0.5, 6]} />
            <meshStandardMaterial color="#2b382d" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.2, 8, 8]} />
            <meshStandardMaterial
              color={isWarmLit ? '#fff4cc' : '#cbd4d6'}
              emissive={isWarmLit ? '#ffae38' : '#000000'}
              emissiveIntensity={isWarmLit ? 2.4 : 0}
              roughness={isWarmLit ? 0.45 : 0.25}
            />
          </mesh>
        </group>
      ))}

      {/* ================= TALL MAIN WOODEN MAST, CREAM SAIL & SAILOR FLAG ================= */}
      {/* Positioned cleanly behind the café back wall (Z = -8.6) so interior view is 100% unobstructed */}
      <group position={[0, 0, -8.6]}>
        {/* Main Tall Teak Mast */}
        <mesh position={[0, 9.2, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.38, 18.8, 10]} />
          <meshStandardMaterial color="#593a24" roughness={0.82} flatShading />
        </mesh>

        {/* Crow's Nest Lookout Platform */}
        <mesh position={[0, 12.6, 0]} castShadow>
          <cylinderGeometry args={[1.05, 0.78, 0.95, 10]} />
          <meshStandardMaterial color="#6e472b" roughness={0.82} flatShading />
        </mesh>
        <mesh position={[0, 13.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.02, 0.06, 6, 12]} />
          <meshStandardMaterial color="#c9a25e" metalness={0.5} roughness={0.38} />
        </mesh>

        {/* Upper & Lower Wooden Yardarms */}
        <mesh position={[0, 11.5, 0.2]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.1, 0.14, 13.5, 8]} />
          <meshStandardMaterial color="#634027" roughness={0.8} />
        </mesh>
        <mesh position={[0, 6.2, 0.2]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.09, 0.12, 14.4, 8]} />
          <meshStandardMaterial color="#634027" roughness={0.8} />
        </mesh>

        {/* Gently Billowing Cream Low-Poly Main Sail */}
        <mesh position={[0, 8.85, 0.55]} rotation={[0.08, 0, 0]} castShadow>
          <boxGeometry args={[12.4, 5.1, 0.14]} />
          <meshStandardMaterial color="#f5eedf" roughness={0.88} flatShading />
        </mesh>
        {/* Subtle Moss-Green Nautical Stripe across the Sail */}
        <mesh position={[0, 8.85, 0.64]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[12.42, 0.95, 0.03]} />
          <meshStandardMaterial color="#3c5440" roughness={0.88} />
        </mesh>

        {/* Fluttering Moss-Green & Gold Sailor Pennant Flag at Masthead */}
        <group position={[0, 17.9, 0]}>
          <mesh ref={flagRef} position={[1.35, 0, 0]}>
            <boxGeometry args={[2.7, 0.72, 0.05]} />
            <meshStandardMaterial color="#3b5740" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <sphereGeometry args={[0.2, 8, 8]} />
            <meshStandardMaterial color="#d4af64" metalness={0.65} roughness={0.3} />
          </mesh>
        </group>

        {/* Diagonal Rope Stay Cable from Masthead (0, 17.6, -8.6) forward to Bowsprit Tip (0, 2.5, 24.4) */}
        <mesh position={[0, 10.05, 16.5]} rotation={[-1.14, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 36.3, 5]} />
          <meshStandardMaterial color="#c9ad7e" roughness={0.9} />
        </mesh>
      </group>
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
      <mesh position={[0, 0.17, 0]} castShadow>
        <boxGeometry args={[0.34, 0.34, 0.38]} />
        <meshStandardMaterial color="#252c26" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.2, 0.195]}>
        <boxGeometry args={[0.24, 0.16, 0.02]} />
        <meshStandardMaterial color="#3d5642" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.22, 0.23]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.055, 0.12, 8]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.08, 0.24]}>
        <boxGeometry args={[0.14, 0.02, 0.12]} />
        <meshStandardMaterial color="#a1a1aa" metalness={0.65} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.12, 0.24]} castShadow>
        <cylinderGeometry args={[0.055, 0.045, 0.085, 8]} />
        <meshStandardMaterial color="#d6d3d1" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.085, 0.075, 0.07, 10]} />
        <meshStandardMaterial color="#1f2421" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.075, 0.32, 12]} />
        <meshPhysicalMaterial color="#eef5f0" transparent opacity={0.34} roughness={0.12} />
      </mesh>
      <mesh position={[0, 0.51, 0]}>
        <cylinderGeometry args={[0.14, 0.068, 0.2, 10]} />
        <meshStandardMaterial color="#3c2313" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.73, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.03, 12]} />
        <meshStandardMaterial color="#232824" roughness={0.5} />
      </mesh>

      <group position={[-0.3, 0, 0.08]}>
        <mesh position={[0, 0.065, 0]} castShadow>
          <boxGeometry args={[0.2, 0.13, 0.24]} />
          <meshStandardMaterial color="#2c332d" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.18, 6]} />
          <meshStandardMaterial color="#a1a1aa" metalness={0.5} />
        </mesh>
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
      <mesh position={[0, 0.34, -0.08]} castShadow>
        <boxGeometry args={[1.18, 0.64, 0.44]} />
        <meshStandardMaterial color="#354a39" roughness={0.4} metalness={0.25} />
      </mesh>
      {/* Rear Customer-Facing Signature Brass Emblem Plate & Chrome Louvers */}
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

      <mesh position={[0, 0.56, 0.1]} castShadow>
        <boxGeometry args={[1.14, 0.2, 0.36]} />
        <meshStandardMaterial color="#d4d8d4" metalness={0.6} roughness={0.28} />
      </mesh>
      {[-0.59, 0.59].map((sx) => (
        <mesh key={sx} position={[sx, 0.34, 0.04]} castShadow>
          <boxGeometry args={[0.04, 0.64, 0.64]} />
          <meshStandardMaterial color="#2b3d2f" roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, 0.16]} receiveShadow>
        <boxGeometry args={[1.12, 0.1, 0.34]} />
        <meshStandardMaterial color="#bfc5c0" metalness={0.65} roughness={0.3} />
      </mesh>

      {[-0.28, 0.26].map((gx, i) => (
        <group key={gx} position={[gx, 0, 0.18]}>
          <mesh position={[0, 0.43, 0]}>
            <cylinderGeometry args={[0.095, 0.085, 0.08, 10]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.75} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.075, 0.06, 0.07, 10]} />
            <meshStandardMaterial color="#a1a1aa" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.36, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.026, 0.22, 8]} />
            <meshStandardMaterial color="#5e3a22" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.15, 0.02]} castShadow>
            <cylinderGeometry args={[0.068, 0.052, 0.11, 8]} />
            <meshStandardMaterial color={i === 0 ? '#f6f0e4' : '#658068'} roughness={0.4} />
          </mesh>
        </group>
      ))}

      <mesh position={[0.48, 0.34, 0.2]} rotation={[0.25, 0, -0.25]}>
        <cylinderGeometry args={[0.012, 0.012, 0.26, 6]} />
        <meshStandardMaterial color="#e4e4e7" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.52, 0.18, 0.24]} castShadow>
        <cylinderGeometry args={[0.065, 0.078, 0.16, 8]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.7} roughness={0.25} />
      </mesh>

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
 * Artisanal Pour-Over V60 Station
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
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[1.22, 0.03, 0.66]} />
        <meshStandardMaterial color="#684730" roughness={0.78} />
      </mesh>

      <group position={[-0.24, 0.03, 0.02]}>
        <mesh position={[0, 0.022, 0]} castShadow>
          <boxGeometry args={[0.28, 0.044, 0.3]} />
          <meshStandardMaterial color="#1f2321" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.046, 0.11]}>
          <boxGeometry args={[0.1, 0.005, 0.03]} />
          <meshStandardMaterial color="#bbf7d0" emissive="#4ade80" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, 0.15, -0.02]} castShadow>
          <cylinderGeometry args={[0.078, 0.11, 0.2, 12]} />
          <meshPhysicalMaterial color="#f5faf7" transparent opacity={0.34} roughness={0.08} />
        </mesh>
        <mesh position={[0, 0.105, -0.02]}>
          <cylinderGeometry args={[0.088, 0.102, 0.1, 12]} />
          <meshStandardMaterial color="#592811" roughness={0.25} />
        </mesh>
        <mesh position={[0.115, 0.15, -0.02]} rotation={[0, 0, -0.15]}>
          <torusGeometry args={[0.055, 0.012, 6, 10, Math.PI * 1.15]} />
          <meshStandardMaterial color="#27272a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.255, -0.02]}>
          <cylinderGeometry args={[0.1, 0.1, 0.022, 12]} />
          <meshStandardMaterial color="#f3ede2" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.345, -0.02]} castShadow>
          <cylinderGeometry args={[0.145, 0.035, 0.17, 12]} />
          <meshStandardMaterial color="#f5efe4" roughness={0.32} flatShading />
        </mesh>
        <mesh position={[0, 0.435, -0.02]}>
          <cylinderGeometry args={[0.152, 0.138, 0.032, 12, 1, true]} />
          <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.405, -0.02]}>
          <cylinderGeometry args={[0.112, 0.112, 0.015, 10]} />
          <meshStandardMaterial color="#4a2713" roughness={0.95} />
        </mesh>
        <group ref={steamRef} position={[0, 0.52, -0.02]}>
          <mesh>
            <dodecahedronGeometry args={[0.04, 0]} />
            <meshBasicMaterial color="#fffaf0" transparent opacity={0.48} />
          </mesh>
        </group>
      </group>

      <group position={[0.26, 0.03, 0.04]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 0.015, 0]}>
          <cylinderGeometry args={[0.13, 0.14, 0.03, 12]} />
          <meshStandardMaterial color="#181b19" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.125, 0.22, 12]} />
          <meshStandardMaterial color="#232825" roughness={0.38} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.255, 0]}>
          <cylinderGeometry args={[0.092, 0.095, 0.02, 12]} />
          <meshStandardMaterial color="#2b312d" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.285, 0]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color="#7c5234" roughness={0.65} />
        </mesh>
        <mesh position={[-0.14, 0.13, 0]} rotation={[0, 0, 0.72]} castShadow>
          <cylinderGeometry args={[0.012, 0.02, 0.18, 8]} />
          <meshStandardMaterial color="#232825" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[-0.21, 0.23, 0]} rotation={[0, 0, 0.22]} castShadow>
          <cylinderGeometry args={[0.01, 0.012, 0.13, 8]} />
          <meshStandardMaterial color="#232825" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[0.135, 0.15, 0]}>
          <torusGeometry args={[0.07, 0.015, 6, 10, Math.PI * 1.15]} />
          <meshStandardMaterial color="#232825" roughness={0.5} />
        </mesh>
      </group>

      <group position={[0.05, 0.03, -0.22]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.03, 0.11, 10]} />
          <meshStandardMaterial color="#46634b" roughness={0.4} flatShading />
        </mesh>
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

  // String lights draped across outdoor ship bow deck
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
      {/* ================= GRAND WOODEN SAILING SHIP STRUCTURE ================= */}
      <WoodenShipStructure isWarmLit={isWarmLit} />

      {/* Indoor Teak Cabin Floor (clickable for Click/Tap-to-Move, ignores drags!) */}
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
        <meshStandardMaterial color="#a67c52" roughness={0.78} />
      </mesh>

      {/* Ship Deck Plank Caulking Lines */}
      {[-5.5, -3.5, -1.5, 0.5, 2.5].map((z) => (
        <mesh key={z} position={[0, 0.042, z]} receiveShadow>
          <boxGeometry args={[17.9, 0.004, 0.045]} />
          <meshStandardMaterial color="#6e4d30" roughness={0.9} />
        </mesh>
      ))}

      {/* Woven Rugs: Round Rug (Front-Left 2-Seat) + Rectangular Rug (Left-Wing Communal Oak Table) + Lounge Rug */}
      <mesh position={[-6.35, 0.045, 1.85]} receiveShadow>
        <cylinderGeometry args={[1.56, 1.56, 0.015, 22]} />
        <meshStandardMaterial color="#455c48" roughness={0.95} />
      </mesh>
      <mesh position={[-6.35, 0.054, 1.85]} receiveShadow>
        <cylinderGeometry args={[1.32, 1.32, 0.008, 22]} />
        <meshStandardMaterial color="#dad4c5" roughness={0.95} />
      </mesh>

      <mesh position={[-3.2, 0.045, -0.55]} receiveShadow>
        <boxGeometry args={[3.5, 0.015, 2.5]} />
        <meshStandardMaterial color="#455c48" roughness={0.95} />
      </mesh>
      <mesh position={[-3.2, 0.054, -0.55]} receiveShadow>
        <boxGeometry args={[3.16, 0.008, 2.16]} />
        <meshStandardMaterial color="#dad4c5" roughness={0.95} />
      </mesh>

      <mesh position={[4.8, 0.046, -3.5]} receiveShadow>
        <boxGeometry args={[4.4, 0.015, 4.2]} />
        <meshStandardMaterial color="#3c5240" roughness={0.95} />
      </mesh>

      {/* Outdoor Foredeck Teak Patio (Z: 4..9.5, clickable for Click/Tap-to-Move!) */}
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
          color={weather === 'rain' ? '#634935' : '#8d6643'}
          roughness={weather === 'rain' ? 0.35 : 0.84}
        />
      </mesh>
      {/* Foredeck teak plank seams */}
      {[5.2, 6.6, 8.0].map((z) => (
        <mesh key={z} position={[0, 0.032, z]}>
          <boxGeometry args={[17.8, 0.004, 0.045]} />
          <meshStandardMaterial color="#5c4028" roughness={0.9} />
        </mesh>
      ))}

      {/* Nautical Ship Side Railings (Wooden Stanchions + Double Hemp Guard Ropes so Ocean shines right through!) */}
      {[-8.8, 8.8].map((x) => (
        <group key={x}>
          {/* Bottom teak toe-rail */}
          <mesh position={[x, 0.14, 6.75]} castShadow>
            <boxGeometry args={[0.18, 0.28, 5.6]} />
            <meshStandardMaterial color="#4d311e" roughness={0.85} />
          </mesh>
          {/* Wooden stanchion posts */}
          {[4.6, 6.8, 9.25].map((pz) => (
            <mesh key={pz} position={[x, pz > 9 ? 2.0 : 0.55, pz]} castShadow>
              <boxGeometry args={[0.18, pz > 9 ? 4.0 : 1.1, 0.18]} />
              <meshStandardMaterial color="#4d311e" roughness={0.85} />
            </mesh>
          ))}
          {/* Top teak handrail + hemp rope mid-rail */}
          <mesh position={[x, 1.02, 6.8]} castShadow>
            <boxGeometry args={[0.22, 0.1, 5.4]} />
            <meshStandardMaterial color="#6e472b" roughness={0.78} />
          </mesh>
          <mesh position={[x, 0.6, 6.8]}>
            <boxGeometry args={[0.07, 0.07, 5.3]} />
            <meshStandardMaterial color="#d2b483" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Forward Bow-Deck Guard Railings framing the Captain's Wheel at center */}
      {[-5.5, 5.5].map((rx) => (
        <group key={rx}>
          <mesh position={[rx, 0.14, 9.42]} castShadow>
            <boxGeometry args={[6.6, 0.28, 0.18]} />
            <meshStandardMaterial color="#4d311e" roughness={0.85} />
          </mesh>
          <mesh position={[rx, 1.0, 9.42]} castShadow>
            <boxGeometry args={[6.6, 0.1, 0.22]} />
            <meshStandardMaterial color="#6e472b" roughness={0.78} />
          </mesh>
          <mesh position={[rx, 0.58, 9.42]}>
            <boxGeometry args={[6.4, 0.07, 0.07]} />
            <meshStandardMaterial color="#d2b483" roughness={0.9} />
          </mesh>
          {/* Mid stanchion post */}
          <mesh position={[rx, 0.52, 9.42]} castShadow>
            <boxGeometry args={[0.16, 1.04, 0.16]} />
            <meshStandardMaterial color="#4d311e" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Warm Fairy String Lights across Ship Foredeck (switched completely OFF in bright sunny daylight) */}
      {stringBulbs.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.085, 7, 7]} />
          <meshStandardMaterial
            color={isWarmLit ? '#fff2c2' : '#cad3d6'}
            emissive={isWarmLit ? '#ffae38' : '#000000'}
            emissiveIntensity={isWarmLit ? 2.8 : 0}
            roughness={isWarmLit ? 0.45 : 0.22}
          />
        </mesh>
      ))}

      {/* ================= MOSS GREEN & TEAK CABIN WALLS ================= */}
      {/* Back Wall (Z = -7) */}
      <group position={[0, 0, -7]}>
        <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[18.4, 4.6, 0.32]} />
          <meshStandardMaterial color="#e4e6dc" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.72, 0.17]} receiveShadow>
          <boxGeometry args={[18, 1.44, 0.06]} />
          <meshStandardMaterial color="#3b503f" roughness={0.82} />
        </mesh>
        <mesh position={[-4.7, 2.4, 0.17]} receiveShadow>
          <boxGeometry args={[7.8, 4.4, 0.06]} />
          <meshStandardMaterial color="#374c3b" roughness={0.85} />
        </mesh>

        {/* Specialty Coffee Menu Board + Floating Bean Shelves behind Bar */}
        <group position={[-4.7, 2.85, 0.24]}>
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

          {[0.38, -0.32].map((sy, rIdx) => (
            <group key={sy} position={[1.45, sy, 0.12]}>
              <mesh castShadow>
                <boxGeometry args={[2.6, 0.08, 0.36]} />
                <meshStandardMaterial color="#6e4b30" roughness={0.75} />
              </mesh>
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

      {/* Left Cabin Wall (X = -9) with Nautical Brass Portholes! */}
      <group position={[-9, 0, -1.5]}>
        <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 4.6, 11.3]} />
          <meshStandardMaterial color="#e4e6dc" roughness={0.9} />
        </mesh>
        <mesh position={[0.17, 0.72, 0]} receiveShadow>
          <boxGeometry args={[0.06, 1.44, 11]} />
          <meshStandardMaterial color="#3b503f" roughness={0.82} />
        </mesh>
        <mesh position={[0.19, 1.45, 0]}>
          <boxGeometry args={[0.05, 0.06, 11]} />
          <meshStandardMaterial color="#68472e" roughness={0.7} />
        </mesh>
        {/* 3 Gleaming Brass Ship Portholes showing the Blue Sea Sky */}
        {[-2.4, 0.3, 3.0].map((z) => (
          <group key={z} position={[0.18, 2.55, z]} rotation={[0, Math.PI / 2, 0]}>
            <mesh castShadow>
              <torusGeometry args={[0.52, 0.075, 8, 18]} />
              <meshStandardMaterial color="#c9a25e" metalness={0.62} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0, -0.02]}>
              <circleGeometry args={[0.47, 16]} />
              <meshStandardMaterial
                color={
                  weather === 'sunny'
                    ? '#84cbe8'
                    : weather === 'sunset'
                    ? '#d98873'
                    : weather === 'night'
                    ? '#132740'
                    : '#355366'
                }
                roughness={0.15}
                metalness={0.2}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Right Cabin Wall (X = 9) — Panoramic Ocean-View Glass Window looking straight out at the Lighthouse! */}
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
            <meshStandardMaterial color="#4e311d" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 2.55, 0]}>
          <boxGeometry args={[0.06, 3.0, 10.6]} />
          <meshPhysicalMaterial
            color={weather === 'rain' ? '#86accf' : '#dff1ff'}
            transparent
            opacity={weather === 'rain' ? 0.24 : 0.12}
            roughness={weather === 'rain' ? 0.18 : 0.08}
          />
        </mesh>
      </group>

      {/* Front Cabin Wall (Z = 4) — Panoramic Glass Storefront opening onto Ship Foredeck */}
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
          <meshStandardMaterial color="#4e311d" />
        </mesh>
        <mesh position={[-2.3, 3.1, 0.22]}>
          <sphereGeometry args={[0.13, 8, 8]} />
          <meshStandardMaterial
            color={isWarmLit ? '#fff2c2' : '#cbd4d6'}
            emissive={isWarmLit ? '#ffae38' : '#000000'}
            emissiveIntensity={isWarmLit ? 2.4 : 0}
            roughness={isWarmLit ? 0.45 : 0.25}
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
          <meshStandardMaterial color="#4e311d" />
        </mesh>
        <mesh position={[2.3, 3.1, 0.22]}>
          <sphereGeometry args={[0.13, 8, 8]} />
          <meshStandardMaterial
            color={isWarmLit ? '#fff2c2' : '#cbd4d6'}
            emissive={isWarmLit ? '#ffae38' : '#000000'}
            emissiveIntensity={isWarmLit ? 2.4 : 0}
            roughness={isWarmLit ? 0.45 : 0.25}
          />
        </mesh>

        <mesh position={[0, 4.5, 0]}>
          <boxGeometry args={[18.2, 0.22, 0.26]} />
          <meshStandardMaterial color="#4e311d" roughness={0.8} />
        </mesh>
      </group>

      {/* One-way warm ship cabin timber ceiling (visible looking UP inside 360°, clear from above!) */}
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

      {/* Hanging Moss-Green & Brass Pendant Lamps */}
      <PendantLamp position={[-6.0, 3.35, -4.2]} isLit={isWarmLit} />
      <PendantLamp position={[-3.4, 3.35, -4.2]} isLit={isWarmLit} />
      <PendantLamp position={[-3.2, 3.45, -0.55]} isLit={isWarmLit} />
      <PendantLamp position={[4.8, 3.45, -3.5]} isLit={isWarmLit} />
      <PendantLamp position={[-6.35, 3.45, 1.85]} isLit={isWarmLit} />

      {/* ================= SPECIALTY COFFEE BAR COUNTER ================= */}
      <group position={[-4.7, 0, -4.4]}>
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

        <CoffeeGrinder position={[-2.38, 1.13, 0.04]} rotationY={Math.PI} />
        <EspressoMachine position={[-1.02, 1.13, 0.06]} rotationY={Math.PI} />
        <PourOverStation position={[0.7, 1.13, 0.02]} rotationY={Math.PI} />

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
        {/* Cute sleeping orange ship-cat on top of bookshelf */}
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

      {/* ================= RIGHT OCEAN-VIEW WINDOW BAR COUNTER ================= */}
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

      {/* ================= POTTED PLANTS ON DECK ================= */}
      <PottedPlant position={[-8.1, 0, 3.1]} scale={1.15} />
      <PottedPlant position={[-8.1, 0, 8.5]} scale={1.1} />
      <PottedPlant position={[8.1, 0, 8.5]} scale={1.1} />
      <PottedPlant position={[2.2, 0, -6.2]} scale={1.0} />
    </group>
  );
}
