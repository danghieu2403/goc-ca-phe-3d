import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { SEAT_MAP, isNearBarCounter, resolveCafeCollision } from '@cafe3d/shared';
import { requestSit, requestStand, sendMove } from '../network/socketClient';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';
import { LowPolyAvatar } from './LowPolyAvatar';

const MOVE_SPEED = 3.6;
const SEND_INTERVAL_MS = 70;
const ORBIT_KEY_SPEED = 2.0;

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

export function LocalPlayer() {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const groupRef = useRef<THREE.Group>(null);
  const lastSendAtRef = useRef(0);
  const lastSentPosRef = useRef<[number, number, number]>([0, 0, 0]);
  const lastSentMovingRef = useRef(false);
  const cameraInitializedRef = useRef(false);
  const prevNearBarRef = useRef(false);
  const prevCameraModeRef = useRef<'third' | 'first'>('third');
  const forwardVec = useRef(new THREE.Vector3());
  const offsetVec = useRef(new THREE.Vector3());

  const joined = useCafeStore((s) => s.joined);
  const myId = useCafeStore((s) => s.myId);
  const hostId = useCafeStore((s) => s.hostId);
  const cameraMode = useCafeStore((s) => s.cameraMode);
  const myPlayer = useCafeStore((s) => (s.myId ? s.players[s.myId] : null));
  const bubble = useCafeStore((s) => (s.myId ? s.activeBubbles[s.myId] : undefined));
  const emote = useCafeStore((s) => (s.myId ? s.activeEmotes[s.myId] : undefined));

  // Keyboard listeners for WASD, Arrow keys, and Q/E 360° camera rotation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      runtimeRefs.keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      runtimeRefs.keys[e.code] = false;
    };
    const onBlur = () => {
      runtimeRefs.keys = {};
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Reset camera placement upon leaving room
  useEffect(() => {
    if (!joined) {
      cameraInitializedRef.current = false;
    }
  }, [joined]);

  // Smoothly reposition camera when toggling 3rd-person <-> 1st-person 360°
  useEffect(() => {
    if (!joined || !controlsRef.current || prevCameraModeRef.current === cameraMode) return;
    prevCameraModeRef.current = cameraMode;

    const [px, py, pz] = runtimeRefs.localPos;
    const seated = Boolean(myPlayer?.seatId);
    const eyeY = seated ? py + 1.02 : py + 1.38;

    camera.getWorldDirection(forwardVec.current);
    const horizFwd = new THREE.Vector3(forwardVec.current.x, 0, forwardVec.current.z);
    if (horizFwd.lengthSq() < 0.001) horizFwd.set(0, 0, -1);
    horizFwd.normalize();

    if (cameraMode === 'first') {
      // Place tiny orbit pivot right at eye level so user can drag 360° freely in all directions!
      controlsRef.current.target.set(px, eyeY, pz);
      camera.position.set(
        px - horizFwd.x * 0.14,
        eyeY + 0.01,
        pz - horizFwd.z * 0.14
      );
      controlsRef.current.update();
    } else {
      // Pull back smoothly into an eye-level cozy over-the-shoulder 360° orbit
      controlsRef.current.target.set(px, py + 1.22, pz);
      camera.position.set(
        px - horizFwd.x * 4.2,
        py + 2.35,
        pz - horizFwd.z * 4.2
      );
      controlsRef.current.update();
    }
  }, [cameraMode, joined, camera, myPlayer?.seatId]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Pre-join cinematic showcase orbit around the cozy café
    if (!joined || !myPlayer) {
      const t = state.clock.elapsedTime * 0.14;
      camera.position.set(Math.sin(t) * 12.5, 4.8, Math.cos(t) * 12.5 + 1.0);
      camera.lookAt(0, 1.4, -0.8);
      return;
    }

    // Initialize eye-level cozy 360° camera once upon joining
    if (!cameraInitializedRef.current && controlsRef.current) {
      const [px, py, pz] = runtimeRefs.localPos;
      controlsRef.current.target.set(px, py + 1.25, pz);
      // Warm eye-level 3rd-person perspective looking into the café interior (bar, tables, lamps, window)
      camera.position.set(px + 2.2, py + 2.35, pz + 4.3);
      controlsRef.current.update();
      cameraInitializedRef.current = true;
    }

    const keys = runtimeRefs.keys;

    // Optional Q / E smooth 360° keyboard rotation (great for laptop trackpads!)
    if (controlsRef.current && (keys['KeyQ'] || keys['KeyE'])) {
      const angleDelta = ((keys['KeyQ'] ? 1 : 0) - (keys['KeyE'] ? 1 : 0)) * ORBIT_KEY_SPEED * dt;
      offsetVec.current.subVectors(camera.position, controlsRef.current.target);
      offsetVec.current.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angleDelta);
      camera.position.copy(controlsRef.current.target).add(offsetVec.current);
      controlsRef.current.update();
    }

    // Update camera orientation vectors for WASD & Spatial Audio Listener
    camera.getWorldDirection(forwardVec.current);
    runtimeRefs.cameraForward = [
      forwardVec.current.x,
      forwardVec.current.y,
      forwardVec.current.z,
    ];
    const camYaw = Math.atan2(forwardVec.current.x, forwardVec.current.z);
    runtimeRefs.cameraYaw = camYaw;

    // Gather manual input (WASD + Arrows + Mobile Joystick)
    let inX = 0;
    let inY = 0;
    if (keys['KeyW'] || keys['ArrowUp']) inY += 1;
    if (keys['KeyS'] || keys['ArrowDown']) inY -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;

    if (Math.abs(runtimeRefs.joystickInput.x) > 0.08 || Math.abs(runtimeRefs.joystickInput.y) > 0.08) {
      inX = runtimeRefs.joystickInput.x;
      inY = runtimeRefs.joystickInput.y;
    }

    const hasManualInput = Math.hypot(inX, inY) > 0.08;
    let movingNow = false;

    const prevX = runtimeRefs.localPos[0];
    const prevZ = runtimeRefs.localPos[2];

    if (hasManualInput) {
      runtimeRefs.walkTarget = null;

      // Auto stand up if seated
      if (myPlayer.seatId) {
        requestStand();
        const seat = SEAT_MAP[myPlayer.seatId];
        if (seat) {
          runtimeRefs.localPos = [...seat.standPosition];
        }
      }

      // Compute world-space movement relative to current 360° camera view
      const fwdX = Math.sin(camYaw);
      const fwdZ = Math.cos(camYaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;

      let dirX = fwdX * inY + rightX * inX;
      let dirZ = fwdZ * inY + rightZ * inX;
      const len = Math.hypot(dirX, dirZ) || 1;
      dirX /= len;
      dirZ /= len;

      const speedScale = Math.min(1, Math.hypot(inX, inY));
      const [nx, nz] = resolveCafeCollision(
        runtimeRefs.localPos[0] + dirX * MOVE_SPEED * speedScale * dt,
        runtimeRefs.localPos[2] + dirZ * MOVE_SPEED * speedScale * dt
      );
      runtimeRefs.localPos[0] = nx;
      runtimeRefs.localPos[1] = 0;
      runtimeRefs.localPos[2] = nz;
      const targetRot = Math.atan2(dirX, dirZ);
      runtimeRefs.localRotY = lerpAngle(runtimeRefs.localRotY, targetRot, Math.min(1, dt * 14));
      movingNow = true;
    } else if (runtimeRefs.walkTarget) {
      if (myPlayer.seatId) {
        requestStand();
        const seat = SEAT_MAP[myPlayer.seatId];
        if (seat) {
          runtimeRefs.localPos = [...seat.standPosition];
        }
      }

      const wt = runtimeRefs.walkTarget;
      const dx = wt.x - runtimeRefs.localPos[0];
      const dz = wt.z - runtimeRefs.localPos[2];
      const dist = Math.hypot(dx, dz);

      const arrivalRadius = wt.seatId ? 0.55 : wt.openDrinkOnArrival ? 0.45 : 0.16;
      if (dist < arrivalRadius) {
        const arrivedSeatId = wt.seatId;
        const shouldOpenDrink = wt.openDrinkOnArrival;
        runtimeRefs.walkTarget = null;
        movingNow = false;
        if (arrivedSeatId) {
          requestSit(arrivedSeatId);
        } else if (shouldOpenDrink) {
          runtimeRefs.localRotY = Math.PI; // face the Barista behind the counter
          sendMove([...runtimeRefs.localPos], runtimeRefs.localRotY, false);
          useCafeStore.getState().setNearBar(true);
          useCafeStore.getState().setActivePanel('drink');
        }
      } else {
        const step = Math.min(dist, MOVE_SPEED * dt);
        const dirX = dx / dist;
        const dirZ = dz / dist;
        const [nx, nz] = resolveCafeCollision(
          runtimeRefs.localPos[0] + dirX * step,
          runtimeRefs.localPos[2] + dirZ * step
        );
        const moved = Math.hypot(nx - runtimeRefs.localPos[0], nz - runtimeRefs.localPos[2]);
        runtimeRefs.localPos[0] = nx;
        runtimeRefs.localPos[1] = 0;
        runtimeRefs.localPos[2] = nz;
        runtimeRefs.localRotY = lerpAngle(
          runtimeRefs.localRotY,
          Math.atan2(dirX, dirZ),
          Math.min(1, dt * 14)
        );
        movingNow = moved > 0.002;
        if (!movingNow && Date.now() - wt.createdAt > 600) {
          if (wt.seatId && dist < 1.7) {
            requestSit(wt.seatId);
          } else if (wt.openDrinkOnArrival && isNearBarCounter(nx, nz)) {
            runtimeRefs.localRotY = Math.PI;
            sendMove([...runtimeRefs.localPos], runtimeRefs.localRotY, false);
            useCafeStore.getState().setNearBar(true);
            useCafeStore.getState().setActivePanel('drink');
          }
          runtimeRefs.walkTarget = null;
        }
      }
    } else if (myPlayer.seatId) {
      const seat = SEAT_MAP[myPlayer.seatId];
      if (seat) {
        runtimeRefs.localPos = [...seat.position];
        runtimeRefs.localRotY = seat.rotationY;
      }
    }

    // In first-person mode while standing still, sync avatar facing direction gently with look yaw
    if (cameraMode === 'first' && !myPlayer.seatId && !movingNow) {
      runtimeRefs.localRotY = lerpAngle(runtimeRefs.localRotY, camYaw, Math.min(1, dt * 10));
    }

    runtimeRefs.localIsMoving = movingNow;

    // Update bar proximity state ONLY when crossing the threshold (zero render churn)
    const nowNearBar = isNearBarCounter(runtimeRefs.localPos[0], runtimeRefs.localPos[2]);
    if (nowNearBar !== prevNearBarRef.current) {
      prevNearBarRef.current = nowNearBar;
      useCafeStore.getState().setNearBar(nowNearBar);
    }

    // Apply transform to 3D avatar group
    if (groupRef.current) {
      groupRef.current.position.set(
        runtimeRefs.localPos[0],
        runtimeRefs.localPos[1],
        runtimeRefs.localPos[2]
      );
      groupRef.current.rotation.y = runtimeRefs.localRotY;
    }

    // Smoothly shift 360° OrbitControls & Camera with the player
    if (controlsRef.current) {
      const dx = runtimeRefs.localPos[0] - prevX;
      const dz = runtimeRefs.localPos[2] - prevZ;
      if (Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001) {
        camera.position.x += dx;
        camera.position.z += dz;
        controlsRef.current.target.x += dx;
        controlsRef.current.target.z += dz;
      }

      const targetHeightOffset =
        cameraMode === 'first'
          ? myPlayer.seatId
            ? 1.02
            : 1.38
          : myPlayer.seatId
          ? 0.95
          : 1.22;

      const desiredTargetX = runtimeRefs.localPos[0];
      const desiredTargetY = runtimeRefs.localPos[1] + targetHeightOffset;
      const desiredTargetZ = runtimeRefs.localPos[2];
      const followRate = Math.min(1, dt * (cameraMode === 'first' ? 16 : 8));

      const shiftX = (desiredTargetX - controlsRef.current.target.x) * followRate;
      const shiftY = (desiredTargetY - controlsRef.current.target.y) * followRate;
      const shiftZ = (desiredTargetZ - controlsRef.current.target.z) * followRate;

      controlsRef.current.target.x += shiftX;
      controlsRef.current.target.y += shiftY;
      controlsRef.current.target.z += shiftZ;
      camera.position.x += shiftX;
      camera.position.y += shiftY;
      camera.position.z += shiftZ;

      // Prevent camera from dipping below the café floor when tilting up in 3rd-person
      if (cameraMode === 'third' && camera.position.y < 0.45) {
        camera.position.y = 0.45;
      }

      controlsRef.current.update();
    }

    // Throttled network sync (~14Hz)
    const now = performance.now();
    if (!myPlayer.seatId && now - lastSendAtRef.current >= SEND_INTERVAL_MS) {
      const [cx, cy, cz] = runtimeRefs.localPos;
      const [lx, , lz] = lastSentPosRef.current;
      const movedDist = Math.hypot(cx - lx, cz - lz);
      if (movedDist > 0.02 || movingNow !== lastSentMovingRef.current) {
        sendMove([cx, cy, cz], runtimeRefs.localRotY, movingNow);
        lastSentPosRef.current = [cx, cy, cz];
        lastSentMovingRef.current = movingNow;
        lastSendAtRef.current = now;
      }
    }
  });

  if (!joined || !myPlayer) return null;

  const isFirstPerson = cameraMode === 'first';

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableRotate
        enableZoom={!isFirstPerson}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={isFirstPerson ? -0.55 : 0.85}
        minDistance={isFirstPerson ? 0.12 : 1.5}
        maxDistance={isFirstPerson ? 0.16 : 14.5}
        minPolarAngle={isFirstPerson ? 0.55 : 0.18}
        maxPolarAngle={isFirstPerson ? Math.PI - 0.55 : Math.PI / 2 + 0.12}
      />

      <group
        ref={groupRef}
        position={myPlayer.position}
        rotation={[0, myPlayer.rotationY, 0]}
        visible={!isFirstPerson}
      >
        <LowPolyAvatar
          name={myPlayer.name}
          avatar={myPlayer.avatar}
          drink={myPlayer.drink}
          activity={myPlayer.activity}
          seatId={myPlayer.seatId}
          isMoving={false}
          getMoving={() => runtimeRefs.localIsMoving}
          isSeated={Boolean(myPlayer.seatId)}
          isSpeaking={myPlayer.isSpeaking}
          isMuted={myPlayer.isMuted}
          isBroadcasting={Boolean(myPlayer.isBroadcasting)}
          isHost={myId === hostId}
          isLocal
          speechText={bubble?.text}
          activeEmote={emote?.emote}
          emoteKey={emote?.id}
          showLabel={!isFirstPerson}
        />
      </group>
    </>
  );
}
