// Multi-tier "Monument of Piotr Migdał" architectural renderer & living tier mechanisms.
// Lit strictly from top-left, zero pillow shading, 100% indexed 48-color palette.

import type { Framebuffer } from './framebuffer';
import { C } from './palette';
import type { TimeOfDay } from './palette';
import { AGENT_DRONE, CARGO_SPRITES, DANCER_FRAMES } from './sprites';

export interface TierSpec {
  readonly id: number;
  readonly numeral: string;
  readonly name: string;
  readonly subtitle: string;
  readonly yBottomOffset: number; // pixels above groundY
  readonly yTopOffset: number;    // pixels above groundY
  readonly halfW: number;
}

export const TIERS: readonly TierSpec[] = [
  {
    id: 0,
    numeral: 'I',
    name: 'WARSAW & PHYSICS BASE',
    subtitle: 'SANDSTONE PLINTH, BRICK ARCHES & WAVE CREST',
    yBottomOffset: 0,
    yTopOffset: 48,
    halfW: 86,
  },
  {
    id: 1,
    numeral: 'II',
    name: 'QUANTUM PHOTONS HALL',
    subtitle: 'BEAM SPLITTERS, MIRRORS & INTERFERENCE',
    yBottomOffset: 48,
    yTopOffset: 94,
    halfW: 70,
  },
  {
    id: 2,
    numeral: 'III',
    name: 'AI & AGENTS SPIRE',
    subtitle: 'LIVE LOSS CURVE, NEURAL ARCH & DRONES',
    yBottomOffset: 94,
    yTopOffset: 140,
    halfW: 54,
  },
  {
    id: 3,
    numeral: 'IV',
    name: 'SAUNA & BALFOLK SUMMIT',
    subtitle: 'BIRCH POND, TIMBER SAUNA & DANCE TERRACE',
    yBottomOffset: 140,
    yTopOffset: 192,
    halfW: 56,
  },
] as const;

export interface MonumentState {
  // Progress 0..1 per tier
  tierProgress: [number, number, number, number];
  // Interactive tier effects
  phaseFlip: boolean;        // Tier II phase crystal toggle
  photonBoost: number;       // Extra photon burst timer
  epochPhase: number;        // Tier III live loss-curve cycle (0..1)
  saunaSteamBoost: number;   // Tier IV steam surge timer
  danceBoost: number;        // Tier IV lively spin timer
  plazaRipple: number;       // Tier I wave ripple timer
  craneLiftPhase: number;    // Crane hook animation (0..1)
  time: number;              // Global simulation seconds
}

// Helper: draw stone masonry course with staggered ashlar joints & top-left highlight
function drawStoneWall(
  fb: Framebuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  minY: number,
  courseH = 6,
): void {
  const yStart = Math.max(y, minY);
  const yEnd = y + h;
  if (yStart >= yEnd) return;

  fb.rect(x, yStart, w, yEnd - yStart, C.STONE_MID);
  // Left sunlit face & right shadow edge
  fb.vline(x, yStart, yEnd - yStart, C.STONE_LIT);
  fb.vline(x + 1, yStart, yEnd - yStart, C.STONE_LIT);
  fb.vline(x + w - 2, yStart, yEnd - yStart, C.STONE_SHADE);
  fb.vline(x + w - 1, yStart, yEnd - yStart, C.STONE_DARK);

  // Horizontal mortar courses & staggered vertical joints
  let rowIdx = 0;
  for (let cy = y; cy < yEnd; cy += courseH) {
    if (cy >= minY && cy > y) {
      fb.hline(x + 1, cy, w - 2, C.STONE_SHADE);
      if (cy + 1 < yEnd) fb.hline(x + 2, cy + 1, w - 4, C.STONE_LIT);
    }
    const offset = (rowIdx & 1) * 7;
    for (let bx = x + 6 + offset; bx < x + w - 4; bx += 14) {
      const jy0 = Math.max(cy, minY);
      const jy1 = Math.min(cy + courseH, yEnd);
      if (jy0 < jy1) {
        fb.vline(bx, jy0, jy1 - jy0, C.STONE_SHADE);
      }
    }
    rowIdx++;
  }
}

// Helper: clipped rect respecting brick-by-brick construction top line
function clipRect(
  fb: Framebuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  col: number,
  minY: number,
): void {
  const y0 = Math.max(y, minY);
  const y1 = y + h;
  if (y0 >= y1) return;
  fb.rect(x, y0, w, y1 - y0, col);
}

// Compute exact construction reveal top Y for a tier (with masonry step-in-progress!)
export function getTierBuildTopY(groundY: number, tier: TierSpec, progress: number): number {
  const yBot = groundY - tier.yBottomOffset;
  const yTop = groundY - tier.yTopOffset;
  if (progress >= 1) return yTop;
  if (progress <= 0) return yBot;
  return Math.floor(yBot - (yBot - yTop) * progress);
}

// =========================================================================
// TIER I: WARSAW & PHYSICS BASE
// =========================================================================
function drawTier1(
  fb: Framebuffer,
  cx: number,
  groundY: number,
  progress: number,
  state: MonumentState,
  tod: TimeOfDay,
): void {
  if (progress <= 0) return;
  const spec = TIERS[0]!;
  const minY = getTierBuildTopY(groundY, spec, progress);
  const yBot = groundY;
  const yTop = groundY - spec.yTopOffset; // groundY - 48

  // Stepped sandstone foundation plinth
  clipRect(fb, cx - 88, yBot - 5, 176, 5, C.STONE_SHADE, minY);
  clipRect(fb, cx - 88, yBot - 5, 174, 1, C.STONE_HIGH, minY);
  clipRect(fb, cx - 84, yBot - 10, 168, 5, C.STONE_MID, minY);
  clipRect(fb, cx - 84, yBot - 10, 166, 1, C.STONE_HIGH, minY);
  clipRect(fb, cx + 82, yBot - 10, 2, 5, C.STONE_DARK, minY);

  // Main sandstone wall body
  drawStoneWall(fb, cx - 76, yTop + 6, 152, 32, minY, 6);

  // Warsaw brick corner pilasters (left & right)
  for (const side of [-1, 1]) {
    const px = side < 0 ? cx - 76 : cx + 62;
    clipRect(fb, px, yTop + 6, 14, 32, C.BRICK_MID, minY);
    clipRect(fb, px, yTop + 6, 3, 32, C.BRICK_LIT, minY);
    clipRect(fb, px + 12, yTop + 6, 2, 32, C.BRICK_DARK, minY);
    // Horizontal brick course accents
    for (let by = yTop + 9; by < yBot - 10; by += 4) {
      if (by >= minY) {
        fb.hline(px + 1, by, 12, C.BRICK_DARK);
      }
    }
    // Stone pilaster cap & base
    clipRect(fb, px - 1, yTop + 6, 16, 3, C.STONE_HIGH, minY);
    clipRect(fb, px - 1, yBot - 13, 16, 3, C.STONE_LIT, minY);
  }

  // Central grand arched portal
  const archX = cx - 14;
  const archY = yBot - 32;
  clipRect(fb, archX - 2, archY - 2, 32, 24, C.STONE_SHADE, minY);
  clipRect(fb, archX - 2, archY - 2, 30, 1, C.STONE_HIGH, minY);
  // Dark interior doorway
  clipRect(fb, archX + 2, archY + 3, 24, 19, C.INK_DEEP, minY);
  clipRect(fb, archX + 5, archY + 1, 18, 3, C.INK_DEEP, minY);
  // Warm archway keystone & brick voussoirs
  if (archY >= minY) {
    fb.hline(archX + 4, archY, 20, C.BRICK_LIT);
    fb.rect(cx - 2, archY - 2, 4, 4, C.STONE_HIGH);
  }
  // Wooden double portal doors with brass studs
  clipRect(fb, archX + 4, archY + 7, 20, 15, C.WOOD_DARK, minY);
  clipRect(fb, archX + 5, archY + 8, 8, 14, C.WOOD_SHADE, minY);
  clipRect(fb, archX + 15, archY + 8, 8, 14, C.WOOD_SHADE, minY);
  if (archY + 14 >= minY) {
    fb.px(archX + 11, archY + 14, C.BRASS_LIT);
    fb.px(archX + 16, archY + 14, C.BRASS_LIT);
  }
  // Hanging entry lantern inside portal arch
  if (archY + 4 >= minY) {
    fb.vline(cx, archY + 1, 3, C.BRASS_DARK);
    fb.rect(cx - 1, archY + 4, 3, 3, C.LANTERN_GLOW);
    fb.px(cx, archY + 5, C.LANTERN_CORE);
  }

  // Central grand steps descending onto plaza
  clipRect(fb, cx - 18, yBot - 10, 36, 2, C.STONE_HIGH, minY);
  clipRect(fb, cx - 22, yBot - 7, 44, 2, C.STONE_LIT, minY);
  clipRect(fb, cx - 26, yBot - 4, 52, 4, C.STONE_MID, minY);
  clipRect(fb, cx - 26, yBot - 4, 52, 1, C.STONE_HIGH, minY);

  // Left carved relief niche: Quantum Wavefunction ψ & wave crest
  const lx = cx - 54;
  const ly = yTop + 14;
  clipRect(fb, lx, ly, 28, 18, C.STONE_DARK, minY);
  clipRect(fb, lx + 1, ly + 1, 26, 16, C.INK_SLATE, minY);
  clipRect(fb, lx, ly + 17, 28, 1, C.STONE_HIGH, minY);
  // Carved glowing wave curve inside left niche
  for (let wx = 0; wx < 22; wx++) {
    const ripple = state.plazaRipple > 0 ? Math.sin(wx * 0.55 - state.time * 12) : Math.sin(wx * 0.45 + state.time * 1.4);
    const wy = ly + 9 + Math.round(ripple * 4);
    if (wy >= minY && wy > ly + 1 && wy < ly + 16) {
      const waveCol = state.plazaRipple > 0 || tod === 'night' ? C.PHOTON_AQUA : C.STONE_HIGH;
      fb.px(lx + 3 + wx, wy, waveCol);
      if (wx % 2 === 0 && wy + 1 < ly + 16) fb.px(lx + 3 + wx, wy + 1, C.STONE_MID);
    }
  }

  // Right carved relief niche: Warsaw Old Town skyline & Vistula wave crest
  const rx = cx + 26;
  clipRect(fb, rx, ly, 28, 18, C.STONE_DARK, minY);
  clipRect(fb, rx + 1, ly + 1, 26, 16, C.INK_SLATE, minY);
  clipRect(fb, rx, ly + 17, 28, 1, C.STONE_HIGH, minY);
  // Tiny carved Warsaw gables & spire in sandstone relief
  if (ly + 14 >= minY) {
    // 3 little Old Town facades + central spire
    clipRect(fb, rx + 4, ly + 8, 5, 6, C.BRICK_LIT, minY);
    clipRect(fb, rx + 11, ly + 4, 6, 10, C.STONE_HIGH, minY);
    clipRect(fb, rx + 13, ly + 2, 2, 3, C.BRASS_LIT, minY);
    clipRect(fb, rx + 19, ly + 7, 5, 7, C.BRICK_MID, minY);
    // Vistula river ribbon below
    for (let vx = 3; vx < 25; vx++) {
      const vy = ly + 14 + ((vx + Math.floor(state.time * 3)) % 4 < 2 ? 0 : 1);
      if (vy >= minY && vy < ly + 16) fb.px(rx + vx, vy, C.PHOTON_CYAN);
    }
  }

  // Overhanging Sandstone Cornice (yTop .. yTop + 6)
  clipRect(fb, cx - 80, yTop, 160, 6, C.STONE_LIT, minY);
  clipRect(fb, cx - 80, yTop, 160, 2, C.STONE_HIGH, minY);
  clipRect(fb, cx - 78, yTop + 5, 156, 2, C.STONE_DARK, minY);
  // Dentil molding blocks along cornice
  if (yTop + 3 >= minY) {
    for (let dx = cx - 76; dx < cx + 76; dx += 6) {
      fb.rect(dx, yTop + 3, 3, 2, C.STONE_SHADE);
    }
  }
  // Corner stone pedestals & small brass-topped obelisk finials on Tier I ledge
  if (progress >= 0.96) {
    for (const fx of [cx - 77, cx + 72]) {
      fb.bevelBox(fx, yTop - 6, 5, 6, C.STONE_MID, C.STONE_HIGH, C.STONE_DARK);
      fb.rect(fx + 1, yTop - 9, 3, 3, C.BRASS_MID);
      fb.px(fx + 1, yTop - 9, C.BRASS_LIT);
      fb.px(fx + 2, yTop - 10, C.LANTERN_GLOW);
    }
  }
}

// =========================================================================
// TIER II: QUANTUM PHOTONS OPTICS HALL
// =========================================================================
function drawTier2(
  fb: Framebuffer,
  cx: number,
  groundY: number,
  progress: number,
  state: MonumentState,
): void {
  if (progress <= 0) return;
  const spec = TIERS[1]!;
  const minY = getTierBuildTopY(groundY, spec, progress);
  const yBot = groundY - spec.yBottomOffset; // groundY - 48
  const yTop = groundY - spec.yTopOffset;    // groundY - 94

  // Outer stone & brass colonnade shell
  drawStoneWall(fb, cx - 70, yTop + 6, 140, 40, minY, 6);

  // Brass corner columns with rivets
  for (const bx of [cx - 68, cx + 62]) {
    clipRect(fb, bx, yTop + 6, 6, 40, C.BRASS_MID, minY);
    clipRect(fb, bx, yTop + 6, 2, 40, C.BRASS_LIT, minY);
    clipRect(fb, bx + 5, yTop + 6, 1, 40, C.BRASS_DARK, minY);
  }

  // Panoramic Optical Lab Window (recessed dark chamber)
  const ox = cx - 56;
  const oy = yTop + 10;
  const ow = 112;
  const oh = 30;
  clipRect(fb, ox - 2, oy - 2, ow + 4, oh + 4, C.BRASS_DARK, minY);
  clipRect(fb, ox - 2, oy - 2, ow + 4, 1, C.BRASS_LIT, minY);
  clipRect(fb, ox, oy, ow, oh, C.INK_DEEP, minY);

  // Subtle quantum optical table grid dots inside chamber
  for (let gx = ox + 8; gx < ox + ow - 4; gx += 8) {
    for (let gy = oy + 6; gy < oy + oh - 3; gy += 6) {
      if (gy >= minY) fb.px(gx, gy, C.INK_PLUM);
    }
  }

  // Optical table coordinates inside chamber
  const beamYLow = oy + 21;
  const beamYHigh = oy + 9;
  const emitX = ox + 7;
  const bs1X = ox + 31;
  const bs2X = ox + 79;
  const detX = ox + 101;
  const phaseX = ox + 55;

  // Optical components (drawn when construction reaches them)
  // 1. Brass Laser Emitter (left)
  clipRect(fb, emitX - 4, beamYLow - 3, 7, 7, C.BRASS_MID, minY);
  clipRect(fb, emitX - 4, beamYLow - 3, 7, 2, C.BRASS_LIT, minY);
  clipRect(fb, emitX + 2, beamYLow - 1, 2, 3, C.PHOTON_CORE, minY);

  // 2. 50/50 Beam Splitter #1 at (bs1X, beamYLow) — '/' diagonal cyan glass
  for (let i = -3; i <= 3; i++) {
    const py = beamYLow - i;
    if (py >= minY) {
      fb.px(bs1X + i, py, C.PHOTON_AQUA);
      fb.px(bs1X + i + 1, py, C.WATER_MID);
    }
  }

  // 3. Top-left 45° Brass Mirror at (bs1X, beamYHigh) — '/'
  for (let i = -3; i <= 3; i++) {
    const py = beamYHigh - i;
    if (py >= minY) {
      fb.px(bs1X + i, py, C.BRASS_LIT);
      fb.px(bs1X + i - 1, py, C.BRASS_DARK);
    }
  }

  // 4. Phase Shifter Crystal on upper arm at (phaseX, beamYHigh)
  const phaseCol = state.phaseFlip ? C.AI_ROSE : C.PHOTON_CYAN;
  const phaseHi = state.phaseFlip ? C.AI_SPARK : C.PHOTON_CORE;
  clipRect(fb, phaseX - 3, beamYHigh - 3, 7, 7, phaseCol, minY);
  clipRect(fb, phaseX - 2, beamYHigh - 2, 3, 3, phaseHi, minY);

  // 5. Bottom-right 45° Brass Mirror at (bs2X, beamYLow) — '/'
  for (let i = -3; i <= 3; i++) {
    const py = beamYLow - i;
    if (py >= minY) {
      fb.px(bs2X + i, py, C.BRASS_LIT);
      fb.px(bs2X + i + 1, py, C.BRASS_DARK);
    }
  }

  // 6. 50/50 Beam Splitter #2 at (bs2X, beamYHigh) — '\' recombining interferometer
  for (let i = -3; i <= 3; i++) {
    const py = beamYHigh + i;
    if (py >= minY) {
      fb.px(bs2X + i, py, C.PHOTON_AQUA);
      fb.px(bs2X + i + 1, py, C.WATER_MID);
    }
  }

  // 7. Brass Detector Dome (right, upper constructive output & lower dark/flipped output)
  clipRect(fb, detX - 2, beamYHigh - 3, 6, 7, C.BRASS_MID, minY);
  clipRect(fb, detX - 2, beamYHigh - 3, 2, 7, C.BRASS_LIT, minY);
  clipRect(fb, detX - 2, beamYLow - 3, 6, 7, C.BRASS_DARK, minY);

  // Live Quantum Photon Beams & Discrete Wave-Packets (once Tier II is complete!)
  if (progress >= 1) {
    // Faint steady coherent beam lines (strictly in-palette: WATER_MID)
    fb.hline(emitX + 4, beamYLow, bs1X - emitX - 4, C.WATER_MID);
    fb.vline(bs1X, beamYHigh, beamYLow - beamYHigh, C.WATER_MID);
    fb.hline(bs1X, beamYHigh, bs2X - bs1X, state.phaseFlip ? C.AI_PLUM : C.WATER_MID);
    fb.hline(bs1X, beamYLow, bs2X - bs1X, C.WATER_MID);
    fb.vline(bs2X, beamYHigh, beamYLow - beamYHigh, C.WATER_MID);
    // Constructive interference output (switches port when phaseFlip is toggled!)
    const outY = state.phaseFlip ? beamYLow : beamYHigh;
    fb.hline(bs2X + 2, outY, detX - bs2X - 4, state.phaseFlip ? C.AI_ROSE : C.PHOTON_CYAN);

    // Animated discrete photon pulses traveling through BOTH arms in superposition!
    const pulseCount = state.photonBoost > 0 ? 4 : 2;
    const speed = state.photonBoost > 0 ? 0.65 : 0.36;
    const totalLen = (bs1X - emitX) + (beamYLow - beamYHigh) + (bs2X - bs1X) + (detX - bs2X);

    for (let p = 0; p < pulseCount; p++) {
      const t = (state.time * speed + p / pulseCount) % 1;
      const dist = Math.floor(t * totalLen);
      const seg1 = bs1X - emitX;
      const segV = beamYLow - beamYHigh;
      const segH = bs2X - bs1X;

      if (dist < seg1) {
        // Incoming single photon before beam splitter
        const px = emitX + 4 + dist;
        fb.hline(px - 2, beamYLow, 5, C.PHOTON_CYAN);
        fb.hline(px - 1, beamYLow, 3, C.PHOTON_CORE);
      } else if (dist < seg1 + segV + segH) {
        const d2 = dist - seg1;
        // Upper arm: vertical up then horizontal right
        if (d2 < segV) {
          const py = beamYLow - d2;
          fb.vline(bs1X, py - 1, 3, C.PHOTON_AQUA);
          fb.px(bs1X, py, C.PHOTON_CORE);
        } else {
          const px = bs1X + (d2 - segV);
          const passedPhase = px > phaseX;
          const pCol = passedPhase && state.phaseFlip ? C.AI_ROSE : C.PHOTON_CYAN;
          const cCol = passedPhase && state.phaseFlip ? C.AI_SPARK : C.PHOTON_CORE;
          fb.hline(px - 2, beamYHigh, 5, pCol);
          fb.px(px, beamYHigh, cCol);
        }
        // Lower arm simultaneously (superposition!): horizontal right then vertical up
        if (d2 < segH) {
          const px = bs1X + d2;
          fb.hline(px - 2, beamYLow, 5, C.PHOTON_CYAN);
          fb.px(px, beamYLow, C.PHOTON_CORE);
        } else {
          const py = beamYLow - (d2 - segH);
          fb.vline(bs2X, py - 1, 3, C.PHOTON_AQUA);
          fb.px(bs2X, py, C.PHOTON_CORE);
        }
      } else {
        // Recombined interference output to active detector!
        const d3 = dist - (seg1 + segV + segH);
        const px = Math.min(detX - 3, bs2X + d3);
        const pCol = state.phaseFlip ? C.AI_SPARK : C.PHOTON_CORE;
        fb.hline(px - 2, outY, 5, state.phaseFlip ? C.AI_ROSE : C.PHOTON_AQUA);
        fb.px(px, outY, pCol);
        // Flash detector dome on hit
        if (px >= detX - 6) {
          fb.rect(detX - 2, outY - 2, 4, 5, pCol);
        }
      }
    }
  }

  // Slender mullion pillars framing the viewing bay
  for (const mx of [cx - 20, cx + 20]) {
    clipRect(fb, mx, oy, 2, 4, C.BRASS_DARK, minY);
    clipRect(fb, mx, oy + oh - 4, 2, 4, C.BRASS_DARK, minY);
  }

  // Ornate Brass & Sandstone Upper Balcony Cornice (yTop .. yTop + 6)
  clipRect(fb, cx - 74, yTop, 148, 6, C.BRASS_MID, minY);
  clipRect(fb, cx - 74, yTop, 148, 2, C.BRASS_LIT, minY);
  clipRect(fb, cx - 72, yTop + 5, 144, 2, C.BRASS_DARK, minY);
  // Small brass observatory corner domes flanking Tier II cornice
  if (progress >= 0.96) {
    for (const dx of [cx - 70, cx + 64]) {
      fb.rect(dx, yTop - 4, 6, 4, C.BRASS_MID);
      fb.rect(dx + 1, yTop - 6, 4, 2, C.BRASS_LIT);
      fb.vline(dx, yTop - 4, 4, C.BRASS_LIT);
      fb.vline(dx + 5, yTop - 4, 4, C.BRASS_DARK);
      fb.vline(dx + 2, yTop - 9, 3, C.BRASS_LIT);
      fb.px(dx + 2, yTop - 10, C.PHOTON_AQUA);
    }
  }
}

// =========================================================================
// TIER III: AI & CODING-AGENTS SPIRE
// =========================================================================
function drawTier3(
  fb: Framebuffer,
  cx: number,
  groundY: number,
  progress: number,
  state: MonumentState,
): void {
  if (progress <= 0) return;
  const spec = TIERS[2]!;
  const minY = getTierBuildTopY(groundY, spec, progress);
  const yTop = groundY - spec.yTopOffset; // groundY - 140

  // Sandstone gothic-tech tower body
  drawStoneWall(fb, cx - 54, yTop + 6, 108, 40, minY, 6);

  // Graceful stepped stone flying-buttress shoulders tapering from Tier II into Tier III!
  for (let step = 0; step < 3; step++) {
    const sh = 10 + (2 - step) * 8;
    const sw = 4;
    const sy = yTop + 46 - sh;
    // Left buttress step (sunlit)
    clipRect(fb, cx - 58 - step * 4, sy, sw, sh, C.STONE_MID, minY);
    clipRect(fb, cx - 58 - step * 4, sy, sw, 2, C.STONE_HIGH, minY);
    clipRect(fb, cx - 58 - step * 4, sy, 1, sh, C.STONE_LIT, minY);
    // Right buttress step (shaded)
    clipRect(fb, cx + 54 + step * 4, sy, sw, sh, C.STONE_SHADE, minY);
    clipRect(fb, cx + 54 + step * 4, sy, sw, 2, C.STONE_LIT, minY);
    clipRect(fb, cx + 57 + step * 4, sy, 1, sh, C.STONE_DARK, minY);
  }

  // Twin slender plum-slate buttresses with brass finials
  for (const bx of [cx - 54, cx + 48]) {
    clipRect(fb, bx, yTop + 6, 6, 40, C.INK_SLATE, minY);
    clipRect(fb, bx, yTop + 6, 2, 40, C.STONE_MID, minY);
    clipRect(fb, bx + 5, yTop + 6, 1, 40, C.INK_DEEP, minY);
  }

  // Left Recessed Arch: Live Loss-Curve Relief (livelossplot homage!)
  const lx = cx - 43;
  const ay = yTop + 11;
  const aw = 40;
  const ah = 29;
  clipRect(fb, lx - 1, ay - 1, aw + 2, ah + 2, C.STONE_DARK, minY);
  clipRect(fb, lx, ay, aw, ah, C.INK_DEEP, minY);
  clipRect(fb, lx - 1, ay + ah, aw + 2, 1, C.STONE_HIGH, minY);

  // Axes inside loss-curve tablet
  if (ay + ah - 4 >= minY) {
    fb.hline(lx + 4, ay + ah - 4, aw - 8, C.INK_WARM);
  }
  const axY0 = Math.max(ay + 4, minY);
  if (axY0 < ay + ah - 3) {
    fb.vline(lx + 4, axY0, ay + ah - 3 - axY0, C.INK_WARM);
  }

  // Animated descending train & validation loss curves!
  const plotCols = aw - 10;
  const activeCols = progress >= 1 ? Math.max(2, Math.floor(state.epochPhase * plotCols)) : Math.floor(progress * plotCols);
  for (let i = 0; i < activeCols; i++) {
    const u = i / Math.max(1, plotCols - 1);
    // Exponential decay + crisp small jitter
    const trainVal = Math.exp(-3.1 * u) + 0.06 * Math.sin(i * 1.9);
    const valVal = Math.exp(-2.3 * u) + 0.14 + 0.08 * Math.cos(i * 1.3);
    const ty = ay + ah - 5 - Math.round(Math.min(1, Math.max(0.05, trainVal)) * (ah - 10));
    const vy = ay + ah - 5 - Math.round(Math.min(1, Math.max(0.08, valVal)) * (ah - 10));
    if (vy >= minY && vy >= ay + 2 && vy < ay + ah - 4) {
      fb.px(lx + 5 + i, vy, i === activeCols - 1 ? C.AI_SPARK : C.AI_ROSE);
    }
    if (ty >= minY && ty >= ay + 2 && ty < ay + ah - 4) {
      fb.px(lx + 5 + i, ty, i === activeCols - 1 ? C.PHOTON_CORE : C.PHOTON_CYAN);
    }
  }

  // Right Recessed Arch: Neural-Net Graph & Explorable Nodes
  const rx = cx + 3;
  clipRect(fb, rx - 1, ay - 1, aw + 2, ah + 2, C.STONE_DARK, minY);
  clipRect(fb, rx, ay, aw, ah, C.INK_DEEP, minY);
  clipRect(fb, rx - 1, ay + ah, aw + 2, 1, C.STONE_HIGH, minY);

  const layers: Array<Array<[number, number]>> = [
    [[rx + 7, ay + 7], [rx + 7, ay + 15], [rx + 7, ay + 23]],
    [[rx + 20, ay + 5], [rx + 20, ay + 12], [rx + 20, ay + 19], [rx + 20, ay + 25]],
    [[rx + 33, ay + 10], [rx + 33, ay + 20]],
  ];

  // Synapses
  const pulseLayer = Math.floor(state.time * 2.4) % 3;
  if (ay + 6 >= minY) {
    for (let l = 0; l < 2; l++) {
      const from = layers[l]!;
      const to = layers[l + 1]!;
      for (const [fx, fy] of from) {
        for (const [tx, ty] of to) {
          const active = progress >= 1 && l === pulseLayer;
          fb.line(fx, fy, tx, ty, active ? C.AI_PLUM : C.INK_PLUM);
        }
      }
    }
  }
  // Nodes (lit in travelling forward-pass wave!)
  for (let l = 0; l < layers.length; l++) {
    const nodes = layers[l]!;
    for (let n = 0; n < nodes.length; n++) {
      const [nx, ny] = nodes[n]!;
      if (ny - 1 < minY) continue;
      const lit = progress >= 1 && l === pulseLayer;
      const col = lit ? (l === 2 ? C.PHOTON_CORE : C.AI_SPARK) : (l === 1 ? C.PHOTON_CYAN : C.AI_ROSE);
      fb.rect(nx - 1, ny - 1, 3, 3, col);
      fb.px(nx, ny, lit ? C.LANTERN_CORE : C.STONE_HIGH);
    }
  }

  // Timber-corbelled summit deck cornice (yTop .. yTop + 6)
  clipRect(fb, cx - 58, yTop, 116, 6, C.WOOD_MID, minY);
  clipRect(fb, cx - 58, yTop, 116, 2, C.WOOD_LIT, minY);
  clipRect(fb, cx - 56, yTop + 5, 112, 2, C.WOOD_DARK, minY);
  // Corbel brackets underneath timber deck
  if (yTop + 6 >= minY) {
    for (let bx = cx - 50; bx <= cx + 48; bx += 12) {
      fb.rect(bx, yTop + 6, 3, 3, C.WOOD_DARK);
      fb.px(bx, yTop + 6, C.WOOD_MID);
    }
  }

  // Hovering Coding-Agent Drones (once Tier III is complete!)
  if (progress >= 1) {
    const frameIdx = Math.floor(state.time * 6) % AGENT_DRONE.length;
    const drone = AGENT_DRONE[frameIdx]!;
    const d1x = cx - 63 + Math.round(Math.sin(state.time * 1.6) * 4);
    const d1y = yTop + 18 + Math.round(Math.cos(state.time * 2.4) * 3);
    const d2x = cx + 56 + Math.round(Math.cos(state.time * 1.4) * 4);
    const d2y = yTop + 22 + Math.round(Math.sin(state.time * 2.1) * 3);
    fb.blit(drone, d1x, d1y, false);
    fb.blit(drone, d2x, d2y, true);
  }
}

// =========================================================================
// TIER IV: BIRCH-POND SAUNA & BALFOLK SUMMIT
// =========================================================================
function drawBirchTree(
  fb: Framebuffer,
  bx: number,
  baseY: number,
  height: number,
  sway: number,
  minY: number,
): void {
  // Slender white birch trunk with characteristic dark bark horizontal ticks
  for (let i = 0; i < height; i++) {
    const py = baseY - i;
    if (py < minY) continue;
    const lean = i > height * 0.6 ? sway : 0;
    fb.px(bx + lean, py, C.BIRCH_WHITE);
    fb.px(bx + 1 + lean, py, i % 4 === 1 ? C.INK_PLUM : C.STONE_LIT);
    if (i % 5 === 2) fb.px(bx + lean, py, C.INK_SLATE);
  }
  // Airy birch leaf clusters (top-left sunlit chartreuse -> mid leaf -> deep pine shadow)
  const topY = baseY - height;
  const puffs: Array<[number, number, number]> = [
    [-4 + sway, 2, 5],
    [3 + sway, 4, 5],
    [0 + sway, -2, 6],
    [-2 + sway, -5, 4],
    [4 + sway, -1, 4],
  ];
  // Shadow underside first
  for (const [dx, dy, r] of puffs) {
    if (topY + dy >= minY) fb.circle(bx + dx + 1, topY + dy + 1, r, C.LEAF_PINE);
  }
  // Mid foliage
  for (const [dx, dy, r] of puffs) {
    if (topY + dy >= minY) fb.circle(bx + dx, topY + dy, Math.max(2, r - 1), C.LEAF_MID);
  }
  // Top-left sunlit leaf highlights
  for (const [dx, dy, r] of puffs) {
    if (topY + dy - 1 >= minY) fb.circle(bx + dx - 1, topY + dy - 1, Math.max(1, r - 2), C.LEAF_LIT);
  }
  if (topY - 5 >= minY) {
    fb.px(bx - 3 + sway, topY - 5, C.LEAF_TIP);
    fb.px(bx - 1 + sway, topY - 6, C.LEAF_TIP);
    fb.px(bx - 5 + sway, topY, C.LEAF_TIP);
  }
}

function drawTier4(
  fb: Framebuffer,
  cx: number,
  groundY: number,
  progress: number,
  state: MonumentState,
): void {
  if (progress <= 0) return;
  const spec = TIERS[3]!;
  const minY = getTierBuildTopY(groundY, spec, progress);
  const deckY = groundY - spec.yBottomOffset; // groundY - 140

  // Wooden terrace railing back-posts
  if (deckY - 6 >= minY) {
    for (let rx = cx - 54; rx <= cx + 54; rx += 6) {
      fb.vline(rx, deckY - 6, 6, C.WOOD_SHADE);
    }
    fb.hline(cx - 55, deckY - 6, 111, C.WOOD_LIT);
    fb.hline(cx - 55, deckY - 5, 111, C.WOOD_DARK);
  }

  // --- LEFT: Cozy Nordic/Polish Timber Sauna Pavilion ---
  const sx = cx - 50;
  const sw = 32;
  const sh = 22;
  const sy = deckY - sh;

  // Brick/copper sauna stove chimney rising from right side of roof
  clipRect(fb, sx + 22, sy - 14, 5, 14, C.BRICK_MID, minY);
  clipRect(fb, sx + 22, sy - 14, 2, 14, C.BRICK_LIT, minY);
  clipRect(fb, sx + 21, sy - 15, 7, 2, C.BRASS_LIT, minY);

  // Horizontal log walls
  clipRect(fb, sx, sy, sw, sh, C.WOOD_MID, minY);
  for (let ly = sy; ly < deckY; ly += 3) {
    if (ly >= minY) {
      fb.hline(sx, ly, sw - 2, C.WOOD_LIT);
      if (ly + 2 < deckY) fb.hline(sx, ly + 2, sw, C.WOOD_DARK);
    }
  }
  // Right shaded wall edge & protruding log ends
  clipRect(fb, sx + sw - 3, sy, 3, sh, C.WOOD_SHADE, minY);
  clipRect(fb, sx - 1, sy, 1, sh, C.WOOD_DARK, minY);

  // Sauna wooden door & warm glowing round sauna window
  clipRect(fb, sx + 5, deckY - 14, 8, 14, C.WOOD_DARK, minY);
  clipRect(fb, sx + 6, deckY - 13, 6, 13, C.WOOD_SHADE, minY);
  if (deckY - 7 >= minY) fb.px(sx + 10, deckY - 7, C.BRASS_LIT);
  // Tiny stacked birch firewood rack beside the sauna door
  if (deckY - 4 >= minY) {
    fb.rect(sx - 4, deckY - 4, 4, 4, C.WOOD_DARK);
    fb.px(sx - 3, deckY - 3, C.BIRCH_WHITE);
    fb.px(sx - 1, deckY - 3, C.WOOD_LIT);
    fb.px(sx - 3, deckY - 1, C.WOOD_LIT);
    fb.px(sx - 1, deckY - 1, C.BIRCH_WHITE);
  }

  // Round glowing porthole window (warm stove firelight inside!)
  const wx = sx + 22;
  const wy = deckY - 12;
  if (wy + 3 >= minY) {
    fb.circle(wx, wy, 4, C.WOOD_DARK);
    fb.circle(wx, wy, 3, C.LANTERN_GLOW);
    fb.circle(wx - 1, wy - 1, 1, C.LANTERN_CORE);
  }

  // Pitched shingle sauna roof (top-left sunlit slate-brick)
  for (let row = 0; row < 10; row++) {
    const ry = sy - row;
    if (ry < minY) continue;
    const span = sw + 6 - row * 3;
    if (span <= 0) break;
    const rx0 = sx - 3 + Math.floor((row * 3) / 2);
    fb.hline(rx0, ry, span, C.INK_SLATE);
    fb.hline(rx0, ry, Math.max(1, Math.floor(span / 2)), C.BRICK_LIT);
    fb.px(rx0, ry, C.BRICK_HIGH);
  }

  // --- CENTER: Sky-Pond Basin & Two Swaying Birch Trees ---
  const pondX = cx - 15;
  const pondW = 28;
  // Stone pond rim
  clipRect(fb, pondX, deckY - 4, pondW, 4, C.STONE_MID, minY);
  clipRect(fb, pondX, deckY - 4, pondW, 1, C.STONE_HIGH, minY);
  // Shimmering pond water surface
  if (deckY - 3 >= minY) {
    fb.hline(pondX + 2, deckY - 3, pondW - 4, C.WATER_MID);
    fb.hline(pondX + 3, deckY - 2, pondW - 6, C.WATER_DEEP);
    const shimmerX = pondX + 4 + (Math.floor(state.time * 4) % (pondW - 10));
    fb.hline(shimmerX, deckY - 3, 4, C.PHOTON_AQUA);
  }

  // Two white-bark birch trees flanking the sky-pond
  const sway = Math.floor(state.time * 1.8) % 4 === 0 ? 1 : Math.floor(state.time * 1.8) % 4 === 2 ? -1 : 0;
  drawBirchTree(fb, cx - 13, deckY - 4, 30, sway, minY);
  drawBirchTree(fb, cx + 11, deckY - 4, 26, -sway, minY);

  // --- RIGHT: Lantern-Lit Balfolk & Fusion Dance Terrace ---
  // Wooden lantern post on far right
  const postX = cx + 50;
  clipRect(fb, postX, deckY - 24, 2, 24, C.WOOD_MID, minY);
  clipRect(fb, postX - 3, deckY - 24, 5, 2, C.WOOD_LIT, minY);
  // Festive lantern string draped from right birch to lantern post
  if (deckY - 20 >= minY) {
    for (let lx = cx + 14; lx <= postX - 2; lx++) {
      const u = (lx - (cx + 14)) / (postX - 2 - (cx + 14));
      const sag = Math.round(Math.sin(u * Math.PI) * 4);
      fb.px(lx, deckY - 23 + sag, C.WOOD_DARK);
      if ((lx - (cx + 14)) % 9 === 4) {
        fb.rect(lx, deckY - 22 + sag, 2, 2, C.LANTERN_GLOW);
        fb.px(lx, deckY - 22 + sag, C.LANTERN_CORE);
      }
    }
  }
  // Hanging corner lantern
  if (deckY - 21 >= minY) {
    fb.rect(postX - 3, deckY - 22, 3, 3, C.LANTERN_GLOW);
    fb.px(postX - 2, deckY - 21, C.LANTERN_CORE);
  }

  // Animated Balfolk / Fusion Dancers on the summit terrace (once complete!)
  if (progress >= 1) {
    const tempo = state.danceBoost > 0 ? 9.5 : 4.8;
    const f1 = Math.floor(state.time * tempo) % DANCER_FRAMES.length;
    const f2 = (f1 + 3) % DANCER_FRAMES.length;
    const orbit = Math.sin(state.time * (state.danceBoost > 0 ? 3.2 : 1.5)) * 7;
    const d1x = Math.round(cx + 26 + orbit);
    const d2x = Math.round(cx + 36 - orbit);
    const dancerY = deckY - 10;
    fb.blit(DANCER_FRAMES[f1]!, d1x, dancerY, orbit < 0);
    fb.blit(DANCER_FRAMES[f2]!, d2x, dancerY, orbit >= 0, {
      [C.LEAF_LIT]: C.PHOTON_CYAN,
      [C.LEAF_PINE]: C.WATER_MID,
      [C.AI_ROSE]: C.LANTERN_GLOW,
      [C.AI_SPARK]: C.LANTERN_CORE,
    });
  }
}

// =========================================================================
// SCAFFOLDING & WORKING PULLEY CRANE (around the currently building tier!)
// =========================================================================
function drawScaffoldingAndCrane(
  fb: Framebuffer,
  cx: number,
  groundY: number,
  activeTierIdx: number,
  progress: number,
  state: MonumentState,
): void {
  const spec = TIERS[activeTierIdx];
  if (!spec || progress >= 1) return;

  const yBot = groundY - spec.yBottomOffset;
  const yBuild = getTierBuildTopY(groundY, spec, progress);
  const scaffTop = Math.max(groundY - spec.yTopOffset - 8, yBuild - 12);
  const hw = spec.halfW + 10;

  // Vertical timber scaffold poles (left & right towers)
  const poles = [cx - hw, cx - hw + 10, cx + hw - 10, cx + hw];
  for (const px of poles) {
    fb.vline(px, scaffTop, yBot - scaffTop, C.WOOD_DARK);
    fb.vline(px - 1, scaffTop, yBot - scaffTop, C.WOOD_MID);
  }

  // Horizontal plank platforms every 14px + active working deck right at yBuild
  const decks: number[] = [];
  for (let dy = yBot - 14; dy >= scaffTop + 4; dy -= 14) {
    decks.push(dy);
  }
  decks.push(Math.min(yBot - 6, yBuild + 1));

  for (const dy of decks) {
    // Left scaffold bay
    fb.hline(cx - hw - 2, dy, 15, C.WOOD_LIT);
    fb.hline(cx - hw - 2, dy + 1, 15, C.WOOD_DARK);
    // Right scaffold bay
    fb.hline(cx + hw - 13, dy, 15, C.WOOD_LIT);
    fb.hline(cx + hw - 13, dy + 1, 15, C.WOOD_DARK);
  }

  // Full bridge plank across the active mason's course
  const workY = Math.min(yBot - 2, yBuild + 2);
  fb.hline(cx - hw, workY, hw * 2 + 1, C.WOOD_LIT);
  fb.hline(cx - hw, workY + 1, hw * 2 + 1, C.WOOD_DARK);

  // Diagonal X-bracing on outer scaffold bays
  for (let dy = yBot - 14; dy > scaffTop + 4; dy -= 14) {
    fb.line(cx - hw, dy, cx - hw + 10, dy + 14, C.WOOD_SHADE);
    fb.line(cx + hw - 10, dy, cx + hw, dy + 14, C.WOOD_SHADE);
  }

  // Climbing ladder along left scaffold bay
  const ladX = cx - hw + 3;
  fb.vline(ladX, scaffTop + 2, yBot - scaffTop - 2, C.WOOD_LIT);
  fb.vline(ladX + 4, scaffTop + 2, yBot - scaffTop - 2, C.WOOD_LIT);
  for (let ry = yBot - 3; ry > scaffTop + 3; ry -= 4) {
    fb.hline(ladX + 1, ry, 3, C.WOOD_MID);
  }

  // Active masonry course stepped brick edge (looks like stones being laid!)
  const brickY = Math.max(groundY - spec.yTopOffset, yBuild - 2);
  const laidAcross = Math.floor(((progress * 12) % 1) * (spec.halfW * 2 - 12));
  fb.rect(cx - spec.halfW + 6, brickY, laidAcross, 2, activeTierIdx === 3 ? C.WOOD_LIT : C.STONE_HIGH);

  // --- Working Wooden Jib Crane on right scaffold tower ---
  const craneBaseX = cx + hw - 4;
  const craneTopY = scaffTop - 16;
  // Mast
  fb.rect(craneBaseX, craneTopY, 3, scaffTop - craneTopY + 10, C.WOOD_MID);
  fb.vline(craneBaseX, craneTopY, scaffTop - craneTopY + 10, C.WOOD_LIT);
  // Angled jib arm reaching out over the monument
  const jibTipX = craneBaseX - 32;
  const jibTipY = craneTopY - 4;
  fb.line(craneBaseX + 1, craneTopY + 2, jibTipX, jibTipY, C.WOOD_LIT);
  fb.line(craneBaseX + 1, craneTopY + 3, jibTipX, jibTipY + 1, C.WOOD_DARK);
  // Diagonal support strut & counterweight
  fb.line(craneBaseX + 1, craneTopY + 12, jibTipX + 10, jibTipY + 4, C.WOOD_SHADE);
  fb.line(craneBaseX + 2, craneTopY + 1, craneBaseX + 10, craneTopY + 5, C.WOOD_DARK);
  fb.rect(craneBaseX + 8, craneTopY + 5, 5, 5, C.STONE_SHADE);
  // Pulley wheel at tip
  fb.rect(jibTipX - 1, jibTipY, 3, 3, C.BRASS_LIT);

  // Hoisted cargo crate rising smoothly in whole pixels!
  const liftU = 0.5 - 0.5 * Math.cos(state.craneLiftPhase * Math.PI * 2);
  const ropeLen = Math.round(6 + liftU * Math.max(10, workY - jibTipY - 12));
  fb.vline(jibTipX, jibTipY + 2, ropeLen, C.STONE_HIGH);
  const cargo = CARGO_SPRITES[activeTierIdx] ?? CARGO_SPRITES[0]!;
  fb.blit(cargo, jibTipX - 3, jibTipY + 2 + ropeLen);
}

// =========================================================================
// MAIN MONUMENT RENDERER + STEPPED LIGHTING PASS
// =========================================================================
export function drawMonument(
  fb: Framebuffer,
  cx: number,
  groundY: number,
  state: MonumentState,
  tod: TimeOfDay,
): void {
  drawTier1(fb, cx, groundY, state.tierProgress[0], state, tod);
  drawTier2(fb, cx, groundY, state.tierProgress[1], state);
  drawTier3(fb, cx, groundY, state.tierProgress[2], state);
  drawTier4(fb, cx, groundY, state.tierProgress[3], state);

  // Draw scaffolding & crane on whichever tier is actively under construction
  for (let i = 0; i < 4; i++) {
    const p = state.tierProgress[i] ?? 0;
    if (p > 0 && p < 1) {
      drawScaffoldingAndCrane(fb, cx, groundY, i, p, state);
      break;
    }
  }
}

// Apply Principle 4 stepped flat-ring light pools (strictly in-palette!)
export function applyMonumentLighting(
  fb: Framebuffer,
  cx: number,
  groundY: number,
  state: MonumentState,
  tod: TimeOfDay,
): void {
  const isDim = tod === 'dusk' || tod === 'night' || tod === 'dawn';
  const boost = tod === 'night' ? 1.15 : tod === 'dusk' ? 0.95 : 0.7;

  // Tier I portal lantern warm pool
  if (state.tierProgress[0] >= 0.75 && isDim) {
    fb.warmLightRings(cx, groundY - 27, Math.round(7 * boost), Math.round(13 * boost));
  }
  // Tier II Quantum Photon Hall crisp cyan glow rings around beam splitters
  if (state.tierProgress[1] >= 1) {
    fb.cyanLightRing(cx - 25, groundY - 63, tod === 'night' ? 11 : 8);
    fb.cyanLightRing(cx + 23, groundY - 75, tod === 'night' ? 11 : 8);
  }
  // Tier III AI Spire soft cyan glow at night
  if (state.tierProgress[2] >= 1 && (tod === 'night' || tod === 'dusk')) {
    fb.cyanLightRing(cx + 23, groundY - 114, 10);
  }
  // Tier IV Sauna porthole & Balfolk terrace lanterns!
  if (state.tierProgress[3] >= 0.85 && isDim) {
    // Cozy sauna window glow
    fb.warmLightRings(cx - 28, groundY - 152, Math.round(7 * boost), Math.round(13 * boost));
    // Dance terrace lantern glow
    fb.warmLightRings(cx + 48, groundY - 161, Math.round(7 * boost), Math.round(13 * boost));
    fb.warmLightRings(cx + 26, groundY - 160, Math.round(5 * boost), Math.round(10 * boost));
  }
}
