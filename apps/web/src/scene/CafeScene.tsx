import { useCallback, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { BAR_ORDER_POINT, isNearBarCounter, type SeatDef } from '@cafe3d/shared';
import { LocalPlayer } from '../avatars/LocalPlayer';
import { RemotePlayers } from '../avatars/RemotePlayers';
import { requestSit, requestStand } from '../network/socketClient';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';
import { CafeArchitecture } from './CafeArchitecture';
import { CafeFurniture } from './CafeFurniture';
import { ExteriorWorld } from './ExteriorWorld';
import { LightingWeather } from './LightingWeather';

/**
 * Automatically widens vertical FOV slightly on portrait mobile screens
 * so the 3D café, ship, and UKVN bow flag stay sharp & spacious instead of zoomed-in.
 */
function ResponsiveCameraFov() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const aspect = size.width / Math.max(1, size.height);
      const targetFov = aspect < 0.75 ? 60 : aspect < 1 ? 54 : 46;
      if (Math.abs(camera.fov - targetFov) > 0.5) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
    }
  }, [camera, size.width, size.height]);
  return null;
}

export function CafeScene() {
  const [lowQuality, setLowQuality] = useState(false);

  const joined = useCafeStore((s) => s.joined);
  const myId = useCafeStore((s) => s.myId);
  const seats = useCafeStore((s) => s.seats);
  const weather = useCafeStore((s) => s.weather);
  const musicPlaying = useCafeStore((s) => s.music.isPlaying);
  const setActivePanel = useCafeStore((s) => s.setActivePanel);
  const pushToast = useCafeStore((s) => s.pushToast);

  const handleFloorClick = useCallback(
    (point: THREE.Vector3) => {
      if (!joined) return;
      runtimeRefs.walkTarget = {
        x: point.x,
        z: point.z,
        createdAt: Date.now(),
      };
    },
    [joined]
  );

  const handleSeatClick = useCallback(
    (seat: SeatDef) => {
      if (!joined || !myId) return;
      const occupant = seats[seat.id];

      // Click own seat -> stand up
      if (occupant === myId) {
        requestStand();
        return;
      }

      if (occupant && occupant !== myId) {
        pushToast('Ghế này đã có khách ngồi rồi!');
        return;
      }

      const [lx, , lz] = runtimeRefs.localPos;
      const dist = Math.hypot(seat.standPosition[0] - lx, seat.standPosition[2] - lz);
      if (dist <= 2.3) {
        runtimeRefs.walkTarget = null;
        requestSit(seat.id);
      } else {
        runtimeRefs.walkTarget = {
          x: seat.standPosition[0],
          z: seat.standPosition[2],
          seatId: seat.id,
          createdAt: Date.now(),
        };
      }
    },
    [joined, myId, seats, pushToast]
  );

  const handleCounterClick = useCallback(() => {
    if (!joined) return;
    const [lx, , lz] = runtimeRefs.localPos;
    if (isNearBarCounter(lx, lz)) {
      setActivePanel('drink');
      return;
    }
    runtimeRefs.walkTarget = {
      x: BAR_ORDER_POINT[0],
      z: BAR_ORDER_POINT[1],
      openDrinkOnArrival: true,
      createdAt: Date.now(),
    };
    pushToast('Đang bước tới quầy Bar gặp Barista để order ☕...');
  }, [joined, setActivePanel, pushToast]);

  const handleJukeboxClick = useCallback(() => {
    if (!joined) return;
    setActivePanel('env');
  }, [joined, setActivePanel]);

  return (
    <div className="fixed inset-0 h-full w-full">
      <Canvas
        shadows={!lowQuality}
        dpr={lowQuality ? [1, 1.75] : [1, 2.5]}
        camera={{ fov: 46, near: 0.1, far: 440, position: [12, 8.5, 13] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <ResponsiveCameraFov />
        <PerformanceMonitor
          bounds={() => [24, 52]}
          flipflops={2}
          onDecline={() => setLowQuality(true)}
          onIncline={() => setLowQuality(false)}
        />

        <LightingWeather weather={weather} lowQuality={lowQuality} />
        <ExteriorWorld weather={weather} />

        <CafeArchitecture
          weather={weather}
          musicPlaying={musicPlaying}
          onFloorClick={handleFloorClick}
          onCounterClick={handleCounterClick}
          onJukeboxClick={handleJukeboxClick}
        />

        <CafeFurniture
          seats={seats}
          myId={myId}
          weather={weather}
          onSeatClick={handleSeatClick}
        />

        <LocalPlayer />
        <RemotePlayers />
      </Canvas>
    </div>
  );
}
