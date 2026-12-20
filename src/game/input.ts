export interface ViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  canvasWidth: number;
  canvasHeight: number;
}

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 760;

export class InputManager {
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private buffered = new Map<string, number>();
  public mouseHeld = false;
  public mouseJustPressed = false;
  public rightMouseJustPressed = false;
  public clientX = 640;
  public clientY = 380;
  public worldX = 1600;
  public worldY = 2000;
  public cameraX = 960;
  public cameraY = 1640;
  public worldMaxW = 3200;
  public worldMaxH = 2400;

  private canvas: HTMLCanvasElement | null = null;
  private transform: ViewportTransform = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    canvasWidth: ARENA_WIDTH,
    canvasHeight: ARENA_HEIGHT,
  };

  private onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
  private onKeyUpBound = (e: KeyboardEvent) => this.handleKeyUp(e);
  private onBlurBound = () => this.clearAll();
  private onVisBound = () => {
    if (document.hidden) this.clearAll();
  };
  private onMouseMoveBound = (e: MouseEvent) => this.handleMouseMove(e);
  private onMouseDownBound = (e: MouseEvent) => this.handleMouseDown(e);
  private onMouseUpBound = (e: MouseEvent) => this.handleMouseUp(e);
  private onContextMenuBound = (e: MouseEvent) => {
    if (document.body.dataset.state === 'playing') {
      e.preventDefault();
    }
  };

  public attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    document.addEventListener('visibilitychange', this.onVisBound);
    canvas.addEventListener('mousemove', this.onMouseMoveBound);
    canvas.addEventListener('mousedown', this.onMouseDownBound);
    canvas.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
  }

  public detach() {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('visibilitychange', this.onVisBound);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.onMouseMoveBound);
      this.canvas.removeEventListener('mousedown', this.onMouseDownBound);
      this.canvas.removeEventListener('contextmenu', this.onContextMenuBound);
    }
    window.removeEventListener('mouseup', this.onMouseUpBound);
    this.canvas = null;
  }

  public setTransform(t: ViewportTransform) {
    this.transform = t;
    this.updateWorldPointer();
  }

  public setCamera(cx: number, cy: number, maxW = 3200, maxH = 2400) {
    this.cameraX = cx;
    this.cameraY = cy;
    this.worldMaxW = maxW;
    this.worldMaxH = maxH;
    this.updateWorldPointer();
  }

  public getTransform(): ViewportTransform {
    return this.transform;
  }

  public clearAll() {
    this.held.clear();
    this.justPressed.clear();
    this.buffered.clear();
    this.mouseHeld = false;
    this.mouseJustPressed = false;
    this.rightMouseJustPressed = false;
  }

  private normalizeCode(e: KeyboardEvent): string {
    return e.code;
  }

  private handleKeyDown(e: KeyboardEvent) {
    const code = this.normalizeCode(e);
    if (
      code === 'Space' ||
      code === 'Tab' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      if (document.body.dataset.state === 'playing') {
        e.preventDefault();
      }
    }
    if (!this.held.has(code)) {
      this.justPressed.add(code);
      this.buffered.set(code, 0.12);
    }
    this.held.add(code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.held.delete(this.normalizeCode(e));
  }

  private handleMouseMove(e: MouseEvent) {
    this.clientX = e.clientX;
    this.clientY = e.clientY;
    this.updateWorldPointer();
  }

  private handleMouseDown(e: MouseEvent) {
    this.clientX = e.clientX;
    this.clientY = e.clientY;
    this.updateWorldPointer();
    if (e.button === 2) {
      e.preventDefault();
      this.rightMouseJustPressed = true;
      this.buffered.set('M2', 0.12);
      return;
    }
    if (e.button !== 0) return;
    if (!this.mouseHeld) {
      this.mouseJustPressed = true;
      this.buffered.set('M1', 0.12);
    }
    this.mouseHeld = true;
  }

  private handleMouseUp(e: MouseEvent) {
    if (e.button === 0) {
      this.mouseHeld = false;
    }
  }

  public updateWorldPointer() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = this.clientX - rect.left;
    const cy = this.clientY - rect.top;
    const localX = (cx - this.transform.offsetX) / this.transform.scale;
    const localY = (cy - this.transform.offsetY) / this.transform.scale;
    this.worldX = Math.max(0, Math.min(this.worldMaxW, this.cameraX + localX));
    this.worldY = Math.max(0, Math.min(this.worldMaxH, this.cameraY + localY));
  }

  public isHeld(code: string): boolean {
    return this.held.has(code);
  }

  public consumeJustPressed(code: string): boolean {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      this.buffered.delete(code);
      return true;
    }
    if ((this.buffered.get(code) ?? 0) > 0) {
      this.buffered.delete(code);
      return true;
    }
    return false;
  }

  public consumeMouseJustPressed(): boolean {
    if (this.mouseJustPressed) {
      this.mouseJustPressed = false;
      this.buffered.delete('M1');
      return true;
    }
    if ((this.buffered.get('M1') ?? 0) > 0) {
      this.buffered.delete('M1');
      return true;
    }
    return false;
  }

  public consumeRightMouseJustPressed(): boolean {
    if (this.rightMouseJustPressed) {
      this.rightMouseJustPressed = false;
      this.buffered.delete('M2');
      return true;
    }
    if ((this.buffered.get('M2') ?? 0) > 0) {
      this.buffered.delete('M2');
      return true;
    }
    return false;
  }

  public tick(dt: number) {
    this.justPressed.clear();
    this.mouseJustPressed = false;
    this.rightMouseJustPressed = false;
    for (const [k, t] of this.buffered.entries()) {
      if (t - dt <= 0) {
        this.buffered.delete(k);
      } else {
        this.buffered.set(k, t - dt);
      }
    }
  }
}
