import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';

interface BaristaNpcProps {
  position: [number, number, number];
  onInteract: () => void;
}

const BARISTA_LINES = [
  'Chào bạn! Hôm nay dùng Pour-Over hay Sữa đá nhé? ☕',
  'Mẻ hạt Arabica mới rang thơm lắm luôn đó!',
  'Nhấp vào mình để đổi món nước bất cứ lúc nào nha 🍵',
  'Ngồi ghế quầy bar ngắm mình pha cà phê nhé!',
];

export function BaristaNpc({ position, onInteract }: BaristaNpcProps) {
  const joined = useCafeStore((s) => s.joined);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const nearPlayerRef = useRef(false);

  const [hovered, setHovered] = useState(false);
  const [greeting, setGreeting] = useState<string | null>(null);
  const lineIdxRef = useRef(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerGreeting = () => {
    const st = useCafeStore.getState();
    const myDrink = st.myId ? st.players[st.myId]?.drink : null;
    const text =
      !myDrink && lineIdxRef.current === 0
        ? 'Chào bạn mới! Bấm vào mình hoặc quầy Bar để order ly nước đầu tiên nhé ☕'
        : BARISTA_LINES[lineIdxRef.current % BARISTA_LINES.length];
    lineIdxRef.current += 1;
    setGreeting(text);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setGreeting(null), 5000);
  };

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const [lx, , lz] = runtimeRefs.localPos;
    const dist = Math.hypot(lx - position[0], lz - position[2]);
    const isNear = dist < 4.5;

    if (isNear && !nearPlayerRef.current) {
      nearPlayerRef.current = true;
      triggerGreeting();
    } else if (!isNear && nearPlayerRef.current) {
      nearPlayerRef.current = false;
    }

    // Gentle breathing & slight barista working sway
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 2.1) * 0.018;
    }

    // Head looks warmly toward nearby guest, otherwise glances between espresso & pour-over
    if (headRef.current) {
      let targetYaw = Math.sin(t * 0.65) * 0.35;
      if (isNear) {
        const dx = lx - position[0];
        const dz = lz - position[2];
        targetYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.75, 0.75);
      }
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetYaw, 0.08);
    }

    // Left arm waves cheerily when guest is near or hovered!
    if (leftArmRef.current) {
      if (isNear || hovered) {
        leftArmRef.current.rotation.z = -2.35 + Math.sin(t * 11) * 0.28;
        leftArmRef.current.rotation.x = -0.25;
      } else {
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.14, 0.1);
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.x,
          -0.45 + Math.sin(t * 1.8) * 0.08,
          0.1
        );
      }
    }

    // Right arm gently holds milk pitcher / prepares pour
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.62 + Math.sin(t * 2.2) * 0.07;
      rightArmRef.current.rotation.z = -0.14;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        triggerGreeting();
        onInteract();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      <group ref={bodyRef}>
        {/* Legs */}
        <mesh position={[-0.12, 0.26, 0]} castShadow>
          <capsuleGeometry args={[0.082, 0.24, 4, 8]} />
          <meshStandardMaterial color="#2c332d" roughness={0.85} />
        </mesh>
        <mesh position={[0.12, 0.26, 0]} castShadow>
          <capsuleGeometry args={[0.082, 0.24, 4, 8]} />
          <meshStandardMaterial color="#2c332d" roughness={0.85} />
        </mesh>

        {/* Cream Barista Shirt Torso */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <capsuleGeometry args={[0.235, 0.3, 6, 10]} />
          <meshStandardMaterial color="#f2ece0" roughness={0.8} flatShading />
        </mesh>

        {/* Signature Moss-Green Canvas Barista Apron */}
        <mesh position={[0, 0.72, 0.145]} castShadow>
          <boxGeometry args={[0.36, 0.54, 0.18]} />
          <meshStandardMaterial color="#364d3b" roughness={0.88} />
        </mesh>
        {/* Apron front utility pocket + warm leather accent strip */}
        <mesh position={[0, 0.62, 0.242]}>
          <boxGeometry args={[0.24, 0.14, 0.025]} />
          <meshStandardMaterial color="#2a3d2e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.85, 0.24]}>
          <boxGeometry args={[0.34, 0.035, 0.025]} />
          <meshStandardMaterial color="#8c5e3c" roughness={0.7} />
        </mesh>
        {/* Apron neck strap */}
        <mesh position={[0, 1.02, 0.05]}>
          <torusGeometry args={[0.145, 0.024, 6, 10]} />
          <meshStandardMaterial color="#8c5e3c" roughness={0.75} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.285, 0.94, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.18, 4, 8]} />
            <meshStandardMaterial color="#f2ece0" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.31, 0]}>
            <sphereGeometry args={[0.068, 8, 8]} />
            <meshStandardMaterial color="#f0c4a0" roughness={0.75} />
          </mesh>
        </group>

        {/* Right Arm holding Stainless Latte Art Pitcher */}
        <group ref={rightArmRef} position={[0.285, 0.94, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.18, 4, 8]} />
            <meshStandardMaterial color="#f2ece0" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.31, 0]}>
            <sphereGeometry args={[0.068, 8, 8]} />
            <meshStandardMaterial color="#f0c4a0" roughness={0.75} />
          </mesh>
          {/* Stainless Milk Frothing Pitcher */}
          <group position={[0, -0.27, 0.14]} rotation={[0.25, 0, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.062, 0.076, 0.16, 10]} />
              <meshStandardMaterial color="#d4d8d4" metalness={0.72} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.058, 0.058, 0.02, 10]} />
              <meshStandardMaterial color="#fff9f0" roughness={0.4} />
            </mesh>
          </group>
        </group>

        {/* Head */}
        <group ref={headRef} position={[0, 1.32, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.265, 12, 10]} />
            <meshStandardMaterial color="#f0c4a0" roughness={0.72} flatShading />
          </mesh>
          {/* Warm Eyes & Rosy Cheeks */}
          <mesh position={[-0.088, 0.02, 0.23]}>
            <sphereGeometry args={[0.031, 8, 8]} />
            <meshStandardMaterial color="#1f1a17" roughness={0.3} />
          </mesh>
          <mesh position={[0.088, 0.02, 0.23]}>
            <sphereGeometry args={[0.031, 8, 8]} />
            <meshStandardMaterial color="#1f1a17" roughness={0.3} />
          </mesh>
          <mesh position={[-0.145, -0.04, 0.205]}>
            <sphereGeometry args={[0.034, 6, 6]} />
            <meshStandardMaterial color="#f29f9f" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0.145, -0.04, 0.205]}>
            <sphereGeometry args={[0.034, 6, 6]} />
            <meshStandardMaterial color="#f29f9f" transparent opacity={0.55} />
          </mesh>
          {/* Round Barista Glasses */}
          <group position={[0, 0.025, 0.25]}>
            <mesh position={[-0.09, 0, 0]}>
              <torusGeometry args={[0.056, 0.01, 6, 12]} />
              <meshStandardMaterial color="#b89354" metalness={0.55} />
            </mesh>
            <mesh position={[0.09, 0, 0]}>
              <torusGeometry args={[0.056, 0.01, 6, 12]} />
              <meshStandardMaterial color="#b89354" metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.005, 0]}>
              <boxGeometry args={[0.065, 0.012, 0.012]} />
              <meshStandardMaterial color="#b89354" metalness={0.55} />
            </mesh>
          </group>

          {/* Dark Brown Hair + Stylish Moss-Green Barista Cap */}
          <mesh position={[0, 0.07, -0.03]} castShadow>
            <sphereGeometry args={[0.278, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color="#3c281c" roughness={0.85} flatShading />
          </mesh>
          {/* Flat-cap / Barista Cap Crown */}
          <mesh position={[0, 0.13, -0.01]} castShadow>
            <sphereGeometry args={[0.285, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
            <meshStandardMaterial color="#374d3b" roughness={0.82} flatShading />
          </mesh>
          {/* Cap Visor Brim */}
          <mesh position={[0, 0.14, 0.22]} rotation={[0.14, 0, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.23, 0.03, 10, 1, false, -Math.PI * 0.4, Math.PI * 0.8]} />
            <meshStandardMaterial color="#2a3d2e" roughness={0.85} />
          </mesh>
        </group>
      </group>

      {/* Barista Nametag & Friendly Speech Bubble (mounts cleanly after entering café) */}
      {joined && (
        <Html
          position={[0, 1.96, 0]}
          center
          distanceFactor={11}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="flex flex-col items-center gap-1.5 select-none">
            {greeting && (
              <div className="animate-bubble-pop relative w-max max-w-[240px] break-words rounded-2xl bg-[#fffaf0]/95 px-3.5 py-2 text-center text-xs font-semibold leading-snug text-[#253328] shadow-lg ring-1 ring-emerald-900/20">
                {greeting}
                <div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-[#fffaf0]/95" />
              </div>
            )}
            <div
              className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-md backdrop-blur-md transition ${
                hovered
                  ? 'bg-emerald-800/95 text-emerald-50 ring-1 ring-amber-300/70'
                  : 'bg-[#1a291e]/85 text-emerald-100/95 ring-1 ring-emerald-300/30'
              }`}
            >
              <span>☕</span>
              <span>Barista</span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
