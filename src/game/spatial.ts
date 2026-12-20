export interface AabbRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * 64x64 Spatial Hash Grid (V7 §1.1) for O(1) broadphase collision lookups
 * across static school walls/furniture and dynamic actors.
 */
export class SpatialHashGrid<T extends AabbRect> {
  public readonly cellSize: number;
  private buckets = new Map<number, T[]>();

  constructor(cellSize = 64) {
    this.cellSize = Math.max(16, cellSize);
  }

  private hash(cx: number, cy: number): number {
    // World coordinates fit well inside signed 16-bit cell indices
    return ((cx & 0xffff) << 16) | (cy & 0xffff);
  }

  public clear() {
    this.buckets.clear();
  }

  public rebuild(items: readonly T[]) {
    this.buckets.clear();
    for (let i = 0; i < items.length; i++) {
      this.insert(items[i]);
    }
  }

  public insert(item: T) {
    const minX = Math.floor(item.x / this.cellSize);
    const maxX = Math.floor((item.x + item.w) / this.cellSize);
    const minY = Math.floor(item.y / this.cellSize);
    const maxY = Math.floor((item.y + item.h) / this.cellSize);
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        const key = this.hash(cx, cy);
        let list = this.buckets.get(key);
        if (!list) {
          list = [];
          this.buckets.set(key, list);
        }
        list.push(item);
      }
    }
  }

  public queryCircle(x: number, y: number, radius: number): T[] {
    return this.queryRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  public queryRect(rx: number, ry: number, rw: number, rh: number): T[] {
    const minX = Math.floor(rx / this.cellSize);
    const maxX = Math.floor((rx + rw) / this.cellSize);
    const minY = Math.floor(ry / this.cellSize);
    const maxY = Math.floor((ry + rh) / this.cellSize);
    const seen = new Set<T>();
    const results: T[] = [];
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        const list = this.buckets.get(this.hash(cx, cy));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (!seen.has(item)) {
            seen.add(item);
            results.push(item);
          }
        }
      }
    }
    return results;
  }

  public get cellCount(): number {
    return this.buckets.size;
  }
}
