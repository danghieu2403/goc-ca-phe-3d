import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PlayerState } from '@cafe3d/shared';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';
import { LowPolyAvatar } from './LowPolyAvatar';

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

function RemoteAvatarItem({ player, isHost }: { player: PlayerState; isHost: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const bubble = useCafeStore((s) => s.activeBubbles[player.id]);
  const emote = useCafeStore((s) => s.activeEmotes[player.id]);

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const target = runtimeRefs.remoteTargets[player.id];

    const tx = player.seatId ? player.position[0] : (target?.pos[0] ?? player.position[0]);
    const ty = player.seatId ? player.position[1] : (target?.pos[1] ?? player.position[1]);
    const tz = player.seatId ? player.position[2] : (target?.pos[2] ?? player.position[2]);
    const trot = player.seatId ? player.rotationY : (target?.rotY ?? player.rotationY);

    const smooth = Math.min(1, dt * 11);
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, tx, smooth);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, ty, smooth);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, tz, smooth);
    groupRef.current.rotation.y = lerpAngle(groupRef.current.rotation.y, trot, smooth);

    // Expose live interpolated coordinates to SpatialAudioManager
    runtimeRefs.remoteLivePos[player.id] = [
      groupRef.current.position.x,
      groupRef.current.position.y,
      groupRef.current.position.z,
    ];
  });

  const liveMoving = Boolean(
    !player.seatId && (runtimeRefs.remoteTargets[player.id]?.isMoving ?? player.isMoving)
  );

  return (
    <group ref={groupRef} position={player.position} rotation={[0, player.rotationY, 0]}>
      <LowPolyAvatar
        name={player.name}
        avatar={player.avatar}
        drink={player.drink}
        activity={player.activity}
        seatId={player.seatId}
        isMoving={false}
        getMoving={() =>
          Boolean(!player.seatId && (runtimeRefs.remoteTargets[player.id]?.isMoving ?? false))
        }
        isSeated={Boolean(player.seatId)}
        isSpeaking={player.isSpeaking}
        isMuted={player.isMuted}
        isBroadcasting={Boolean(player.isBroadcasting)}
        isHost={isHost}
        speechText={bubble?.text}
        activeEmote={emote?.emote}
        emoteKey={emote?.id}
      />
    </group>
  );
}

export function RemotePlayers() {
  const myId = useCafeStore((s) => s.myId);
  const hostId = useCafeStore((s) => s.hostId);
  const players = useCafeStore((s) => s.players);

  const remotes = Object.values(players).filter((p) => p.id !== myId);

  return (
    <group>
      {remotes.map((p) => (
        <RemoteAvatarItem key={p.id} player={p} isHost={p.id === hostId} />
      ))}
    </group>
  );
}
