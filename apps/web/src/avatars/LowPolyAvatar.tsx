import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  ACTIVITY_CATALOG,
  DRINK_CATALOG,
  EMOTE_LIST,
  SEAT_MAP,
  type ActivityType,
  type AvatarConfig,
  type DrinkType,
  type EmoteType,
} from '@cafe3d/shared';

interface LowPolyAvatarProps {
  name: string;
  avatar: AvatarConfig;
  drink: DrinkType | null;
  activity?: ActivityType;
  seatId?: string | null;
  isMoving: boolean;
  getMoving?: () => boolean;
  isSeated: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
  isBroadcasting?: boolean;
  isHost?: boolean;
  isLocal?: boolean;
  speechText?: string;
  activeEmote?: EmoteType;
  emoteKey?: string;
  showLabel?: boolean;
}

function HeldDrink({
  drink,
  position = [0, -0.26, 0.14],
  rotation = [0.15, 0, 0],
}: {
  drink: DrinkType;
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const info = DRINK_CATALOG[drink] ?? DRINK_CATALOG.iced_milk_coffee;
  const steamRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (steamRef.current && info.isHot) {
      const t = state.clock.elapsedTime * 2.2;
      steamRef.current.position.y = 0.28 + (t % 1) * 0.18;
      steamRef.current.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.35);
    }
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <cylinderGeometry args={[0.075, 0.056, 0.2, 8]} />
        <meshStandardMaterial color={info.cupColor} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.073, 0.068, 0.07, 8]} />
        <meshStandardMaterial color={info.liquidColor} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.105, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.02, 8]} />
        <meshStandardMaterial color="#fffaf2" roughness={0.4} />
      </mesh>
      <mesh position={[0.015, 0.17, 0]} rotation={[0, 0, -0.15]}>
        <cylinderGeometry args={[0.012, 0.012, 0.15, 6]} />
        <meshStandardMaterial color={info.strawColor} roughness={0.5} />
      </mesh>
      {info.isHot && (
        <group ref={steamRef} position={[0, 0.28, 0]}>
          <mesh>
            <dodecahedronGeometry args={[0.032, 0]} />
            <meshBasicMaterial color="#fff8eb" transparent opacity={0.55} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * 3D Low-Poly Open Laptop Prop (Dùng máy tính)
 */
function LaptopProp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Aluminum base chassis */}
      <mesh position={[0, 0.015, 0]} castShadow>
        <boxGeometry args={[0.42, 0.026, 0.3]} />
        <meshStandardMaterial color="#cfd5d0" metalness={0.55} roughness={0.32} />
      </mesh>
      {/* Dark keyboard recess */}
      <mesh position={[0, 0.03, -0.02]}>
        <boxGeometry args={[0.35, 0.005, 0.15]} />
        <meshStandardMaterial color="#272e29" roughness={0.7} />
      </mesh>
      {/* Trackpad */}
      <mesh position={[0, 0.03, 0.095]}>
        <boxGeometry args={[0.12, 0.004, 0.075]} />
        <meshStandardMaterial color="#b4bcb6" roughness={0.4} />
      </mesh>
      {/* Tilted Screen Lid (facing back toward the character!) */}
      <group position={[0, 0.025, 0.14]} rotation={[0.28, 0, 0]}>
        <mesh position={[0, 0.145, 0]} castShadow>
          <boxGeometry args={[0.42, 0.28, 0.02]} />
          <meshStandardMaterial color="#3c4f40" metalness={0.4} roughness={0.35} />
        </mesh>
        {/* Glowing display face toward user (-Z) */}
        <mesh position={[0, 0.145, -0.012]}>
          <boxGeometry args={[0.37, 0.23, 0.004]} />
          <meshStandardMaterial
            color="#e6f7ee"
            emissive="#a7e6c9"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
        {/* Minimalist back logo dot facing outward (+Z) */}
        <mesh position={[0, 0.145, 0.012]}>
          <cylinderGeometry args={[0.028, 0.028, 0.004, 10]} />
          <meshStandardMaterial color="#d4af64" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 3D Low-Poly Open Hardcover Book Prop resting flat on the café tabletop (Đọc sách)
 */
function OpenBookProp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Book spine resting flat on table */}
      <mesh position={[0, 0.012, 0]} castShadow>
        <boxGeometry args={[0.045, 0.022, 0.29]} />
        <meshStandardMaterial color="#39523e" roughness={0.85} />
      </mesh>
      {/* Left cover flat on tabletop + softly fanned cream pages */}
      <group position={[-0.115, 0.012, 0]}>
        <mesh position={[0, -0.002, 0]} castShadow>
          <boxGeometry args={[0.21, 0.014, 0.29]} />
          <meshStandardMaterial color="#3f5944" roughness={0.82} />
        </mesh>
        <mesh position={[0.005, 0.014, 0]} rotation={[0, 0, -0.08]}>
          <boxGeometry args={[0.195, 0.018, 0.265]} />
          <meshStandardMaterial color="#f7f1e3" roughness={0.9} />
        </mesh>
        {/* Subtle printed text lines */}
        {[-0.07, -0.02, 0.03, 0.08].map((lz) => (
          <mesh key={lz} position={[0.005, 0.025, lz]} rotation={[0, 0, -0.08]}>
            <boxGeometry args={[0.135, 0.002, 0.008]} />
            <meshStandardMaterial color="#78716c" />
          </mesh>
        ))}
      </group>
      {/* Right cover flat on tabletop + softly fanned cream pages */}
      <group position={[0.115, 0.012, 0]}>
        <mesh position={[0, -0.002, 0]} castShadow>
          <boxGeometry args={[0.21, 0.014, 0.29]} />
          <meshStandardMaterial color="#3f5944" roughness={0.82} />
        </mesh>
        <mesh position={[-0.005, 0.014, 0]} rotation={[0, 0, 0.08]}>
          <boxGeometry args={[0.195, 0.018, 0.265]} />
          <meshStandardMaterial color="#f7f1e3" roughness={0.9} />
        </mesh>
        {[-0.07, -0.02, 0.03, 0.08].map((lz) => (
          <mesh key={lz} position={[-0.005, 0.025, lz]} rotation={[0, 0, 0.08]}>
            <boxGeometry args={[0.135, 0.002, 0.008]} />
            <meshStandardMaterial color="#78716c" />
          </mesh>
        ))}
      </group>
      {/* Bookmark ribbon */}
      <mesh position={[0, 0.024, 0.14]} rotation={[0.18, 0, 0]}>
        <boxGeometry args={[0.016, 0.004, 0.09]} />
        <meshStandardMaterial color="#c9a25e" />
      </mesh>
    </group>
  );
}

/**
 * 3D Low-Poly Open Journal / Notebook for Writing (Viết bài)
 */
function WritingNotebookProp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Kraft / Moss-Green Notebook Cover */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[0.42, 0.018, 0.3]} />
        <meshStandardMaterial color="#465e49" roughness={0.85} />
      </mesh>
      {/* Open Cream Paper Pages */}
      <mesh position={[-0.1, 0.025, 0]}>
        <boxGeometry args={[0.185, 0.016, 0.275]} />
        <meshStandardMaterial color="#faf4e6" roughness={0.92} />
      </mesh>
      <mesh position={[0.1, 0.025, 0]}>
        <boxGeometry args={[0.185, 0.016, 0.275]} />
        <meshStandardMaterial color="#faf4e6" roughness={0.92} />
      </mesh>
      {/* Decorative subtle ink lines on both pages */}
      {[-0.07, -0.02, 0.03, 0.08].map((lz) => (
        <group key={lz}>
          <mesh position={[-0.1, 0.034, lz]}>
            <boxGeometry args={[0.13, 0.002, 0.008]} />
            <meshStandardMaterial color="#78716c" />
          </mesh>
          <mesh position={[0.1, 0.034, lz]}>
            <boxGeometry args={[0.13, 0.002, 0.008]} />
            <meshStandardMaterial color="#78716c" />
          </mesh>
        </group>
      ))}
      {/* Terracotta bookmark ribbon */}
      <mesh position={[0, 0.035, 0.14]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.016, 0.004, 0.1]} />
        <meshStandardMaterial color="#c9744d" />
      </mesh>
    </group>
  );
}

/**
 * Stylized Visible Writing Pen held in the character's anatomical RIGHT hand (Viết bài)
 * Oriented so the nib touches the open notebook page and the warm amber-brass barrel rises clearly above the hand!
 */
function HeldPen() {
  return (
    <group position={[0.04, -0.34, 0.05]} rotation={[0.68, 0, -0.22]}>
      {/* Warm amber-gold barrel (clearly readable from every 360° angle) */}
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.021, 0.019, 0.24, 8]} />
        <meshStandardMaterial color="#e09f3e" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* Moss-green ergonomic grip band */}
      <mesh position={[0, -0.025, 0]}>
        <cylinderGeometry args={[0.023, 0.02, 0.055, 8]} />
        <meshStandardMaterial color="#2f4734" roughness={0.6} />
      </mesh>
      {/* Brass top cap & collar */}
      <mesh position={[0, 0.215, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.028, 8]} />
        <meshStandardMaterial color="#f4d58d" metalness={0.65} roughness={0.25} />
      </mesh>
      {/* Tapered wood/brass nib cone pointing down onto the page */}
      <mesh position={[0, -0.08, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.019, 0.06, 8]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.6} />
      </mesh>
      {/* Dark ink / graphite tip */}
      <mesh position={[0, -0.115, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.009, 0.024, 6]} />
        <meshStandardMaterial color="#1c1917" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function LowPolyAvatar({
  name,
  avatar,
  drink,
  activity = 'chill',
  seatId = null,
  isMoving,
  getMoving,
  isSeated,
  isSpeaking,
  isMuted,
  isBroadcasting = false,
  isHost = false,
  isLocal = false,
  speechText,
  activeEmote,
  emoteKey,
  showLabel = true,
}: LowPolyAvatarProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const speakRingRef = useRef<THREE.Mesh>(null);
  const activityPropRef = useRef<THREE.Group>(null);

  const emoteEmoji = useMemo(() => {
    if (!activeEmote) return null;
    return EMOTE_LIST.find((e) => e.id === activeEmote)?.emoji ?? null;
  }, [activeEmote]);

  // Activities (laptop, book, phone, writing) are ONLY active while seated at a table!
  const effectiveActivity: ActivityType = isSeated ? activity : 'chill';
  const activityInfo = ACTIVITY_CATALOG[effectiveActivity] ?? ACTIVITY_CATALOG.chill;
  const isSippingOrCheering = activeEmote === 'coffee_sip' || activeEmote === 'cheers';
  // When seated, the drink cup rests neatly ON the table unless actively sipping/toasting!
  const drinkInHand = Boolean(drink && (!isSeated || isSippingOrCheering));
  const drinkOnTable = Boolean(drink && isSeated && !isSippingOrCheering);

  // Compute exact tabletop surface relative to bodyRef for EVERY seat type (normal tables, patio, bar counter, window bar)
  const { deskPropY, deskPropZ } = useMemo(() => {
    const seat = seatId ? SEAT_MAP[seatId] : null;
    if (!seat) return { deskPropY: 0.692, deskPropZ: 0.52 };
    const bodyWorldY = seat.position[1] - 0.34;
    if (seat.zone === 'bar') {
      return { deskPropY: 1.13 - bodyWorldY, deskPropZ: 0.96 };
    }
    if (seat.zone === 'window') {
      return { deskPropY: 1.01 - bodyWorldY, deskPropZ: 0.84 };
    }
    if (seat.zone === 'patio') {
      return { deskPropY: 0.778 - bodyWorldY, deskPropZ: 0.54 };
    }
    // Indoor dining & communal oak tables (height 0.76 + half thickness 0.0375 = 0.7975)
    return { deskPropY: 0.798 - bodyWorldY, deskPropZ: 0.52 };
  }, [seatId]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const walkFreq = 9.5;
    const moving = getMoving ? getMoving() : isMoving;

    // Only show tabletop/seated activity props while seated!
    if (activityPropRef.current) {
      activityPropRef.current.visible = isSeated && !moving;
    }

    // Body height & gentle breathing / walking bounce
    if (bodyRef.current) {
      if (isSeated) {
        bodyRef.current.position.y = -0.34 + Math.sin(t * 2.1) * 0.012;
      } else if (moving) {
        bodyRef.current.position.y = Math.abs(Math.sin(t * walkFreq)) * 0.075;
      } else {
        bodyRef.current.position.y = Math.sin(t * 2.2) * 0.02;
      }
    }

    // Head subtle focus tilt based on seated activity / emote / speaking
    if (headRef.current) {
      let targetHeadX = 0;
      let targetHeadY = 0;
      if (activeEmote === 'working') {
        targetHeadX = 0.2;
      } else if (isSpeaking) {
        targetHeadX = Math.sin(t * 10) * 0.06;
      } else if (isSeated && effectiveActivity === 'laptop') {
        targetHeadX = 0.16;
      } else if (isSeated && effectiveActivity === 'book') {
        targetHeadX = 0.28;
      } else if (isSeated && effectiveActivity === 'writing') {
        targetHeadX = 0.3;
      }
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetHeadX, 0.14);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetHeadY, 0.14);
    }

    // Legs
    if (leftLegRef.current && rightLegRef.current) {
      if (isSeated) {
        leftLegRef.current.rotation.x = -1.35;
        rightLegRef.current.rotation.x = -1.35;
      } else if (moving) {
        const swing = Math.sin(t * walkFreq) * 0.65;
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = -swing;
      } else {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.2);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.2);
      }
    }

    // Anatomical RIGHT Arm (x = -0.29 when facing +Z): waves, holds pen when Writing!
    if (leftArmRef.current) {
      if (activeEmote === 'wave') {
        leftArmRef.current.rotation.z = -2.45 + Math.sin(t * 14) * 0.35;
        leftArmRef.current.rotation.x = -0.2;
      } else if (activeEmote === 'heart') {
        leftArmRef.current.rotation.z = -1.2;
        leftArmRef.current.rotation.x = -0.7;
      } else if (moving && !isSeated) {
        leftArmRef.current.rotation.z = 0.12;
        leftArmRef.current.rotation.x = -Math.sin(t * walkFreq) * 0.55;
      } else if (effectiveActivity === 'laptop') {
        // Steady natural hands resting on keyboard (no wobbling/swinging!)
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.92, 0.18);
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.2, 0.18);
      } else if (effectiveActivity === 'book') {
        // Relaxed hands resting beside the open book on the table
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.88, 0.18);
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.24, 0.18);
      } else if (effectiveActivity === 'writing') {
        // Anatomical RIGHT hand holds the pen & glides smoothly across the notebook page!
        leftArmRef.current.rotation.x = -1.04 + Math.sin(t * 4.2) * 0.04;
        leftArmRef.current.rotation.z = -0.3 + Math.cos(t * 2.4) * 0.055;
      } else {
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.12, 0.18);
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.x,
          isSeated ? -0.35 : 0,
          0.18
        );
      }
    }

    // Anatomical LEFT Arm (x = +0.29 when facing +Z): holds drink when standing, steadies notebook when Writing
    if (rightArmRef.current) {
      if (activeEmote === 'coffee_sip') {
        rightArmRef.current.rotation.x = -1.45 + Math.sin(t * 5) * 0.15;
        rightArmRef.current.rotation.z = -0.25;
      } else if (activeEmote === 'cheers') {
        rightArmRef.current.rotation.x = -1.75 + Math.sin(t * 10) * 0.12;
        rightArmRef.current.rotation.z = 0.15;
      } else if (moving && !isSeated) {
        if (drinkInHand) {
          rightArmRef.current.rotation.x = -0.45 + Math.sin(t * walkFreq) * 0.18;
          rightArmRef.current.rotation.z = -0.1;
        } else {
          rightArmRef.current.rotation.x = Math.sin(t * walkFreq) * 0.55;
          rightArmRef.current.rotation.z = -0.12;
        }
      } else if (effectiveActivity === 'laptop') {
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.92, 0.18);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.2, 0.18);
      } else if (effectiveActivity === 'book') {
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.88, 0.18);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.24, 0.18);
      } else if (effectiveActivity === 'writing') {
        // Anatomical LEFT hand rests steadily holding the edge of the notebook
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.88, 0.18);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.24, 0.18);
      } else {
        const restX = drinkInHand ? -0.5 : isSeated ? -0.35 : 0;
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, restX, 0.18);
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.12, 0.18);
      }
    }

    // Speaking / Megaphone broadcast ring pulse
    if (speakRingRef.current) {
      const showRing = isSpeaking || (isBroadcasting && !isMuted);
      speakRingRef.current.visible = showRing;
      if (showRing) {
        const amp = isSpeaking ? 0.14 : 0.06;
        const s = 1 + Math.sin(t * (isSpeaking ? 9 : 4.5)) * amp;
        speakRingRef.current.scale.set(s, s, 1);
      }
    }
  });

  return (
    <group>
      {/* Speaking / Broadcast pulse ring on floor */}
      <mesh
        ref={speakRingRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, isSeated ? -0.38 : 0.055, 0]}
        visible={false}
      >
        <ringGeometry args={[0.38, 0.5, 20]} />
        <meshBasicMaterial
          color={isBroadcasting && !isMuted ? '#f59e0b' : '#34d399'}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* Main animated character body */}
      <group ref={bodyRef}>
        {/* Legs */}
        <group ref={leftLegRef} position={[-0.12, 0.48, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.085, 0.24, 4, 8]} />
            <meshStandardMaterial color={avatar.pantsColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.42, 0.04]} castShadow>
            <boxGeometry args={[0.14, 0.1, 0.22]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.7} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.12, 0.48, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.085, 0.24, 4, 8]} />
            <meshStandardMaterial color={avatar.pantsColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.42, 0.04]} castShadow>
            <boxGeometry args={[0.14, 0.1, 0.22]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.7} />
          </mesh>
        </group>

        {/* Torso */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <capsuleGeometry args={[0.24, 0.3, 6, 10]} />
          <meshStandardMaterial color={avatar.shirtColor} roughness={0.8} flatShading />
        </mesh>
        <mesh position={[0, 1.01, 0.03]}>
          <torusGeometry args={[0.15, 0.045, 6, 10]} />
          <meshStandardMaterial color={avatar.shirtColor} roughness={0.85} />
        </mesh>

        {/* Anatomical RIGHT Arm (+ Pen when Writing!) */}
        <group ref={leftArmRef} position={[-0.29, 0.94, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.22, 4, 8]} />
            <meshStandardMaterial color={avatar.shirtColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.33, 0]}>
            <sphereGeometry args={[0.068, 8, 8]} />
            <meshStandardMaterial color={avatar.skinColor} roughness={0.75} />
          </mesh>
          {effectiveActivity === 'writing' && <HeldPen />}
        </group>

        {/* Anatomical LEFT Arm (+ Drink Cup when standing/sipping) */}
        <group ref={rightArmRef} position={[0.29, 0.94, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.22, 4, 8]} />
            <meshStandardMaterial color={avatar.shirtColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.33, 0]}>
            <sphereGeometry args={[0.068, 8, 8]} />
            <meshStandardMaterial color={avatar.skinColor} roughness={0.75} />
          </mesh>
          {drinkInHand && drink && <HeldDrink drink={drink} />}
        </group>

        {/* Seated Tabletop 3D Activity Props & Drink Cup Placed on Table! */}
        <group ref={activityPropRef}>
          {effectiveActivity === 'laptop' && <LaptopProp position={[0, deskPropY, deskPropZ]} />}
          {effectiveActivity === 'book' && <OpenBookProp position={[0, deskPropY, deskPropZ]} />}
          {effectiveActivity === 'writing' && (
            <WritingNotebookProp position={[0, deskPropY, deskPropZ]} />
          )}
          {/* Whenever seated, place the ordered drink cup neatly on the tabletop! */}
          {drinkOnTable && drink && (
            <HeldDrink
              drink={drink}
              position={[
                effectiveActivity === 'chill' ? 0.2 : 0.34,
                deskPropY + 0.1,
                deskPropZ - 0.02,
              ]}
              rotation={[0, 0, 0]}
            />
          )}
        </group>

        {/* Head */}
        <group ref={headRef} position={[0, 1.32, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.27, 12, 10]} />
            <meshStandardMaterial color={avatar.skinColor} roughness={0.72} flatShading />
          </mesh>

          <mesh position={[-0.09, 0.02, 0.235]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#1f1a17" roughness={0.3} />
          </mesh>
          <mesh position={[0.09, 0.02, 0.235]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#1f1a17" roughness={0.3} />
          </mesh>

          <mesh position={[-0.15, -0.04, 0.21]}>
            <sphereGeometry args={[0.035, 6, 6]} />
            <meshStandardMaterial color="#f29f9f" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0.15, -0.04, 0.21]}>
            <sphereGeometry args={[0.035, 6, 6]} />
            <meshStandardMaterial color="#f29f9f" transparent opacity={0.55} />
          </mesh>

          {avatar.hasGlasses && (
            <group position={[0, 0.025, 0.255]}>
              <mesh position={[-0.095, 0, 0]}>
                <torusGeometry args={[0.06, 0.011, 6, 12]} />
                <meshStandardMaterial color="#2b2623" metalness={0.3} />
              </mesh>
              <mesh position={[0.095, 0, 0]}>
                <torusGeometry args={[0.06, 0.011, 6, 12]} />
                <meshStandardMaterial color="#2b2623" metalness={0.3} />
              </mesh>
              <mesh position={[0, 0.005, 0]}>
                <boxGeometry args={[0.07, 0.014, 0.014]} />
                <meshStandardMaterial color="#2b2623" />
              </mesh>
            </group>
          )}

          {avatar.hairStyle === 'short' && (
            <group>
              <mesh position={[0, 0.09, -0.02]} castShadow>
                <sphereGeometry args={[0.285, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                <meshStandardMaterial color={avatar.hairColor} roughness={0.85} flatShading />
              </mesh>
              <mesh position={[0, 0.16, 0.18]} rotation={[0.35, 0, 0]}>
                <boxGeometry args={[0.34, 0.1, 0.12]} />
                <meshStandardMaterial color={avatar.hairColor} roughness={0.85} flatShading />
              </mesh>
            </group>
          )}

          {avatar.hairStyle === 'bun' && (
            <group>
              <mesh position={[0, 0.08, -0.02]} castShadow>
                <sphereGeometry args={[0.285, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
                <meshStandardMaterial color={avatar.hairColor} roughness={0.85} flatShading />
              </mesh>
              <mesh position={[0, 0.36, -0.08]} castShadow>
                <dodecahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial color={avatar.hairColor} roughness={0.85} flatShading />
              </mesh>
            </group>
          )}

          {avatar.hairStyle === 'beanie' && (
            <group>
              <mesh position={[0, 0.1, -0.01]} castShadow>
                <sphereGeometry args={[0.295, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                <meshStandardMaterial color={avatar.hairColor} roughness={0.92} flatShading />
              </mesh>
              <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.275, 0.042, 6, 12]} />
                <meshStandardMaterial color={avatar.hairColor} roughness={0.95} />
              </mesh>
              <mesh position={[0, 0.39, -0.02]} castShadow>
                <dodecahedronGeometry args={[0.075, 0]} />
                <meshStandardMaterial color="#f5e6d3" roughness={0.9} flatShading />
              </mesh>
            </group>
          )}

          {avatar.hairStyle === 'headphones' && (
            <group>
              <mesh position={[0, 0.09, -0.02]} castShadow>
                <sphereGeometry args={[0.285, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                <meshStandardMaterial color={avatar.hairColor} roughness={0.85} flatShading />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <torusGeometry args={[0.3, 0.028, 6, 14, Math.PI]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.4} />
              </mesh>
              <mesh position={[-0.29, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.09, 0.09, 0.07, 10]} />
                <meshStandardMaterial color="#27272a" roughness={0.4} />
              </mesh>
              <mesh position={[0.29, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.09, 0.09, 0.07, 10]} />
                <meshStandardMaterial color="#27272a" roughness={0.4} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Overhead Nametag, Speech Bubble & Emote via Drei Html (native 1:1 DPR, zero CSS scale blur!) */}
      {showLabel && (
        <Html
          position={[0, isSeated ? 2.02 : 2.3, 0]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="flex flex-col items-center gap-1.5 select-none">
            {emoteEmoji && (
              <div
                key={emoteKey}
                className="animate-emote-float text-3xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
              >
                {emoteEmoji}
              </div>
            )}

            {speechText && (
              <div className="animate-bubble-pop relative w-max max-w-[260px] break-words rounded-2xl bg-[#fffaf0]/95 px-3.5 py-2 text-center text-xs font-semibold leading-snug text-[#2b1e16] shadow-lg ring-1 ring-amber-900/15">
                {speechText}
                <div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-[#fffaf0]/95" />
              </div>
            )}

            <div
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-md backdrop-blur-md ${
                isBroadcasting && !isMuted
                  ? 'bg-amber-950/92 text-amber-100 ring-1 ring-amber-400/85'
                  : isSpeaking
                  ? 'bg-emerald-950/90 text-emerald-200 ring-1 ring-emerald-400/70'
                  : isLocal
                  ? 'bg-amber-950/85 text-amber-200 ring-1 ring-amber-400/50'
                  : 'bg-[#1f1713]/80 text-amber-50/95 ring-1 ring-white/10'
              }`}
            >
              {isHost && <span title="Chủ quán">👑</span>}
              {isBroadcasting && !isMuted && (
                <span title="Đang phát loa toàn thuyền" className="animate-pulse text-xs leading-none">
                  📢
                </span>
              )}
              <span>{name}</span>
              {effectiveActivity !== 'chill' && (
                <span title={activityInfo.label} className="text-xs leading-none">
                  {activityInfo.emoji}
                </span>
              )}
              {isSpeaking ? (
                <span
                  className={`inline-block h-2 w-2 animate-pulse rounded-full ${
                    isBroadcasting ? 'bg-amber-300' : 'bg-emerald-400'
                  }`}
                />
              ) : !isMuted ? (
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-300/80" />
              ) : null}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
