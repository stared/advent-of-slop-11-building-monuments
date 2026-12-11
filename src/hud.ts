// Minimal unobtrusive pixel HUD drawn strictly onto the indexed framebuffer.
// Leaves the sky clean and preserves the suspense of watching the monument rise.

import { drawTextCentered, measureText } from './font';
import type { Framebuffer } from './framebuffer';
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
    const H = fb.h;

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
    }

    addBtn('tod', TIME_LABELS[world.tod], this.todAccent(world.tod));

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
    } else if (id === 'tod') {
      const idx = TIME_ORDER.indexOf(world.tod);
      world.tod = TIME_ORDER[(idx + 1) % TIME_ORDER.length] ?? 'day';
    }
  }
}
