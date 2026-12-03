export interface SeatDef {
  id: string;
  label: string;
  zone: 'bar' | 'lounge' | 'left' | 'center' | 'window' | 'patio';
  position: [number, number, number]; // Seat surface center (x, y, z)
  standPosition: [number, number, number]; // Where player appears when standing up
  rotationY: number; // Direction character faces when seated
  kind: 'stool' | 'chair' | 'patio_chair';
}

export interface TableDef {
  id: string;
  position: [number, number, number];
  radius: number;
  height: number;
  shape: 'round' | 'rect';
  size?: [number, number]; // [width, depth] for rect
  zone: 'indoor' | 'patio';
}

export interface BoxObstacle {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const CAFE_BOUNDS = {
  minX: -8.35,
  maxX: 8.35,
  minZ: -6.35,
  maxZ: 8.85,
};

export const CAFE_TABLES: TableDef[] = [
  {
    id: 'table_lounge',
    position: [4.8, 0, -3.5],
    radius: 0.92,
    height: 0.76,
    shape: 'round',
    zone: 'indoor',
  },
  {
    id: 'table_left',
    position: [-6.35, 0, 1.85],
    radius: 0.72,
    height: 0.76,
    shape: 'round',
    zone: 'indoor',
  },
  {
    id: 'table_center',
    position: [-3.2, 0, -0.55],
    radius: 0.9,
    height: 0.76,
    shape: 'rect',
    size: [2.4, 1.02],
    zone: 'indoor',
  },
  {
    id: 'table_patio_left',
    position: [-4.8, 0, 6.8],
    radius: 0.74,
    height: 0.74,
    shape: 'round',
    zone: 'patio',
  },
  {
    id: 'table_patio_right',
    position: [4.8, 0, 6.8],
    radius: 0.74,
    height: 0.74,
    shape: 'round',
    zone: 'patio',
  },
];

export const CAFE_SEATS: SeatDef[] = [
  // Quầy bar
  {
    id: 'bar_1',
    label: 'Quầy Bar 1',
    zone: 'bar',
    position: [-5.6, 0.62, -2.85],
    standPosition: [-5.6, 0, -2.0],
    rotationY: Math.PI,
    kind: 'stool',
  },
  {
    id: 'bar_2',
    label: 'Quầy Bar 2',
    zone: 'bar',
    position: [-3.4, 0.62, -2.85],
    standPosition: [-3.4, 0, -2.0],
    rotationY: Math.PI,
    kind: 'stool',
  },

  // Bàn Lounge góc phải (4 chỗ)
  {
    id: 'lounge_1',
    label: 'Bàn Sách 1',
    zone: 'lounge',
    position: [3.45, 0.45, -3.5],
    standPosition: [2.75, 0, -3.5],
    rotationY: Math.PI / 2,
    kind: 'chair',
  },
  {
    id: 'lounge_2',
    label: 'Bàn Sách 2',
    zone: 'lounge',
    position: [6.15, 0.45, -3.5],
    standPosition: [6.85, 0, -3.5],
    rotationY: -Math.PI / 2,
    kind: 'chair',
  },
  {
    id: 'lounge_3',
    label: 'Bàn Sách 3',
    zone: 'lounge',
    position: [4.8, 0.45, -4.85],
    standPosition: [4.8, 0, -5.55],
    rotationY: 0,
    kind: 'chair',
  },
  {
    id: 'lounge_4',
    label: 'Bàn Sách 4',
    zone: 'lounge',
    position: [4.8, 0.45, -2.15],
    standPosition: [4.8, 0, -1.45],
    rotationY: Math.PI,
    kind: 'chair',
  },

  // Bàn đôi góc trái gần cửa vào (2 chỗ — có lót thảm tròn)
  {
    id: 'left_1',
    label: 'Bàn Đôi 1',
    zone: 'left',
    position: [-7.48, 0.45, 1.85],
    standPosition: [-7.48, 0, 0.95],
    rotationY: Math.PI / 2,
    kind: 'chair',
  },
  {
    id: 'left_2',
    label: 'Bàn Đôi 2',
    zone: 'left',
    position: [-5.22, 0.45, 1.85],
    standPosition: [-4.52, 0, 1.85],
    rotationY: -Math.PI / 2,
    kind: 'chair',
  },

  // Bàn gỗ sồi dài chuyển sang cánh trái (4 chỗ ngồi đối diện 2 bên)
  {
    id: 'center_1',
    label: 'Bàn Gỗ Dài 1',
    zone: 'center',
    position: [-3.8, 0.45, -1.36],
    standPosition: [-3.8, 0, -2.0],
    rotationY: 0,
    kind: 'chair',
  },
  {
    id: 'center_2',
    label: 'Bàn Gỗ Dài 2',
    zone: 'center',
    position: [-2.6, 0.45, -1.36],
    standPosition: [-2.6, 0, -2.0],
    rotationY: 0,
    kind: 'chair',
  },
  {
    id: 'center_3',
    label: 'Bàn Gỗ Dài 3',
    zone: 'center',
    position: [-3.8, 0.45, 0.26],
    standPosition: [-3.8, 0, 0.95],
    rotationY: Math.PI,
    kind: 'chair',
  },
  {
    id: 'center_4',
    label: 'Bàn Gỗ Dài 4',
    zone: 'center',
    position: [-2.6, 0.45, 0.26],
    standPosition: [-2.6, 0, 0.95],
    rotationY: Math.PI,
    kind: 'chair',
  },

  // Quầy cửa sổ ngắm mưa/phố (3 chỗ)
  {
    id: 'window_1',
    label: 'Cửa Sổ 1',
    zone: 'window',
    position: [7.2, 0.62, -0.1],
    standPosition: [6.4, 0, -0.1],
    rotationY: Math.PI / 2,
    kind: 'stool',
  },
  {
    id: 'window_2',
    label: 'Cửa Sổ 2',
    zone: 'window',
    position: [7.2, 0.62, 1.3],
    standPosition: [6.4, 0, 1.3],
    rotationY: Math.PI / 2,
    kind: 'stool',
  },
  {
    id: 'window_3',
    label: 'Cửa Sổ 3',
    zone: 'window',
    position: [7.2, 0.62, 2.7],
    standPosition: [6.4, 0, 2.7],
    rotationY: Math.PI / 2,
    kind: 'stool',
  },

  // Sân hiên ngoài trời (4 chỗ)
  {
    id: 'patio_l1',
    label: 'Sân Hiên 1',
    zone: 'patio',
    position: [-5.95, 0.45, 6.8],
    standPosition: [-6.65, 0, 6.8],
    rotationY: Math.PI / 2,
    kind: 'patio_chair',
  },
  {
    id: 'patio_l2',
    label: 'Sân Hiên 2',
    zone: 'patio',
    position: [-3.65, 0.45, 6.8],
    standPosition: [-2.95, 0, 6.8],
    rotationY: -Math.PI / 2,
    kind: 'patio_chair',
  },
  {
    id: 'patio_r1',
    label: 'Sân Hiên 3',
    zone: 'patio',
    position: [3.65, 0.45, 6.8],
    standPosition: [2.95, 0, 6.8],
    rotationY: Math.PI / 2,
    kind: 'patio_chair',
  },
  {
    id: 'patio_r2',
    label: 'Sân Hiên 4',
    zone: 'patio',
    position: [5.95, 0.45, 6.8],
    standPosition: [6.65, 0, 6.8],
    rotationY: -Math.PI / 2,
    kind: 'patio_chair',
  },
];

export const SEAT_MAP: Record<string, SeatDef> = Object.fromEntries(
  CAFE_SEATS.map((s) => [s.id, s])
);

export const CAFE_OBSTACLES: BoxObstacle[] = [
  // Quầy bar chính + khu pha chế phía sau
  { id: 'bar_counter', minX: -8.6, maxX: -1.4, minZ: -6.8, maxZ: -3.55 },
  // Kệ sách tường sau bên phải
  { id: 'bookshelf', minX: 2.8, maxX: 8.4, minZ: -6.8, maxZ: -6.05 },
  // Quầy cửa sổ kính bên phải
  { id: 'window_bar', minX: 7.85, maxX: 8.85, minZ: -0.9, maxZ: 3.4 },
  // Tường mặt tiền trái (chừa cửa ra vào từ X = -2.2 đến 2.2)
  { id: 'front_wall_left', minX: -9.0, maxX: -2.25, minZ: 3.82, maxZ: 4.18 },
  // Tường mặt tiền phải
  { id: 'front_wall_right', minX: 2.25, maxX: 9.0, minZ: 3.82, maxZ: 4.18 },
  // Chậu cây trang trí góc
  { id: 'plant_nw', minX: -8.6, maxX: -7.5, minZ: 2.6, maxZ: 3.6 },
  { id: 'plant_patio_l', minX: -8.6, maxX: -7.6, minZ: 8.0, maxZ: 9.0 },
  { id: 'plant_patio_r', minX: 7.6, maxX: 8.6, minZ: 8.0, maxZ: 9.0 },
];

export const SPAWN_POINTS: [number, number, number][] = [
  [0.6, 0, 2.0],
  [1.6, 0, 1.4],
  [-0.4, 0, 2.4],
  [1.2, 0, -0.3],
  [2.2, 0, 2.3],
  [0.2, 0, 4.9],
];

export const BAR_ORDER_POINT: [number, number] = [-4.55, -2.15];

// Private table spatial voice range (close table clear, silent beyond 6m unless Megaphone/Broadcast is ON)
export const SPATIAL_VOICE_REF_DIST = 2.4;
export const SPATIAL_VOICE_MAX_DIST = 6.0;

/**
 * Returns true if the player is standing (or seated at bar stools) close enough
 * to the specialty coffee bar counter to order from the Barista.
 */
export function isNearBarCounter(x: number, z: number, maxDist = 2.55): boolean {
  const minX = -7.9;
  const maxX = -1.5;
  const minZ = -5.2;
  const maxZ = -3.6;
  const cx = Math.max(minX, Math.min(x, maxX));
  const cz = Math.max(minZ, Math.min(z, maxZ));
  return Math.hypot(x - cx, z - cz) <= maxDist;
}

export function createInitialSeatsRecord(): Record<string, string | null> {
  const rec: Record<string, string | null> = {};
  for (const seat of CAFE_SEATS) {
    rec[seat.id] = null;
  }
  return rec;
}

/**
 * 2D Circle-vs-Box + Circle-vs-Circle collision resolution on the XZ plane.
 * Super lightweight so both mobile clients and server run at zero overhead.
 */
export function resolveCafeCollision(
  x: number,
  z: number,
  playerRadius = 0.36
): [number, number] {
  let nx = Math.max(CAFE_BOUNDS.minX, Math.min(CAFE_BOUNDS.maxX, x));
  let nz = Math.max(CAFE_BOUNDS.minZ, Math.min(CAFE_BOUNDS.maxZ, z));

  // Resolve against AABB obstacles
  for (const box of CAFE_OBSTACLES) {
    const closestX = Math.max(box.minX, Math.min(nx, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(nz, box.maxZ));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < playerRadius * playerRadius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const overlap = playerRadius - dist;
        nx += (dx / dist) * overlap;
        nz += (dz / dist) * overlap;
      } else {
        // Inside box: push out along shallowest axis
        const penLeft = Math.abs(nx - box.minX);
        const penRight = Math.abs(box.maxX - nx);
        const penTop = Math.abs(nz - box.minZ);
        const penBottom = Math.abs(box.maxZ - nz);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) nx = box.minX - playerRadius;
        else if (minPen === penRight) nx = box.maxX + playerRadius;
        else if (minPen === penTop) nz = box.minZ - playerRadius;
        else nz = box.maxZ + playerRadius;
      }
    }
  }

  // Resolve against round & rectangular tables
  for (const table of CAFE_TABLES) {
    if (table.shape === 'rect' && table.size) {
      const halfW = table.size[0] / 2;
      const halfD = table.size[1] / 2;
      const minX = table.position[0] - halfW;
      const maxX = table.position[0] + halfW;
      const minZ = table.position[2] - halfD;
      const maxZ = table.position[2] + halfD;
      const closestX = Math.max(minX, Math.min(nx, maxX));
      const closestZ = Math.max(minZ, Math.min(nz, maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < playerRadius * playerRadius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = playerRadius - dist;
          nx += (dx / dist) * overlap;
          nz += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(nx - minX);
          const penRight = Math.abs(maxX - nx);
          const penTop = Math.abs(nz - minZ);
          const penBottom = Math.abs(maxZ - nz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) nx = minX - playerRadius;
          else if (minPen === penRight) nx = maxX + playerRadius;
          else if (minPen === penTop) nz = minZ - playerRadius;
          else nz = maxZ + playerRadius;
        }
      }
    } else {
      const dx = nx - table.position[0];
      const dz = nz - table.position[2];
      const minDist = table.radius + playerRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = minDist - dist;
        nx += (dx / dist) * overlap;
        nz += (dz / dist) * overlap;
      }
    }
  }

  nx = Math.max(CAFE_BOUNDS.minX, Math.min(CAFE_BOUNDS.maxX, nx));
  nz = Math.max(CAFE_BOUNDS.minZ, Math.min(CAFE_BOUNDS.maxZ, nz));

  return [nx, nz];
}
