/**
 * High-frequency mutable refs shared between the 3D render loop, input handlers,
 * network sync, and Web Audio spatial engine without triggering React re-renders.
 */
export interface RemoteTarget {
  pos: [number, number, number];
  rotY: number;
  isMoving: boolean;
}

export interface WalkTarget {
  x: number;
  z: number;
  seatId?: string;
  openDrinkOnArrival?: boolean;
  createdAt: number;
}

export const runtimeRefs = {
  localPos: [0, 0, 4.9] as [number, number, number],
  localRotY: Math.PI,
  localIsMoving: false,
  cameraYaw: 0, // horizontal orbit angle so WASD moves relative to camera view
  cameraForward: [0, 0, -1] as [number, number, number],
  cameraUp: [0, 1, 0] as [number, number, number],
  remoteTargets: {} as Record<string, RemoteTarget>,
  remoteLivePos: {} as Record<string, [number, number, number]>,
  walkTarget: null as WalkTarget | null,
  joystickInput: { x: 0, y: 0 },
  keys: {} as Record<string, boolean>,
};
