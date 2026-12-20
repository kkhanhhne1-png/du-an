import type { Vec2, WallRect } from './types';

function raySegmentIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  maxRange: number,
): number {
  const sx = bx - ax;
  const sy = by - ay;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-7) return maxRange;
  const qpx = ax - ox;
  const qpy = ay - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  if (t < 0 || t > maxRange) return maxRange;
  const u = (qpx * dy - qpy * dx) / denom;
  if (u < 0 || u > 1) return maxRange;
  return t;
}

/**
 * V7 §3.2: Raymarched 2D Vision Cone.
 * Casts visibility rays within the player's flashlight cone against opaque school walls/pillars/bookshelves.
 */
export function computeVisibilityPolygon(
  originX: number,
  originY: number,
  aimAngle: number,
  range: number,
  walls: WallRect[],
  fovHalfRad = Math.PI * 0.34,
  rayCount = 54,
): Vec2[] {
  const pad = range + 20;
  const minX = originX - pad;
  const maxX = originX + pad;
  const minY = originY - pad;
  const maxY = originY + pad;

  const segments: Array<[number, number, number, number]> = [];
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    // Desks are waist-high so flashlight beams pass over them; solid walls/pillars/bookshelves/gates cast hard shadows
    if (w.kind === 'desk') continue;
    if (w.x + w.w < minX || w.x > maxX || w.y + w.h < minY || w.y > maxY) continue;
    const x1 = w.x;
    const y1 = w.y;
    const x2 = w.x + w.w;
    const y2 = w.y + w.h;
    segments.push([x1, y1, x2, y1], [x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1]);
  }

  const pts: Vec2[] = [{ x: originX, y: originY }];
  const startAngle = aimAngle - fovHalfRad;
  const step = (fovHalfRad * 2) / rayCount;

  for (let i = 0; i <= rayCount; i++) {
    const a = startAngle + i * step;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let bestT = range;
    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      const t = raySegmentIntersect(originX, originY, dx, dy, seg[0], seg[1], seg[2], seg[3], bestT);
      if (t < bestT) bestT = t;
    }
    pts.push({
      x: originX + dx * bestT,
      y: originY + dy * bestT,
    });
  }

  return pts;
}
