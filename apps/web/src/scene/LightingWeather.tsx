import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeatherMode } from '@cafe3d/shared';

interface LightingWeatherProps {
  weather: WeatherMode;
  lowQuality: boolean;
}

const WEATHER_PRESETS: Record<
  WeatherMode,
  {
    bg: THREE.Color;
    fog: THREE.Color;
    sunColor: THREE.Color;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: THREE.Color;
    hemiGround: THREE.Color;
    hemiIntensity: number;
    lampIntensity: number;
  }
> = {
  sunny: {
    bg: new THREE.Color('#9ad4f0'),
    fog: new THREE.Color('#bce2f4'),
    sunColor: new THREE.Color('#fff9e6'),
    sunIntensity: 2.55,
    sunPos: [18, 18, 10],
    hemiSky: new THREE.Color('#e4f7ff'),
    hemiGround: new THREE.Color('#4a86a1'),
    hemiIntensity: 1.65,
    lampIntensity: 0,
  },
  sunset: {
    bg: new THREE.Color('#7c4c60'),
    fog: new THREE.Color('#965c67'),
    sunColor: new THREE.Color('#ffb170'),
    sunIntensity: 2.05,
    sunPos: [28, 9, 10],
    hemiSky: new THREE.Color('#ffc496'),
    hemiGround: new THREE.Color('#375369'),
    hemiIntensity: 1.35,
    lampIntensity: 26,
  },
  night: {
    bg: new THREE.Color('#0c182c'),
    fog: new THREE.Color('#13243d'),
    sunColor: new THREE.Color('#b6d4f5'),
    sunIntensity: 0.95,
    sunPos: [22, 24, 14],
    hemiSky: new THREE.Color('#5a7ea8'),
    hemiGround: new THREE.Color('#102338'),
    hemiIntensity: 0.95,
    lampIntensity: 32,
  },
  rain: {
    bg: new THREE.Color('#1a2d3b'),
    fog: new THREE.Color('#233c4d'),
    sunColor: new THREE.Color('#9dc2d6'),
    sunIntensity: 1.0,
    sunPos: [10, 14, 6],
    hemiSky: new THREE.Color('#7ca3b8'),
    hemiGround: new THREE.Color('#1d3d4f'),
    hemiIntensity: 1.15,
    lampIntensity: 32,
  },
};

export function LightingWeather({ weather, lowQuality }: LightingWeatherProps) {
  const { scene } = useThree();
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const lamp1Ref = useRef<THREE.PointLight>(null);
  const lamp2Ref = useRef<THREE.PointLight>(null);
  const lamp3Ref = useRef<THREE.PointLight>(null);
  const patioLightRef = useRef<THREE.PointLight>(null);

  const bgColorRef = useRef(WEATHER_PRESETS[weather].bg.clone());
  const fogColorRef = useRef(WEATHER_PRESETS[weather].fog.clone());

  // Rain streaks InstancedMesh
  const rainCount = lowQuality ? 160 : 380;
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const rainData = useMemo(() => {
    const arr: Array<{ x: number; y: number; z: number; speed: number }> = [];
    for (let i = 0; i < 380; i++) {
      // Spawn raindrops outside the indoor roof (X: -9..9, Z: -7..4 is indoor)
      let x = (Math.random() - 0.5) * 34;
      let z = (Math.random() - 0.5) * 30 + 2;
      if (x > -9.2 && x < 9.2 && z > -7.2 && z < 4.2) {
        // Push outside panoramic right window or onto patio/front
        if (Math.random() > 0.45) {
          x = 9.5 + Math.random() * 8;
        } else {
          z = 4.6 + Math.random() * 10;
        }
      }
      arr.push({
        x,
        y: Math.random() * 14,
        z,
        speed: 13 + Math.random() * 6,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const targetSunPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const preset = WEATHER_PRESETS[weather];
    const t = Math.min(1, dt * 2.4);

    // Smooth sky & fog transition
    bgColorRef.current.lerp(preset.bg, t);
    fogColorRef.current.lerp(preset.fog, t);
    scene.background = bgColorRef.current;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(fogColorRef.current);
    }

    if (sunRef.current) {
      sunRef.current.color.lerp(preset.sunColor, t);
      sunRef.current.intensity = THREE.MathUtils.lerp(
        sunRef.current.intensity,
        preset.sunIntensity,
        t
      );
      targetSunPos.set(...preset.sunPos);
      sunRef.current.position.lerp(targetSunPos, t);
    }

    if (hemiRef.current) {
      hemiRef.current.color.lerp(preset.hemiSky, t);
      hemiRef.current.groundColor.lerp(preset.hemiGround, t);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        preset.hemiIntensity,
        t
      );
    }

    const flicker = 1 + Math.sin(state.clock.elapsedTime * 3.2) * 0.03;
    const lampTarget = preset.lampIntensity * flicker;
    for (const ref of [lamp1Ref, lamp2Ref, lamp3Ref]) {
      if (ref.current) {
        ref.current.intensity = THREE.MathUtils.lerp(ref.current.intensity, lampTarget, t);
      }
    }
    if (patioLightRef.current) {
      patioLightRef.current.intensity = THREE.MathUtils.lerp(
        patioLightRef.current.intensity,
        preset.lampIntensity * 0.9,
        t
      );
    }

    // Animate rain streaks
    if (rainRef.current) {
      const isRain = weather === 'rain';
      rainRef.current.visible = isRain;
      if (isRain) {
        for (let i = 0; i < rainCount; i++) {
          const drop = rainData[i];
          drop.y -= drop.speed * dt;
          if (drop.y < 0.1) {
            drop.y = 12 + Math.random() * 3;
          }
          dummy.position.set(drop.x, drop.y, drop.z);
          dummy.rotation.set(0, 0, 0.08);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          rainRef.current.setMatrixAt(i, dummy.matrix);
        }
        rainRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <>
      <fog attach="fog" args={['#965c67', 88, 255]} />

      <hemisphereLight ref={hemiRef} args={['#f7a278', '#3c2620', 0.65]} />

      <directionalLight
        ref={sunRef}
        position={[16, 7.5, 9]}
        intensity={1.35}
        color="#ff9d5c"
        castShadow={!lowQuality}
        shadow-mapSize={lowQuality ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-bias={-0.0005}
      />

      {/* Warm cozy indoor & patio practical lights */}
      <pointLight
        ref={lamp1Ref}
        position={[-4.5, 3.3, -3.2]}
        color="#ffc278"
        intensity={24}
        distance={16}
        decay={1.5}
      />
      <pointLight
        ref={lamp2Ref}
        position={[0.4, 3.5, -0.4]}
        color="#ffcb85"
        intensity={26}
        distance={18}
        decay={1.5}
      />
      <pointLight
        ref={lamp3Ref}
        position={[5.0, 3.3, -3.2]}
        color="#ffc278"
        intensity={24}
        distance={16}
        decay={1.5}
      />
      <pointLight
        ref={patioLightRef}
        position={[0, 3.4, 6.8]}
        color="#ffc375"
        intensity={22}
        distance={18}
        decay={1.5}
      />

      {/* Raindrops InstancedMesh (fine atmospheric streaks) */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, rainCount]} frustumCulled={false}>
        <boxGeometry args={[0.013, 0.52, 0.013]} />
        <meshBasicMaterial color="#b9d7f5" transparent opacity={0.42} />
      </instancedMesh>
    </>
  );
}
