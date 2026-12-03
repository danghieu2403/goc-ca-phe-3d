import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const FLAG_W = 3.25;
const FLAG_H = 2.08;

interface BowLogoFlagProps {
  position: [number, number, number];
  rotationY?: number;
}

/**
 * Jackstaff Flagpole at the Ship's Front Bow with a Real Cloth-Wave Animated
 * UKVN Study Circle Logo Flag (crisp, non-mirrored on BOTH sides!).
 */
export function BowLogoFlag({ position, rotationY = -0.32 }: BowLogoFlagProps) {
  const [textures, setTextures] = useState<{
    front: THREE.CanvasTexture;
    back: THREE.CanvasTexture;
  } | null>(null);

  // Build subdivided cloth plane pinned at X = 0 (attached to flagpole)
  const { geometry, basePositions } = useMemo(() => {
    const geom = new THREE.PlaneGeometry(FLAG_W, FLAG_H, 20, 10);
    geom.translate(FLAG_W / 2, 0, 0);
    const base = new Float32Array(geom.attributes.position.array);
    return { geometry: geom, basePositions: base };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  // Composite /ukvn-logo.jpg aspect-ratio-preserved onto a nautical ensign canvas
  useEffect(() => {
    let disposed = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (disposed) return;

      const W = 1024;
      const H = 656;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Crisp clean white canvas flag base
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // Nautical Navy & Crimson top/bottom ensign borders matching the UKVN logo palette
      ctx.fillStyle = '#1b2b44';
      ctx.fillRect(0, 0, W, 24);
      ctx.fillRect(0, H - 24, W, 24);

      ctx.fillStyle = '#9b1b26';
      ctx.fillRect(0, 28, W, 10);
      ctx.fillRect(0, H - 38, W, 10);

      // Subtle vertical reinforcement trim along both edges so front & back are symmetric
      ctx.fillStyle = '#f3efe6';
      ctx.fillRect(0, 38, 16, H - 76);
      ctx.fillRect(W - 16, 38, 16, H - 76);

      // Draw 1:1 tight square crop of UKVN Study Circle logo (no stretching, larger & bolder on the flag!)
      const cropFrac = 0.78;
      const sx = Math.round(img.width * 0.11);
      const sy = Math.round(img.height * 0.06);
      const sSize = Math.round(Math.min(img.width, img.height) * cropFrac);
      const logoSize = 574;
      const lx = Math.round((W - logoSize) / 2);
      const ly = Math.round((H - logoSize) / 2);
      ctx.drawImage(img, sx, sy, sSize, sSize, lx, ly, logoSize, logoSize);

      const front = new THREE.CanvasTexture(canvas);
      front.colorSpace = THREE.SRGBColorSpace;
      front.anisotropy = 8;
      front.needsUpdate = true;

      // Flipped-U copy for BackSide so text reads left-to-right from BOTH sides!
      const back = new THREE.CanvasTexture(canvas);
      back.colorSpace = THREE.SRGBColorSpace;
      back.anisotropy = 8;
      back.wrapS = THREE.RepeatWrapping;
      back.repeat.set(-1, 1);
      back.offset.set(1, 0);
      back.needsUpdate = true;

      setTextures({ front, back });
    };
    img.src = '/ukvn-logo.jpg';

    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      textures?.front.dispose();
      textures?.back.dispose();
    };
  }, [textures]);

  const frontMeshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    const count = posAttr.count;

    for (let i = 0; i < count; i++) {
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const u = bx / FLAG_W; // 0 pinned at pole -> 1 fluttering tip
      const primaryWave = Math.sin(u * 4.8 - t * 4.2) * 0.23 * u;
      const secondaryRipple = Math.sin(u * 8.6 - t * 6.5 + by * 1.1) * 0.055 * u;
      posAttr.setZ(i, primaryWave + secondaryRipple);
      // Slight gentle vertical flutter lift toward the trailing edge
      posAttr.setY(i, by + Math.sin(u * 3.5 - t * 3.1) * 0.045 * u);
    }

    posAttr.needsUpdate = true;
    geometry.computeVertexNormals();
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Brass Deck Socket Collar */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.19, 0.32, 10]} />
        <meshStandardMaterial color="#b89354" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Tapered Teak Bow Jackstaff Flagpole */}
      <mesh position={[0, 2.38, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.09, 4.76, 8]} />
        <meshStandardMaterial color="#593a24" roughness={0.78} />
      </mesh>

      {/* Golden Brass Finial Orb on Pole Top */}
      <mesh position={[0, 4.84, 0]} castShadow>
        <sphereGeometry args={[0.135, 10, 10]} />
        <meshStandardMaterial color="#d4af64" metalness={0.68} roughness={0.28} />
      </mesh>

      {/* Brass Hoist Grommet Rings attaching Flag to Pole */}
      {[2.64, 4.5].map((ry) => (
        <mesh key={ry} position={[0.02, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.075, 0.016, 6, 10]} />
          <meshStandardMaterial color="#d4af64" metalness={0.65} roughness={0.3} />
        </mesh>
      ))}

      {/* Cloth-Wave Animated Flag (FrontSide + Un-Mirrored BackSide sharing 1 geometry!) */}
      <group position={[0.06, 3.56, 0]}>
        <mesh ref={frontMeshRef} geometry={geometry} castShadow>
          <meshStandardMaterial
            key={textures ? 'front-textured' : 'front-loading'}
            map={textures?.front ?? null}
            emissive="#ffffff"
            emissiveMap={textures?.front ?? null}
            emissiveIntensity={textures ? 0.22 : 0}
            color="#ffffff"
            roughness={0.72}
            side={THREE.FrontSide}
          />
        </mesh>
        <mesh geometry={geometry} castShadow>
          <meshStandardMaterial
            key={textures ? 'back-textured' : 'back-loading'}
            map={textures?.back ?? null}
            emissive="#ffffff"
            emissiveMap={textures?.back ?? null}
            emissiveIntensity={textures ? 0.22 : 0}
            color="#ffffff"
            roughness={0.72}
            side={THREE.BackSide}
          />
        </mesh>
      </group>
    </group>
  );
}
