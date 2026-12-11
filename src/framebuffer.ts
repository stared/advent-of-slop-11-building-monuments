// Strict indexed-palette pixel framebuffer.
// Every pixel holds a palette index 0..47, guaranteeing zero mixels and zero off-palette colors.

import { CYAN_LIGHT_STEP1, PALETTE_LUT, WARM_LIGHT_STEP1, WARM_LIGHT_STEP2 } from './palette';
import type { TimeOfDay } from './palette';

export interface Sprite {
  readonly w: number;
  readonly h: number;
  // -1 means transparent; 0..47 are palette indices
  readonly pixels: Int8Array;
}

export class Framebuffer {
  public w: number;
  public h: number;
  public buf: Uint8Array;
  private imageData: ImageData;
  private rgba32: Uint32Array;
  private offscreen: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h);
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = w;
    this.offscreen.height = h;
    const ctx = this.offscreen.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.offCtx = ctx;
    this.imageData = ctx.createImageData(w, h);
    this.rgba32 = new Uint32Array(this.imageData.data.buffer);
  }

  public resize(w: number, h: number): void {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h);
    this.offscreen.width = w;
    this.offscreen.height = h;
    this.imageData = this.offCtx.createImageData(w, h);
    this.rgba32 = new Uint32Array(this.imageData.data.buffer);
  }

  public clear(color: number): void {
    this.buf.fill(color);
  }

  public px(x: number, y: number, color: number): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.buf[iy * this.w + ix] = color;
  }

  public getPx(x: number, y: number): number {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return 0;
    return this.buf[iy * this.w + ix] ?? 0;
  }

  public rect(x: number, y: number, w: number, h: number, color: number): void {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.w, (x | 0) + (w | 0));
    const y1 = Math.min(this.h, (y | 0) + (h | 0));
    if (x0 >= x1 || y0 >= y1) return;
    for (let py = y0; py < y1; py++) {
      this.buf.fill(color, py * this.w + x0, py * this.w + x1);
    }
  }

  public rectOutline(x: number, y: number, w: number, h: number, color: number): void {
    const ix = x | 0;
    const iy = y | 0;
    const iw = w | 0;
    const ih = h | 0;
    if (iw <= 0 || ih <= 0) return;
    this.hline(ix, iy, iw, color);
    this.hline(ix, iy + ih - 1, iw, color);
    this.vline(ix, iy, ih, color);
    this.vline(ix + iw - 1, iy, ih, color);
  }

  // Selective outline box lit from top-left (Principle 4)
  public bevelBox(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: number,
    litEdge: number,
    shadeEdge: number,
  ): void {
    const ix = x | 0;
    const iy = y | 0;
    const iw = w | 0;
    const ih = h | 0;
    if (iw <= 0 || ih <= 0) return;
    this.rect(ix, iy, iw, ih, fill);
    this.hline(ix, iy, iw, litEdge);
    this.vline(ix, iy, ih, litEdge);
    this.hline(ix, iy + ih - 1, iw, shadeEdge);
    this.vline(ix + iw - 1, iy, ih, shadeEdge);
  }

  public hline(x: number, y: number, len: number, color: number): void {
    const iy = y | 0;
    if (iy < 0 || iy >= this.h) return;
    const x0 = Math.max(0, x | 0);
    const x1 = Math.min(this.w, (x | 0) + (len | 0));
    if (x0 >= x1) return;
    this.buf.fill(color, iy * this.w + x0, iy * this.w + x1);
  }

  public vline(x: number, y: number, len: number, color: number): void {
    const ix = x | 0;
    if (ix < 0 || ix >= this.w) return;
    const y0 = Math.max(0, y | 0);
    const y1 = Math.min(this.h, (y | 0) + (len | 0));
    for (let py = y0; py < y1; py++) {
      this.buf[py * this.w + ix] = color;
    }
  }

  // Integer Bresenham line
  public line(x0: number, y0: number, x1: number, y1: number, color: number): void {
    let ix0 = x0 | 0;
    let iy0 = y0 | 0;
    const ix1 = x1 | 0;
    const iy1 = y1 | 0;
    const dx = Math.abs(ix1 - ix0);
    const dy = -Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(ix0, iy0, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        ix0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  public circle(cx: number, cy: number, r: number, color: number): void {
    const icx = cx | 0;
    const icy = cy | 0;
    const ir = r | 0;
    const r2 = ir * ir;
    const y0 = Math.max(0, icy - ir);
    const y1 = Math.min(this.h - 1, icy + ir);
    for (let py = y0; py <= y1; py++) {
      const dy = py - icy;
      const dxMax = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
      const x0 = Math.max(0, icx - dxMax);
      const x1 = Math.min(this.w - 1, icx + dxMax);
      if (x0 <= x1) {
        this.buf.fill(color, py * this.w + x0, py * this.w + x1 + 1);
      }
    }
  }

  // World-locked 2x2 Bayer checkerboard transition band (Principle 3: never crawls with camera)
  public ditherBand(
    yStart: number,
    height: number,
    colorA: number,
    colorB: number,
    worldOffsetX: number,
  ): void {
    const y0 = Math.max(0, yStart | 0);
    const y1 = Math.min(this.h, (yStart | 0) + (height | 0));
    const ox = worldOffsetX | 0;
    for (let py = y0; py < y1; py++) {
      const row = py * this.w;
      const parityY = py & 1;
      for (let px = 0; px < this.w; px++) {
        const useB = ((px + ox) & 1) === parityY;
        this.buf[row + px] = useB ? colorB : colorA;
      }
    }
  }

  // Stepped flat-ring warm lantern illumination (Principle 4: 2 discrete rings, strictly in-palette)
  public warmLightRings(cx: number, cy: number, rInner: number, rOuter: number): void {
    const icx = cx | 0;
    const icy = cy | 0;
    const rIn2 = rInner * rInner;
    const rOut2 = rOuter * rOuter;
    const y0 = Math.max(0, icy - rOuter);
    const y1 = Math.min(this.h - 1, icy + rOuter);
    const x0 = Math.max(0, icx - rOuter);
    const x1 = Math.min(this.w - 1, icx + rOuter);
    for (let py = y0; py <= y1; py++) {
      const dy = py - icy;
      const dy2 = dy * dy;
      const row = py * this.w;
      for (let px = x0; px <= x1; px++) {
        const dx = px - icx;
        const d2 = dx * dx + dy2;
        if (d2 <= rIn2) {
          const cur = this.buf[row + px] ?? 0;
          this.buf[row + px] = WARM_LIGHT_STEP2[cur] ?? cur;
        } else if (d2 <= rOut2) {
          const cur = this.buf[row + px] ?? 0;
          this.buf[row + px] = WARM_LIGHT_STEP1[cur] ?? cur;
        }
      }
    }
  }

  public cyanLightRing(cx: number, cy: number, r: number): void {
    const icx = cx | 0;
    const icy = cy | 0;
    const r2 = r * r;
    const y0 = Math.max(0, icy - r);
    const y1 = Math.min(this.h - 1, icy + r);
    const x0 = Math.max(0, icx - r);
    const x1 = Math.min(this.w - 1, icx + r);
    for (let py = y0; py <= y1; py++) {
      const dy = py - icy;
      const dy2 = dy * dy;
      const row = py * this.w;
      for (let px = x0; px <= x1; px++) {
        const dx = px - icx;
        if (dx * dx + dy2 <= r2) {
          const cur = this.buf[row + px] ?? 0;
          this.buf[row + px] = CYAN_LIGHT_STEP1[cur] ?? cur;
        }
      }
    }
  }

  public blit(
    sprite: Sprite,
    x: number,
    y: number,
    flipX = false,
    remap?: Record<number, number>,
  ): void {
    const ix = x | 0;
    const iy = y | 0;
    const sw = sprite.w;
    const sh = sprite.h;
    const pixels = sprite.pixels;
    for (let sy = 0; sy < sh; sy++) {
      const dy = iy + sy;
      if (dy < 0 || dy >= this.h) continue;
      const dstRow = dy * this.w;
      const srcRow = sy * sw;
      for (let sx = 0; sx < sw; sx++) {
        const dx = ix + (flipX ? sw - 1 - sx : sx);
        if (dx < 0 || dx >= this.w) continue;
        let col = pixels[srcRow + sx] ?? -1;
        if (col < 0) continue;
        if (remap) {
          const mapped = remap[col];
          if (mapped !== undefined) col = mapped;
        }
        this.buf[dstRow + dx] = col;
      }
    }
  }

  // Blit sprite clipped to a vertical world band (used for brick-by-brick tier reveal)
  public blitClipY(sprite: Sprite, x: number, y: number, minY: number, maxY: number): void {
    const ix = x | 0;
    const iy = y | 0;
    const sw = sprite.w;
    const sh = sprite.h;
    const pixels = sprite.pixels;
    for (let sy = 0; sy < sh; sy++) {
      const dy = iy + sy;
      if (dy < minY || dy > maxY || dy < 0 || dy >= this.h) continue;
      const dstRow = dy * this.w;
      const srcRow = sy * sw;
      for (let sx = 0; sx < sw; sx++) {
        const dx = ix + sx;
        if (dx < 0 || dx >= this.w) continue;
        const col = pixels[srcRow + sx] ?? -1;
        if (col >= 0) this.buf[dstRow + dx] = col;
      }
    }
  }

  // Resolve indexed framebuffer through the active 48-color LUT and return offscreen canvas
  public renderToCanvas(tod: TimeOfDay): HTMLCanvasElement {
    const lut = PALETTE_LUT[tod];
    const len = this.buf.length;
    const out = this.rgba32;
    const src = this.buf;
    for (let i = 0; i < len; i++) {
      out[i] = lut[src[i] ?? 0] ?? 0xff000000;
    }
    this.offCtx.putImageData(this.imageData, 0, 0);
    return this.offscreen;
  }
}

// Helper to parse readable ASCII art into a crisp indexed Sprite
export function makeSprite(rows: readonly string[], legend: Record<string, number>): Sprite {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const pixels = new Int8Array(w * h);
  pixels.fill(-1);
  for (let y = 0; y < h; y++) {
    const row = rows[y] ?? '';
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch && ch !== '.' && ch !== ' ') {
        const col = legend[ch];
        if (col !== undefined) {
          pixels[y * w + x] = col;
        }
      }
    }
  }
  return { w, h, pixels };
}
