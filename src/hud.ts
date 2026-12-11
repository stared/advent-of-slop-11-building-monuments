// Fixed-screen pixel HUD drawn strictly onto the indexed framebuffer.
// Zero system fonts, zero mixels, 100% 48-color palette (Principles 1, 3, 5).

import { drawText, drawTextCentered, measureText } from './font';
import type { Framebuffer } from './framebuffer';
import { TIERS } from './monument';
import { C, TIME_LABELS, TIME_ORDER } from './palette';
import type { World } from './world';

export interface HudButton {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  accent?: number;
  active?: boolean;
}

export class PixelHud {
  public buttons: HudButton[] = [];
  public hoveredButtonId: string | null = null;

  public layoutAndDraw(fb: Framebuffer, world: World): void {
    this.buttons = [];
    const W = fb.w;
    const H = fb.h;

    // 1. Top-left Title & Construction Progress Plaque (stays well clear of top-right <advent-badge>)
    const activeIdx = world.getActiveTierIndex();
    const overallPct = Math.round(world.getOverallProgress() * 100);
    const title = 'MONUMENT OF PIOTR MIGDAŁ';
    const sub =
      activeIdx >= 0
        ? `${TIERS[activeIdx]!.numeral}. ${TIERS[activeIdx]!.name}  ${Math.round(world.monument.tierProgress[activeIdx]! * 100)}%`
        : 'COMPLETE · CLICK ANY TIER TO INTERACT';

    const plaqueW = Math.max(measureText(title), measureText(sub)) + 12;
    const plaqueH = 26;
    fb.bevelBox(6, 6, plaqueW, plaqueH, C.INK_DEEP, C.INK_WARM, C.INK_DEEP);
    fb.rect(7, 7, plaqueW - 2, plaqueH - 2, C.INK_PLUM);
    drawText(fb, title, 11, 10, C.LANTERN_CORE, C.INK_DEEP);
    drawText(fb, sub, 11, 18, activeIdx >= 0 ? C.STONE_HIGH : C.PHOTON_AQUA);

    // Crisp 3px pixel progress bar along bottom edge of top-left plaque
    const barX = 11;
    const barY = 26;
    const barW = plaqueW - 10;
    fb.rect(barX, barY, barW, 3, C.INK_DEEP);
    const fillW = Math.round((barW * overallPct) / 100);
    if (fillW > 0) {
      fb.rect(barX, barY, fillW, 3, activeIdx >= 0 ? C.BRASS_LIT : C.PHOTON_CYAN);
      fb.hline(barX, barY, fillW, activeIdx >= 0 ? C.LANTERN_CORE : C.PHOTON_CORE);
    }

    // 2. Tier Celebration Banner (briefly pops when a tier completes)
    if (world.celebrationBannerTimer > 0 && world.lastCompletedTierName) {
      const bw = measureText(world.lastCompletedTierName) + 14;
      const bx = Math.floor((W - bw) / 2);
      const by = 36;
      fb.bevelBox(bx, by, bw, 14, C.INK_PLUM, C.LANTERN_GLOW, C.BRASS_DARK);
      drawTextCentered(fb, world.lastCompletedTierName, Math.floor(W / 2), by + 4, C.LANTERN_CORE, C.INK_DEEP);
    }

    // 3. Inspected Tier Caption Card (when user clicks a tier or I/II/III/IV tab)
    if (world.inspectedTier !== null) {
      const spec = TIERS[world.inspectedTier];
      if (spec) {
        const done = (world.monument.tierProgress[spec.id] ?? 0) >= 1;
        const header = `${spec.numeral}. ${spec.name}`;
        const hint =
          spec.id === 0
            ? 'WARSAW BRICK & PHYSICS WAVE CREST'
            : spec.id === 1
              ? (world.monument.phaseFlip ? 'PHASE: FLIPPED (CLICK TO TOGGLE)' : 'QUANTUM FLYTRAP INTERFEROMETER')
              : spec.id === 2
                ? 'LIVELOSSPLOT RELIEF & QUESMA AGENTS'
                : 'BIRCH POND, SAUNA STEAM & BALFOLK';
        const cw = Math.max(measureText(header), measureText(hint)) + 14;
        const cx = Math.floor((W - cw) / 2);
        const cy = H - 44;
        fb.bevelBox(cx, cy, cw, 21, C.INK_PLUM, done ? C.PHOTON_CYAN : C.BRASS_LIT, C.INK_DEEP);
        drawTextCentered(fb, header, Math.floor(W / 2), cy + 4, C.LANTERN_CORE);
        drawTextCentered(fb, hint, Math.floor(W / 2), cy + 12, C.STONE_HIGH);
      }
    }

    // 4. Bottom Compact Pixel Toolbar (strictly integer art pixels!)
    const btnY = H - 18;
    const btnH = 13;
    let cursorX = 6;

    const addBtn = (id: string, label: string, accent?: number, active = false): void => {
      const w = measureText(label) + 8;
      this.buttons.push({ id, x: cursorX, y: btnY, w, h: btnH, label, accent, active });
      cursorX += w + 4;
    };

    if (world.isComplete()) {
      addBtn('rebuild', 'REBUILD', C.BRASS_LIT);
    } else {
      addBtn('build', '+ BUILD', C.LANTERN_GLOW);
      addBtn('speed', `${world.speedMult}×`, world.speedMult > 1 ? C.PHOTON_AQUA : undefined, world.speedMult > 1);
      addBtn('complete', 'FINISH', C.STONE_HIGH);
    }

    addBtn('tod', TIME_LABELS[world.tod], this.todAccent(world.tod));

    // Tier inspection chips I / II / III / IV on the right side of bottom bar
    const tierChipW = 16;
    const totalChipsW = 4 * tierChipW + 3 * 3;
    let chipX = W - 6 - totalChipsW;
    for (let i = 0; i < 4; i++) {
      const spec = TIERS[i]!;
      const p = world.monument.tierProgress[i] ?? 0;
      const accent = p >= 1 ? C.PHOTON_AQUA : p > 0 ? C.LANTERN_GLOW : C.STONE_SHADE;
      this.buttons.push({
        id: `tier-${i}`,
        x: chipX,
        y: btnY,
        w: tierChipW,
        h: btnH,
        label: spec.numeral,
        accent,
        active: world.inspectedTier === i,
      });
      chipX += tierChipW + 3;
    }

    // Draw all buttons
    for (const b of this.buttons) {
      const hovered = this.hoveredButtonId === b.id;
      const fill = hovered ? C.INK_SLATE : b.active ? C.INK_WARM : C.INK_PLUM;
      const lit = hovered || b.active ? C.LANTERN_CORE : (b.accent ?? C.STONE_LIT);
      fb.bevelBox(b.x, b.y, b.w, b.h, fill, lit, C.INK_DEEP);
      const textCol = hovered ? C.LANTERN_CORE : (b.accent ?? C.STONE_HIGH);
      drawTextCentered(fb, b.label, b.x + Math.floor(b.w / 2), b.y + 4, textCol, C.INK_DEEP);
    }
  }

  private todAccent(tod: World['tod']): number {
    if (tod === 'day') return C.LANTERN_GLOW;
    if (tod === 'dusk') return C.AI_SPARK;
    if (tod === 'night') return C.PHOTON_AQUA;
    return C.BRICK_HIGH;
  }

  public hitTest(px: number, py: number): string | null {
    for (const b of this.buttons) {
      if (px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h) {
        return b.id;
      }
    }
    return null;
  }

  public handleButton(id: string, world: World): void {
    if (id === 'build') {
      world.boostBuild();
    } else if (id === 'rebuild') {
      world.resetBuild();
    } else if (id === 'speed') {
      world.speedMult = world.speedMult === 1 ? 3 : 1;
    } else if (id === 'complete') {
      world.completeAll();
    } else if (id === 'tod') {
      const idx = TIME_ORDER.indexOf(world.tod);
      world.tod = TIME_ORDER[(idx + 1) % TIME_ORDER.length] ?? 'day';
    } else if (id.startsWith('tier-')) {
      const idx = Number(id.slice(5));
      if (Number.isInteger(idx) && idx >= 0 && idx < 4) {
        world.inspectedTier = world.inspectedTier === idx ? null : idx;
        if ((world.monument.tierProgress[idx] ?? 0) >= 1) {
          world.interactTier(idx, 0, -TIERS[idx]!.yBottomOffset - 20);
        }
      }
    }
  }
}
