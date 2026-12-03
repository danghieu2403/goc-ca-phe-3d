import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CAFE_SEATS, CAFE_TABLES, type SeatDef, type TableDef, type WeatherMode } from '@cafe3d/shared';
import { runtimeRefs } from '../store/runtimeRefs';

interface CafeFurnitureProps {
  seats: Record<string, string | null>;
  myId: string | null;
  weather: WeatherMode;
  onSeatClick: (seat: SeatDef) => void;
}

/**
 * Sleek Specialty Coffee Communal Long Oak Table (Bàn gỗ dài trung tâm)
 */
function CommunalRectTable({ table, isWarmLit }: { table: TableDef; isWarmLit: boolean }) {
  const [w, d] = table.size ?? [2.5, 1.05];
  const h = table.height;
  return (
    <group position={table.position}>
      {/* Warm solid-oak slab tabletop with chamfered under-frame */}
      <mesh position={[0, h, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.075, d]} />
        <meshStandardMaterial color="#8c623d" roughness={0.68} />
      </mesh>
      <mesh position={[0, h - 0.055, 0]}>
        <boxGeometry args={[w - 0.24, 0.045, d - 0.22]} />
        <meshStandardMaterial color="#2a382c" roughness={0.6} />
      </mesh>

      {/* Architectural Dark-Moss Steel Legs (4 slim tapered corner legs + crossbar) */}
      {[
        [-w / 2 + 0.18, -d / 2 + 0.14],
        [w / 2 - 0.18, -d / 2 + 0.14],
        [-w / 2 + 0.18, d / 2 - 0.14],
        [w / 2 - 0.18, d / 2 - 0.14],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, (h - 0.04) / 2, lz]} castShadow>
          <boxGeometry args={[0.065, h - 0.04, 0.065]} />
          <meshStandardMaterial color="#28362a" roughness={0.55} metalness={0.25} />
        </mesh>
      ))}
      {/* End-frame horizontal stretcher bars */}
      {[-w / 2 + 0.18, w / 2 - 0.18].map((lx) => (
        <mesh key={lx} position={[lx, 0.22, 0]}>
          <boxGeometry args={[0.045, 0.045, d - 0.28]} />
          <meshStandardMaterial color="#28362a" roughness={0.55} />
        </mesh>
      ))}

      {/* Refined Table Styling: Ceramic Eucalyptus Vase + Warm Brass Lamp + Coffee Magazine */}
      <group position={[0, h + 0.038, 0]}>
        {/* Sculptural center cream ceramic vase with eucalyptus leaves */}
        <mesh position={[0, 0.13, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.092, 0.26, 10]} />
          <meshStandardMaterial color="#e8e2d5" roughness={0.55} flatShading />
        </mesh>
        <mesh position={[-0.04, 0.31, 0.02]} rotation={[0.15, 0, 0.22]} castShadow>
          <dodecahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial color="#4f7554" roughness={0.82} flatShading />
        </mesh>
        <mesh position={[0.07, 0.35, -0.03]} rotation={[-0.1, 0, -0.25]} castShadow>
          <dodecahedronGeometry args={[0.095, 0]} />
          <meshStandardMaterial color="#678f69" roughness={0.82} flatShading />
        </mesh>

        {/* Sleek Mushroom Brass Table Lamp on left side */}
        <group position={[-0.68, 0, -0.06]}>
          <mesh position={[0, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.065, 0.18, 10]} />
            <meshStandardMaterial color="#b89354" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <sphereGeometry args={[0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#3c5240" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial
              color={isWarmLit ? '#fff5d1' : '#cfd6d8'}
              emissive={isWarmLit ? '#ffae38' : '#000000'}
              emissiveIntensity={isWarmLit ? 2.4 : 0}
              roughness={isWarmLit ? 0.45 : 0.25}
            />
          </mesh>
        </group>

        {/* Open Specialty Coffee Magazine & Coasters on right side */}
        <group position={[0.66, 0.01, 0.04]} rotation={[0, -0.22, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.018, 0.26]} />
            <meshStandardMaterial color="#f5efe4" roughness={0.85} />
          </mesh>
          <mesh position={[0.08, 0.011, 0]}>
            <boxGeometry args={[0.14, 0.004, 0.18]} />
            <meshStandardMaterial color="#4c6650" roughness={0.8} />
          </mesh>
        </group>

        {/* Minimalist wooden coasters */}
        {[-0.52, 0.52].map((cx) => (
          <mesh key={cx} position={[cx, 0.006, 0.26]}>
            <cylinderGeometry args={[0.06, 0.06, 0.012, 10]} />
            <meshStandardMaterial color="#593c27" roughness={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function TableMesh({ table, isWarmLit }: { table: TableDef; isWarmLit: boolean }) {
  if (table.shape === 'rect') {
    return <CommunalRectTable table={table} isWarmLit={isWarmLit} />;
  }

  const isPatio = table.zone === 'patio';
  return (
    <group position={table.position}>
      {/* Tabletop */}
      <mesh position={[0, table.height, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[table.radius, table.radius * 0.96, 0.075, 16]} />
        <meshStandardMaterial
          color={isPatio ? '#6e5038' : '#8f6743'}
          roughness={0.7}
          flatShading
        />
      </mesh>
      {/* Center pedestal */}
      <mesh position={[0, table.height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.095, table.height, 8]} />
        <meshStandardMaterial color="#2b382d" roughness={0.6} />
      </mesh>
      {/* Base */}
      <mesh position={[0, 0.035, 0]} receiveShadow>
        <cylinderGeometry args={[0.36, 0.4, 0.06, 12]} />
        <meshStandardMaterial color="#2b382d" roughness={0.6} />
      </mesh>

      {/* Cozy mini table candle / lamp */}
      <group position={[0, table.height + 0.04, 0]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.075, 0.16, 8]} />
          <meshStandardMaterial color="#49614c" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <sphereGeometry args={[0.062, 8, 8]} />
          <meshStandardMaterial
            color={isWarmLit ? '#fff4cc' : '#cfd6d8'}
            emissive={isWarmLit ? '#ffaa38' : '#000000'}
            emissiveIntensity={isWarmLit ? 2.2 : 0}
            roughness={isWarmLit ? 0.45 : 0.25}
          />
        </mesh>
        {/* Tiny ceramic vase beside lamp */}
        <mesh position={[0.2, 0.07, -0.1]} castShadow>
          <cylinderGeometry args={[0.042, 0.052, 0.14, 6]} />
          <meshStandardMaterial color="#e8e1d3" flatShading />
        </mesh>
        <mesh position={[0.2, 0.18, -0.1]}>
          <dodecahedronGeometry args={[0.065, 0]} />
          <meshStandardMaterial color="#678f66" flatShading />
        </mesh>
      </group>
    </group>
  );
}

function SeatMesh({
  seat,
  occupantId,
  myId,
  onSeatClick,
}: {
  seat: SeatDef;
  occupantId: string | null;
  myId: string | null;
  onSeatClick: (seat: SeatDef) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const isFree = !occupantId;
  const isMine = occupantId === myId && myId !== null;
  const seatY = seat.position[1];

  return (
    <group
      position={[seat.position[0], 0, seat.position[2]]}
      rotation={[0, seat.rotationY, 0]}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        onSeatClick(seat);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        if (isFree) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      {/* Interactive selection glow ring on floor */}
      {(hovered || isMine) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <ringGeometry args={[0.32, 0.42, 18]} />
          <meshBasicMaterial
            color={isMine ? '#34d399' : isFree ? '#fbbf24' : '#f87171'}
            transparent
            opacity={0.85}
          />
        </mesh>
      )}

      {seat.kind === 'stool' ? (
        <>
          {/* Bar stool cushion in velvet moss green */}
          <mesh position={[0, seatY, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.26, 0.24, 0.08, 12]} />
            <meshStandardMaterial
              color={hovered && isFree ? '#739977' : '#4a634e'}
              roughness={0.75}
              flatShading
            />
          </mesh>
          {[
            [-0.15, -0.15],
            [0.15, -0.15],
            [-0.15, 0.15],
            [0.15, 0.15],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, seatY / 2, lz]} castShadow>
              <cylinderGeometry args={[0.022, 0.026, seatY, 6]} />
              <meshStandardMaterial color="#2b382d" />
            </mesh>
          ))}
          <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.016, 6, 12]} />
            <meshStandardMaterial color="#b89354" metalness={0.45} roughness={0.4} />
          </mesh>
        </>
      ) : (
        <>
          {/* Refined Café Chair: slim walnut seat frame + soft moss-green cushion + airy slatted backrest */}
          <mesh position={[0, seatY - 0.02, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.48, 0.045, 0.46]} />
            <meshStandardMaterial color="#593d28" roughness={0.78} />
          </mesh>
          <mesh position={[0, seatY + 0.022, 0.01]} castShadow receiveShadow>
            <boxGeometry args={[0.44, 0.055, 0.42]} />
            <meshStandardMaterial
              color={
                hovered && isFree
                  ? '#769c79'
                  : seat.kind === 'patio_chair'
                  ? '#3e5442'
                  : '#506954'
              }
              roughness={0.82}
            />
          </mesh>
          {/* Two slim backrest side posts */}
          {[-0.21, 0.21].map((px) => (
            <mesh key={px} position={[px, seatY + 0.26, -0.21]} rotation={[-0.08, 0, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.024, 0.52, 6]} />
              <meshStandardMaterial color="#593d28" roughness={0.78} />
            </mesh>
          ))}
          {/* Upper curved-look backrest rail + slim center slat */}
          <mesh position={[0, seatY + 0.44, -0.23]} rotation={[-0.08, 0, 0]} castShadow>
            <boxGeometry args={[0.48, 0.14, 0.045]} />
            <meshStandardMaterial
              color={seat.kind === 'patio_chair' ? '#364a39' : '#694930'}
              roughness={0.78}
            />
          </mesh>
          <mesh position={[0, seatY + 0.24, -0.215]} rotation={[-0.08, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 0.055, 0.035]} />
            <meshStandardMaterial
              color={seat.kind === 'patio_chair' ? '#364a39' : '#694930'}
              roughness={0.78}
            />
          </mesh>
          {/* 4 slender tapered wooden legs */}
          {[
            [-0.2, -0.19],
            [0.2, -0.19],
            [-0.2, 0.19],
            [0.2, 0.19],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, seatY / 2 - 0.01, lz]} castShadow>
              <cylinderGeometry args={[0.024, 0.018, seatY, 6]} />
              <meshStandardMaterial color="#4a3322" roughness={0.8} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

function WalkTargetMarker() {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ringRef.current) return;
    const wt = runtimeRefs.walkTarget;
    if (!wt) {
      ringRef.current.visible = false;
      return;
    }
    ringRef.current.visible = true;
    ringRef.current.position.set(wt.x, 0.065, wt.z);
    const pulse = 0.85 + Math.sin(state.clock.elapsedTime * 7) * 0.2;
    ringRef.current.scale.setScalar(pulse);
  });

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <ringGeometry args={[0.2, 0.3, 18]} />
      <meshBasicMaterial color="#fde68a" transparent opacity={0.9} />
    </mesh>
  );
}

export function CafeFurniture({ seats, myId, weather, onSeatClick }: CafeFurnitureProps) {
  const isWarmLit = weather !== 'sunny';

  return (
    <group>
      {CAFE_TABLES.map((table) => (
        <TableMesh key={table.id} table={table} isWarmLit={isWarmLit} />
      ))}

      {CAFE_SEATS.map((seat) => (
        <SeatMesh
          key={seat.id}
          seat={seat}
          occupantId={seats[seat.id] ?? null}
          myId={myId}
          onSeatClick={onSeatClick}
        />
      ))}

      <WalkTargetMarker />
    </group>
  );
}
