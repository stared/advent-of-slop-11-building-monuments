// Entry point: strict 480x270 integer-scaled pixel viewport, fixed-timestep loop,
// and pointer/keyboard interactions for "Monument of Piotr Migdał".

import { Framebuffer } from './framebuffer';
import { PixelHud } from './hud';
import { TIERS } from './monument';
import { TIME_ORDER } from './palette';
import type { TimeOfDay } from './palette';
import { World } from './world';

const CORE_W = 480;
const CORE_H = 270;
const FIXED_DT = 1 / 60;

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

// Minimal crisp full-viewport styling
const style = document.createElement('style');
style.textContent = `
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #141020;
    user-select: none;
    -webkit-user-select: none;
  }
  #app {
    width: 100%;
    height: 100%;
    position: relative;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
    image-rendering: crisp-edges;
    touch-action: none;
  }
`;
document.head.append(style);

const canvas = document.createElement('canvas');
app.append(canvas);
const ctx = canvas.getContext('2d', { alpha: false });
if (!ctx) throw new Error('Could not acquire 2D rendering context');

const fb = new Framebuffer(CORE_W, CORE_H);
const world = new World();
const hud = new PixelHud();

// Optional URL params for shareable presets (?tod=dusk&complete=1 or ?progress=1,1,0.55,0)
const params = new URLSearchParams(window.location.search);
const todParam = params.get('tod');
if (todParam === 'dawn' || todParam === 'day' || todParam === 'dusk' || todParam === 'night') {
  world.tod = todParam;
}
if (params.get('complete') === '1') {
  world.completeAll();
  world.celebrationBannerTimer = 0;
} else {
  const progParam = params.get('progress');
  if (progParam) {
    const parts = progParam.split(',').map((s) => Math.max(0, Math.min(1, Number(s) || 0)));
    if (parts.length === 4) {
      world.monument.tierProgress = [parts[0]!, parts[1]!, parts[2]!, parts[3]!];
      world.syncWorkersToActiveTier();
    }
  }
}

let scale = 2;
let dpr = 1;
let lastRenderOrigin = { cx: CORE_W / 2, groundY: Math.floor(CORE_H * 0.83) };

function resize(): void {
  dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
  const physW = Math.max(CORE_W, Math.round(window.innerWidth * dpr));
  const physH = Math.max(CORE_H, Math.round(window.innerHeight * dpr));

  // Principle 2: Whole-number integer scale; extra room reveals more of the world!
  scale = Math.max(1, Math.floor(Math.min(physW / CORE_W, physH / CORE_H)));
  const logicalW = Math.ceil(physW / scale);
  const logicalH = Math.ceil(physH / scale);

  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  canvas.style.width = `${(canvas.width / dpr).toFixed(2)}px`;
  canvas.style.height = `${(canvas.height / dpr).toFixed(2)}px`;

  fb.resize(logicalW, logicalH);
  ctx!.imageSmoothingEnabled = false;
}

resize();
window.addEventListener('resize', resize);

// Convert client coordinates into exact art-pixel coordinates on the framebuffer
function clientToArt(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const u = (clientX - rect.left) / Math.max(1, rect.width);
  const v = (clientY - rect.top) / Math.max(1, rect.height);
  return {
    x: Math.floor(u * fb.w),
    y: Math.floor(v * fb.h),
  };
}

// Pointer drag-to-pan & click interactions
let dragging = false;
let dragMoved = false;
let dragStartX = 0;
let dragStartCamX = 0;

canvas.addEventListener('pointerdown', (e) => {
  const pt = clientToArt(e.clientX, e.clientY);
  const hitBtn = hud.hitTest(pt.x, pt.y);
  if (hitBtn) {
    hud.handleButton(hitBtn, world);
    return;
  }
  dragging = true;
  dragMoved = false;
  dragStartX = e.clientX;
  dragStartCamX = world.targetCamX;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  const pt = clientToArt(e.clientX, e.clientY);
  hud.hoveredButtonId = hud.hitTest(pt.x, pt.y);

  if (dragging) {
    const dxArt = ((e.clientX - dragStartX) * dpr) / scale;
    if (Math.abs(dxArt) > 3) dragMoved = true;
    world.targetCamX = Math.max(-96, Math.min(96, dragStartCamX - dxArt));
    canvas.style.cursor = 'grabbing';
    return;
  }

  canvas.style.cursor = hud.hoveredButtonId ? 'pointer' : 'grab';
});

canvas.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  dragging = false;
  if (canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }
  if (!dragMoved) {
    const pt = clientToArt(e.clientX, e.clientY);
    handleWorldClick(pt.x, pt.y);
  }
  canvas.style.cursor = hud.hoveredButtonId ? 'pointer' : 'grab';
});

function handleWorldClick(ax: number, ay: number): void {
  const relX = ax - lastRenderOrigin.cx;
  const relY = ay - lastRenderOrigin.groundY; // negative = above ground

  // Check if user clicked inside one of the 4 Monument tiers
  for (let i = 0; i < TIERS.length; i++) {
    const t = TIERS[i]!;
    const yTop = -t.yTopOffset;
    const yBot = -t.yBottomOffset;
    if (Math.abs(relX) <= t.halfW + 16 && relY >= yTop && relY <= yBot) {
      world.interactTier(i, relX, relY);
      return;
    }
  }

  // Otherwise, clicking anywhere in the construction scene boosts active build or clears inspection
  if (!world.isComplete()) {
    world.boostBuild();
  } else {
    world.inspectedTier = null;
  }
}

// Keyboard controls
const keysHeld = new Set<string>();
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    keysHeld.add(e.key);
    return;
  }
  if (e.key === ' ' || e.key === 'b' || e.key === 'B') {
    e.preventDefault();
    world.boostBuild();
  } else if (e.key === 't' || e.key === 'T') {
    const idx = TIME_ORDER.indexOf(world.tod);
    world.tod = TIME_ORDER[(idx + 1) % TIME_ORDER.length] ?? 'day';
  } else if (e.key === 'c' || e.key === 'C') {
    world.completeAll();
  } else if (e.key === 'r' || e.key === 'R') {
    world.resetBuild();
  } else if (e.key >= '1' && e.key <= '4') {
    const idx = Number(e.key) - 1;
    world.inspectedTier = world.inspectedTier === idx ? null : idx;
    if ((world.monument.tierProgress[idx] ?? 0) >= 1) {
      world.interactTier(idx, 0, -TIERS[idx]!.yBottomOffset - 20);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keysHeld.delete(e.key);
});

// Fixed-timestep loop + crisp integer-scaled blit
let lastTime = performance.now();
let accumulator = 0;

function renderFrame(): void {
  lastRenderOrigin = world.render(fb);
  hud.layoutAndDraw(fb, world);
  const srcCanvas = fb.renderToCanvas(world.tod);
  ctx!.imageSmoothingEnabled = false;
  ctx!.drawImage(srcCanvas, 0, 0, fb.w * scale, fb.h * scale);
}

function tick(now: number): void {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  // Smooth arrow-key panning
  if (keysHeld.has('ArrowLeft')) world.targetCamX = Math.max(-96, world.targetCamX - 90 * dt);
  if (keysHeld.has('ArrowRight')) world.targetCamX = Math.min(96, world.targetCamX + 90 * dt);

  accumulator += dt;
  while (accumulator >= FIXED_DT) {
    world.step(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  renderFrame();
  requestAnimationFrame(tick);
}

// Inspection helper for visual QA / automated Mopan pixel-art checks
declare global {
  interface Window {
    __monument?: {
      setTimeOfDay: (tod: TimeOfDay) => void;
      completeAll: () => void;
      setProgress: (p: [number, number, number, number]) => void;
      setInspectedTier: (tier: number | null) => void;
      getStats: () => { logicalW: number; logicalH: number; scale: number; uniquePaletteIndices: number };
      renderNow: () => void;
    };
  }
}

window.__monument = {
  setTimeOfDay: (tod) => {
    world.tod = tod;
    renderFrame();
  },
  completeAll: () => {
    world.completeAll();
    world.celebrationBannerTimer = 0;
    renderFrame();
  },
  setProgress: (p) => {
    world.monument.tierProgress = p;
    renderFrame();
  },
  setInspectedTier: (tier) => {
    world.inspectedTier = tier;
    renderFrame();
  },
  getStats: () => {
    const seen = new Set<number>();
    for (let i = 0; i < fb.buf.length; i++) seen.add(fb.buf[i]!);
    return { logicalW: fb.w, logicalH: fb.h, scale, uniquePaletteIndices: seen.size };
  },
  renderNow: () => renderFrame(),
};

renderFrame();
requestAnimationFrame(tick);
