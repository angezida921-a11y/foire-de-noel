import { WORLD_HEIGHT, WORLD_WIDTH } from '../parkWorld';

export const WORLD_3D_SCALE = 0.05;
export const WORLD_HALF_W = (WORLD_WIDTH * WORLD_3D_SCALE) / 2;
export const WORLD_HALF_H = (WORLD_HEIGHT * WORLD_3D_SCALE) / 2;

export interface Vec3Point {
  x: number;
  y: number;
  z: number;
}

export function to3D(x2d: number, y2d: number): { x: number; z: number } {
  return {
    x: (x2d - WORLD_WIDTH / 2) * WORLD_3D_SCALE,
    z: (y2d - WORLD_HEIGHT / 2) * WORLD_3D_SCALE,
  };
}

export function to2D(x3d: number, z3d: number): { x: number; y: number } {
  return {
    x: x3d / WORLD_3D_SCALE + WORLD_WIDTH / 2,
    y: z3d / WORLD_3D_SCALE + WORLD_HEIGHT / 2,
  };
}

export function groundHeightAt(x3d: number, z3d: number): number {
  const dx = Math.max(0, Math.abs(x3d) - (WORLD_HALF_W + 2));
  const dz = Math.max(0, Math.abs(z3d) - (WORLD_HALF_H + 2));
  const distOut = Math.hypot(dx, dz);
  if (distOut <= 0) return 0;
  const hill = Math.min(7.5, distOut * 0.16);
  const ripple = Math.sin(x3d * 0.14) * Math.cos(z3d * 0.14) * 0.6;
  return Math.max(0, hill + ripple * Math.min(1, distOut / 8));
}

export function clampScreenProjection(
  ndcX: number,
  ndcY: number,
  ndcZ: number,
  viewW: number,
  viewH: number,
): { x: number; y: number; visible: boolean } {
  if (ndcZ < -1 || ndcZ > 1) {
    return { x: -9999, y: -9999, visible: false };
  }
  const x = ((ndcX + 1) / 2) * viewW;
  const y = ((-ndcY + 1) / 2) * viewH;
  const visible = x >= -80 && x <= viewW + 80 && y >= -60 && y <= viewH + 60;
  return { x, y, visible };
}
