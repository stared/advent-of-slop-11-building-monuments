// Multi-layer parallax world, animated construction crew, living effects, and reflective Vistula pond.
// Implements Mopan Principles 2, 3, 4, 5, and 6 in whole art pixels.

import type { Framebuffer } from './framebuffer';
import {
  TIERS,
  applyMonumentLighting,
  drawMonument,
  getTierBuildTopY,
} from './monument';
import type { MonumentState } from './monument';
import { C } from './palette';
import type { TimeOfDay } from './palette';
import {
  BIRD_FRAMES,
  CARGO_SPRITES,
  WORKER_CLIMB,
  WORKER_HAMMER,
  WORKER_REMAPS,
  WORKER_WALK,
} from './sprites';

type WorkerPhase = 'fetch' | 'carry' | 'climb' | 'work' | 'descend' | 'stroll';

interface Worker {
  x: number;
  y: number;
  vx: number;
  phase: WorkerPhase;
  targetX: number;
  targetY: number;
  facingLeft: boolean;
  animTimer: number;
  animFrame: number;
  workTimer: number;
  carrying: boolean;
  remapIdx: number;
  depotSide: -1 | 1;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  ramp: readonly number[];
  size: 1 | 2;
  kind: 'spark' | 'dust' | 'steam' | 'firefly';
}

interface Bird {
  x: number;
  y: number;
  vx: number;
  phase: number;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
}

// Deterministic pseudo-random helper for stars, trees, grass tufts
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export class World {
  public monument: MonumentState;
  public tod: TimeOfDay = 'day';
  public speedMult = 1;
  public camX = 0;         // Smooth world camera X offset (around monument center)
  public targetCamX = 0;
  public inspectedTier: number | null = null;
  public totalBlocksLaid = 0;
  public celebrationBannerTimer = 0;
  public lastCompletedTierName = '';

  private workers: Worker[] = [];
  private particles: Particle[] = [];
  private birds: Bird[] = [];
  private clouds: Cloud[] = [];
  private steamAccum = 0;
  private fireflyAccum = 0;

  constructor() {
    this.monument = {
      tierProgress: [0.16, 0, 0, 0],
      phaseFlip: false,
      photonBoost: 0,
      epochPhase: 0.15,
      saunaSteamBoost: 0,
      danceBoost: 0,
      plazaRipple: 0,
      craneLiftPhase: 0,
      time: 0,
    };
    this.initAmbient();
    this.initWorkers(7);
  }

  private initAmbient(): void {
    this.clouds = [
      { x: -190, y: 24, w: 54, h: 12, speed: 2.2 },
      { x: -50, y: 38, w: 68, h: 14, speed: 1.5 },
      { x: 110, y: 20, w: 58, h: 12, speed: 1.9 },
      { x: 250, y: 42, w: 46, h: 10, speed: 2.5 },
      { x: -310, y: 34, w: 62, h: 13, speed: 1.7 },
    ];
    this.birds = [
      { x: -160, y: 50, vx: 18, phase: 0 },
      { x: -145, y: 57, vx: 17, phase: 1.3 },
      { x: 95, y: 38, vx: -15, phase: 2.4 },
    ];
  }

  private initWorkers(count: number): void {
    this.workers = [];
    for (let i = 0; i < count; i++) {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      const startX = side * (95 + i * 11);
      this.workers.push({
        x: startX,
        y: 0, // relative to groundY (0 = standing on ground, negative = up on scaffold)
        vx: 0,
        phase: i < 3 ? 'work' : 'fetch',
        targetX: side < 0 ? -132 : 132,
        targetY: 0,
        facingLeft: side > 0,
        animTimer: hash(i * 17) * 0.5,
        animFrame: i % 6,
        workTimer: 1.2 + hash(i * 29) * 2.0,
        carrying: i >= 3 && i % 2 === 1,
        remapIdx: i % WORKER_REMAPS.length,
        depotSide: side,
      });
    }
    this.positionInitialScaffoldWorkers();
  }

  public syncWorkersToActiveTier(): void {
    this.positionInitialScaffoldWorkers();
  }

  private positionInitialScaffoldWorkers(): void {
    const active = this.getActiveTierIndex();
    if (active < 0) return;
    const spec = TIERS[active]!;
    const workY = -(spec.yBottomOffset + Math.floor((spec.yTopOffset - spec.yBottomOffset) * this.monument.tierProgress[active]!));
    for (let i = 0; i < Math.min(3, this.workers.length); i++) {
      const w = this.workers[i]!;
      w.phase = 'work';
      w.x = -spec.halfW + 18 + i * Math.floor((spec.halfW * 2 - 36) / 2);
      w.y = Math.min(-2, workY);
      w.carrying = false;
    }
  }

  public getActiveTierIndex(): number {
    for (let i = 0; i < 4; i++) {
      if ((this.monument.tierProgress[i] ?? 0) < 1) return i;
    }
    return -1;
  }

  public isComplete(): boolean {
    return this.getActiveTierIndex() === -1;
  }

  public getOverallProgress(): number {
    const p = this.monument.tierProgress;
    return (p[0] + p[1] + p[2] + p[3]) / 4;
  }

  public completeAll(): void {
    this.monument.tierProgress = [1, 1, 1, 1];
    this.monument.epochPhase = 0.85;
    this.celebrationBannerTimer = 3.5;
    this.lastCompletedTierName = 'MONUMENT COMPLETE!';
    // Send workers down to stroll happily along the plaza
    for (const w of this.workers) {
      w.y = 0;
      w.carrying = false;
      w.phase = 'stroll';
      w.targetX = (hash(w.x + this.monument.time) - 0.5) * 240;
    }
    // Golden celebratory spark fountain at summit
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      this.particles.push({
        x: (hash(i * 3) - 0.5) * 80,
        y: -155 + (hash(i * 7) - 0.5) * 30,
        vx: Math.cos(angle) * (18 + hash(i * 11) * 26),
        vy: -25 - hash(i * 13) * 30,
        life: 0,
        maxLife: 1.0 + hash(i * 5) * 0.7,
        ramp: [C.LANTERN_CORE, C.LANTERN_GLOW, C.BRASS_LIT, C.AI_ROSE],
        size: i % 3 === 0 ? 2 : 1,
        kind: 'spark',
      });
    }
  }

  public resetBuild(): void {
    this.monument.tierProgress = [0.06, 0, 0, 0];
    this.totalBlocksLaid = 0;
    this.inspectedTier = null;
    this.celebrationBannerTimer = 0;
    this.initWorkers(7);
  }

  // Called when user clicks [+ BUILD] or taps the scaffolding/monument during construction
  public boostBuild(worldClickX?: number, worldClickY?: number): void {
    const active = this.getActiveTierIndex();
    if (active < 0) return;

    const spec = TIERS[active]!;
    const prev = this.monument.tierProgress[active]!;
    const next = Math.min(1, prev + 0.065);
    this.monument.tierProgress[active] = next;
    this.totalBlocksLaid += 3;

    // Spawn tactile chisel sparks & masonry dust at click or active build line
    const sx = worldClickX ?? (hash(this.monument.time * 91) - 0.5) * (spec.halfW * 1.4);
    const sy =
      worldClickY ??
      -(spec.yBottomOffset + Math.floor((spec.yTopOffset - spec.yBottomOffset) * next));

    this.spawnBuildSparks(sx, sy, active, 10);
    if (prev < 1 && next >= 1) {
      this.onTierCompleted(active);
    }
  }

  // Trigger interactive easter egg on a completed tier!
  public interactTier(tierIdx: number, worldX: number, worldY: number): void {
    if ((this.monument.tierProgress[tierIdx] ?? 0) < 1) {
      this.boostBuild(worldX, worldY);
      return;
    }
    this.inspectedTier = tierIdx;
    if (tierIdx === 0) {
      this.monument.plazaRipple = 2.6;
      this.spawnBuildSparks(worldX, worldY, 0, 8);
    } else if (tierIdx === 1) {
      this.monument.phaseFlip = !this.monument.phaseFlip;
      this.monument.photonBoost = 3.2;
      this.spawnBuildSparks(worldX, worldY, 1, 10);
    } else if (tierIdx === 2) {
      this.monument.epochPhase = 0.08;
      this.spawnBuildSparks(worldX, worldY, 2, 12);
    } else if (tierIdx === 3) {
      this.monument.saunaSteamBoost = 3.5;
      this.monument.danceBoost = 4.0;
      for (let i = 0; i < 8; i++) {
        this.spawnSteamPuff(-26 + (i - 4) * 1.5, -177);
      }
    }
  }

  private onTierCompleted(tierIdx: number): void {
    const spec = TIERS[tierIdx]!;
    this.celebrationBannerTimer = 2.6;
    this.lastCompletedTierName = `${spec.numeral}. ${spec.name} COMPLETE!`;
    const topY = -spec.yTopOffset;
    for (let i = 0; i < 20; i++) {
      this.particles.push({
        x: (i / 20 - 0.5) * spec.halfW * 1.8,
        y: topY,
        vx: (hash(i * 19 + tierIdx) - 0.5) * 32,
        vy: -22 - hash(i * 7) * 28,
        life: 0,
        maxLife: 0.9 + hash(i * 11) * 0.6,
        ramp: [C.LANTERN_CORE, C.LANTERN_GLOW, C.BRASS_LIT, C.BRASS_DARK],
        size: i % 2 === 0 ? 2 : 1,
        kind: 'spark',
      });
    }
    // Kick off next tier automatically!
    if (tierIdx + 1 < 4 && (this.monument.tierProgress[tierIdx + 1] ?? 0) === 0) {
      this.monument.tierProgress[tierIdx + 1] = 0.03;
    }
  }

  private spawnBuildSparks(x: number, y: number, tierIdx: number, count: number): void {
    const sparkRamp =
      tierIdx === 1
        ? [C.PHOTON_CORE, C.PHOTON_AQUA, C.PHOTON_CYAN, C.WATER_MID]
        : tierIdx === 2
          ? [C.AI_SPARK, C.AI_ROSE, C.PHOTON_CYAN, C.AI_PLUM]
          : [C.LANTERN_CORE, C.LANTERN_GLOW, C.BRASS_LIT, C.BRICK_LIT];

    for (let i = 0; i < count; i++) {
      const r1 = hash(this.monument.time * 100 + i * 13);
      const r2 = hash(this.monument.time * 73 + i * 29);
      this.particles.push({
        x: x + (r1 - 0.5) * 6,
        y: y + (r2 - 0.5) * 4,
        vx: (r1 - 0.5) * 44,
        vy: -14 - r2 * 26,
        life: 0,
        maxLife: 0.45 + r1 * 0.35,
        ramp: sparkRamp,
        size: i % 3 === 0 ? 2 : 1,
        kind: 'spark',
      });
    }
    // Two little stone/wood dust puffs stepping down palette tones
    for (let i = 0; i < 3; i++) {
      const r = hash(this.monument.time * 57 + i * 19);
      this.particles.push({
        x: x + (r - 0.5) * 8,
        y,
        vx: (r - 0.5) * 12,
        vy: -5 - r * 6,
        life: 0,
        maxLife: 0.55 + r * 0.3,
        ramp: [C.STONE_HIGH, C.STONE_LIT, C.STONE_MID],
        size: 2,
        kind: 'dust',
      });
    }
  }

  private spawnSteamPuff(x: number, y: number): void {
    const r = hash(this.monument.time * 41 + x * 7);
    this.particles.push({
      x: x + (r - 0.5) * 3,
      y,
      vx: 3.5 + (r - 0.5) * 3,
      vy: -10 - r * 6,
      life: 0,
      maxLife: 1.8 + r * 1.1,
      ramp: [C.BIRCH_WHITE, C.CLOUD_LIT, C.CLOUD_SHADE],
      size: 2,
      kind: 'steam',
    });
  }

  // Fixed-timestep simulation update (Principle 6: identical speed on 60Hz & 120Hz!)
  public step(dt: number): void {
    const simDt = dt * this.speedMult;
    this.monument.time += dt;
    this.monument.craneLiftPhase = (this.monument.craneLiftPhase + simDt * 0.19) % 1;

    // Smooth camera easing
    this.camX += (this.targetCamX - this.camX) * Math.min(1, dt * 8);

    // Decay interactive timers
    if (this.monument.photonBoost > 0) this.monument.photonBoost = Math.max(0, this.monument.photonBoost - dt);
    if (this.monument.saunaSteamBoost > 0) this.monument.saunaSteamBoost = Math.max(0, this.monument.saunaSteamBoost - dt);
    if (this.monument.danceBoost > 0) this.monument.danceBoost = Math.max(0, this.monument.danceBoost - dt);
    if (this.monument.plazaRipple > 0) this.monument.plazaRipple = Math.max(0, this.monument.plazaRipple - dt);
    if (this.celebrationBannerTimer > 0) this.celebrationBannerTimer = Math.max(0, this.celebrationBannerTimer - dt);

    // Tier III live loss-curve animation loop
    if (this.monument.tierProgress[2] >= 1) {
      this.monument.epochPhase += dt * 0.14;
      if (this.monument.epochPhase > 1.25) this.monument.epochPhase = 0.08;
    }

    // Gentle passive construction progression + worker-driven bursts (~15s/tier at 1x)
    const active = this.getActiveTierIndex();
    if (active >= 0) {
      const prev = this.monument.tierProgress[active]!;
      const next = Math.min(1, prev + simDt * 0.052);
      this.monument.tierProgress[active] = next;
      if (prev < 1 && next >= 1) {
        this.onTierCompleted(active);
      }
    }

    // Update clouds & birds
    for (const cl of this.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > 340) cl.x = -340;
    }
    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.phase += dt * 6.5;
      if (b.vx > 0 && b.x > 340) b.x = -340;
      if (b.vx < 0 && b.x < -340) b.x = 340;
    }

    // Tier IV sauna chimney steam puffs
    if (this.monument.tierProgress[3] >= 0.85) {
      this.steamAccum += dt * (this.monument.saunaSteamBoost > 0 ? 7.5 : 2.4);
      while (this.steamAccum >= 1) {
        this.steamAccum -= 1;
        this.spawnSteamPuff(-26, -177);
      }
    }

    // Dusk & night meadow fireflies
    if (this.tod === 'dusk' || this.tod === 'night') {
      this.fireflyAccum += dt * 2.2;
      if (this.fireflyAccum >= 1 && this.particles.length < 110) {
        this.fireflyAccum = 0;
        const r1 = hash(this.monument.time * 31);
        const r2 = hash(this.monument.time * 67);
        this.particles.push({
          x: (r1 - 0.5) * 380,
          y: -8 - r2 * 70,
          vx: (r2 - 0.5) * 9,
          vy: -3 + (r1 - 0.5) * 6,
          life: 0,
          maxLife: 2.4 + r1 * 1.6,
          ramp: [C.LANTERN_CORE, C.LANTERN_GLOW, C.LEAF_TIP, C.LEAF_MID],
          size: 1,
          kind: 'firefly',
        });
      }
    }

    // Update workers
    this.updateWorkers(dt, simDt, active);

    // Update particles (whole-pixel movement, stepped palette colors)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') {
        p.vy += 65 * dt; // crisp gravity
      } else if (p.kind === 'steam') {
        p.vx += Math.sin(this.monument.time * 2 + i) * 2 * dt;
      } else if (p.kind === 'firefly') {
        p.vx += Math.sin(this.monument.time * 3 + i) * 8 * dt;
        p.vy += Math.cos(this.monument.time * 2.5 + i) * 6 * dt;
      }
    }
  }

  private updateWorkers(dt: number, simDt: number, activeTier: number): void {
    const walkSpeed = 24 * Math.min(2.2, this.speedMult);
    const climbSpeed = 22 * Math.min(2.2, this.speedMult);

    for (let i = 0; i < this.workers.length; i++) {
      const w = this.workers[i]!;

      if (activeTier < 0) {
        // Monument complete: cheerful plaza strolling!
        w.carrying = false;
        if (w.y < 0) {
          w.y = Math.min(0, w.y + climbSpeed * dt);
          w.phase = 'descend';
        } else {
          w.phase = 'stroll';
          const dx = w.targetX - w.x;
          if (Math.abs(dx) < 3) {
            w.workTimer -= dt;
            if (w.workTimer <= 0) {
              w.targetX = (hash(this.monument.time * 13 + i * 23) - 0.5) * 260;
              w.workTimer = 1.8 + hash(i * 17 + this.monument.time) * 2.4;
            }
          } else {
            w.facingLeft = dx < 0;
            w.x += Math.sign(dx) * 16 * dt;
            w.animTimer += dt * 7;
            w.animFrame = Math.floor(w.animTimer) % WORKER_WALK.length;
          }
        }
        continue;
      }

      const spec = TIERS[activeTier]!;
      const hw = spec.halfW + 10;
      const ladderX = -hw + 5;
      const buildY = -(spec.yBottomOffset + Math.floor((spec.yTopOffset - spec.yBottomOffset) * this.monument.tierProgress[activeTier]!));
      const deckY = Math.min(-2, buildY + 1);

      if (w.phase === 'fetch') {
        const depotX = w.depotSide < 0 ? -136 : 136;
        const dx = depotX - w.x;
        if (Math.abs(dx) < 3) {
          w.carrying = true;
          w.phase = 'carry';
          w.targetX = ladderX;
        } else {
          w.facingLeft = dx < 0;
          w.x += Math.sign(dx) * walkSpeed * dt;
          w.animTimer += dt * 9;
          w.animFrame = Math.floor(w.animTimer) % WORKER_WALK.length;
        }
      } else if (w.phase === 'carry') {
        const dx = ladderX - w.x;
        if (Math.abs(dx) < 3) {
          w.x = ladderX;
          w.phase = 'climb';
          w.targetY = deckY;
        } else {
          w.facingLeft = dx < 0;
          w.x += Math.sign(dx) * walkSpeed * dt;
          w.animTimer += dt * 9;
          w.animFrame = Math.floor(w.animTimer) % WORKER_WALK.length;
        }
      } else if (w.phase === 'climb') {
        const dy = deckY - w.y;
        if (Math.abs(dy) < 2) {
          w.y = deckY;
          w.phase = 'work';
          w.targetX = -spec.halfW + 14 + hash(i * 31 + this.monument.time) * (spec.halfW * 2 - 28);
          w.workTimer = 1.6 + hash(i * 19) * 1.4;
        } else {
          w.y += Math.sign(dy) * climbSpeed * dt;
          w.animTimer += dt * 8;
          w.animFrame = Math.floor(w.animTimer) % WORKER_CLIMB.length;
        }
      } else if (w.phase === 'work') {
        // Keep worker aligned with rising work deck
        w.y += (deckY - w.y) * Math.min(1, dt * 6);
        const dx = w.targetX - w.x;
        if (Math.abs(dx) > 3) {
          w.facingLeft = dx < 0;
          w.x += Math.sign(dx) * walkSpeed * dt;
          w.animTimer += dt * 9;
          w.animFrame = Math.floor(w.animTimer) % WORKER_WALK.length;
        } else {
          // Place cargo & hammer with weighted frame timing (Principle 6!)
          if (w.carrying) {
            w.carrying = false;
            this.totalBlocksLaid++;
            const prev = this.monument.tierProgress[activeTier]!;
            const next = Math.min(1, prev + 0.012);
            this.monument.tierProgress[activeTier] = next;
            this.spawnBuildSparks(w.x + (w.facingLeft ? -4 : 5), w.y - 4, activeTier, 4);
            if (prev < 1 && next >= 1) {
              this.onTierCompleted(activeTier);
            }
          }
          // Weighted hammer cycle: hold impact frame (index 2) longer!
          const prevFrame = w.animFrame;
          const frameDurations = [0.13, 0.11, 0.22, 0.12];
          w.animTimer += simDt;
          const curDur = frameDurations[w.animFrame % 4] ?? 0.14;
          if (w.animTimer >= curDur) {
            w.animTimer = 0;
            w.animFrame = (w.animFrame + 1) % WORKER_HAMMER.length;
            if (w.animFrame === 2 && prevFrame !== 2) {
              // Hammer strike spark!
              this.spawnBuildSparks(w.x + (w.facingLeft ? -4 : 6), w.y - 3, activeTier, 3);
            }
          }
          w.workTimer -= dt;
          if (w.workTimer <= 0) {
            w.phase = 'descend';
            w.targetX = ladderX;
          }
        }
      } else if (w.phase === 'descend') {
        if (w.y < 0) {
          const dx = ladderX - w.x;
          if (Math.abs(dx) > 3) {
            w.facingLeft = dx < 0;
            w.x += Math.sign(dx) * walkSpeed * dt;
            w.animTimer += dt * 9;
            w.animFrame = Math.floor(w.animTimer) % WORKER_WALK.length;
          } else {
            w.x = ladderX;
            w.y = Math.min(0, w.y + climbSpeed * dt);
            w.animTimer += dt * 8;
            w.animFrame = Math.floor(w.animTimer) % WORKER_CLIMB.length;
          }
        } else {
          w.y = 0;
          w.phase = 'fetch';
        }
      }
    }
  }

  // =========================================================================
  // 7-LAYER PARALLAX RENDERER (strictly integer art pixels)
  // =========================================================================
  public render(fb: Framebuffer): { cx: number; groundY: number } {
    const W = fb.w;
    const H = fb.h;
    const camInt = Math.round(this.camX);
    const cx = Math.floor(W / 2) - camInt;
    // Anchor groundY so core 270px composition centers nicely even on taller displays
    const groundY = Math.floor(H * 0.83);

    // LAYER 1: Stepped Sky + World-locked Bayer Dither + Sun/Moon/Stars
    this.drawSky(fb, groundY, camInt);

    // LAYER 2: Far Clouds & Distant Warsaw Skyline (parallax 0.12, low contrast, no outlines)
    this.drawFarWarsawHorizon(fb, groundY, camInt);

    // LAYER 3: Mid-ground Birch & Pine Forest (parallax 0.30)
    this.drawMidForest(fb, groundY, camInt);

    // LAYER 4: Meadow Ground, Supply Depots & Monument Plaza (parallax 1.0)
    this.drawMeadowAndDepots(fb, cx, groundY);

    // LAYER 5: Monument of Piotr + Scaffolding + Cranes (highest contrast!)
    drawMonument(fb, cx, groundY, this.monument, this.tod);

    // Workers (on meadow and scaffolding!)
    this.drawWorkers(fb, cx, groundY);

    // LAYER 6: Living Particles (sparks, dust, sauna steam, dusk fireflies) & Birds
    this.drawAmbientLife(fb, cx, groundY, camInt);

    // Stepped flat-ring lantern & photon lighting pass (Principle 4)
    applyMonumentLighting(fb, cx, groundY, this.monument, this.tod);

    // Foreground Reflective Vistula Pond (below groundY + 10)
    this.drawReflectivePond(fb, cx, groundY);

    // LAYER 7: Sparse dark foreground meadow reeds at far left/right (parallax 1.25, never blocking monument!)
    this.drawForegroundReeds(fb, cx, groundY, camInt);

    return { cx, groundY };
  }

  private drawSky(fb: Framebuffer, groundY: number, camInt: number): void {
    const skyH = groundY;
    const b1 = Math.floor(skyH * 0.28);
    const b2 = Math.floor(skyH * 0.56);
    const b3 = Math.floor(skyH * 0.80);

    fb.rect(0, 0, fb.w, b1, C.SKY_ZENITH);
    fb.ditherBand(b1 - 3, 6, C.SKY_ZENITH, C.SKY_MID, Math.round(camInt * 0.05));
    fb.rect(0, b1 + 3, fb.w, b2 - b1 - 3, C.SKY_MID);
    fb.ditherBand(b2 - 3, 6, C.SKY_MID, C.SKY_LOW, Math.round(camInt * 0.05));
    fb.rect(0, b2 + 3, fb.w, b3 - b2 - 3, C.SKY_LOW);
    fb.ditherBand(b3 - 3, 6, C.SKY_LOW, C.SKY_HORIZON, Math.round(camInt * 0.05));
    fb.rect(0, b3 + 3, fb.w, skyH - b3, C.SKY_HORIZON);

    // Twinkling pixel stars at night & late dusk
    if (this.tod === 'night' || this.tod === 'dusk') {
      const starCount = this.tod === 'night' ? 56 : 18;
      for (let i = 0; i < starCount; i++) {
        const sx = Math.floor(hash(i * 19.3) * fb.w);
        const sy = Math.floor(hash(i * 43.7) * (skyH * 0.68));
        const twinkle = Math.sin(this.monument.time * 2.2 + i * 3.1) > 0.45;
        const col = twinkle ? C.LANTERN_CORE : i % 3 === 0 ? C.CLOUD_LIT : C.SKY_HORIZON;
        fb.px(sx, sy, col);
        if (this.tod === 'night' && i % 9 === 0 && twinkle) {
          fb.px(sx - 1, sy, C.CLOUD_LIT);
          fb.px(sx + 1, sy, C.CLOUD_LIT);
          fb.px(sx, sy - 1, C.CLOUD_LIT);
          fb.px(sx, sy + 1, C.CLOUD_LIT);
        }
      }
    }

    // Sun or Crescent Moon (top-left consistent with Principle 4 One Light!)
    const sunX = Math.floor(fb.w * 0.16) - Math.round(camInt * 0.04);
    const sunY =
      this.tod === 'day'
        ? Math.floor(skyH * 0.22)
        : this.tod === 'dawn' || this.tod === 'dusk'
          ? Math.floor(skyH * 0.48)
          : Math.floor(skyH * 0.24);

    if (this.tod === 'night') {
      // Crisp pixel crescent moon
      fb.circle(sunX, sunY, 9, C.LANTERN_CORE);
      fb.circle(sunX + 4, sunY - 2, 8, C.SKY_ZENITH);
    } else {
      // Stepped solar halo + crisp disc (no smooth gradient!)
      fb.circle(sunX, sunY, 13, C.SKY_HORIZON);
      fb.circle(sunX, sunY, 9, C.LANTERN_GLOW);
      fb.circle(sunX, sunY, 6, C.LANTERN_CORE);
    }

    // Drifting pixel clouds (flat top-left sunlit clusters)
    for (const cl of this.clouds) {
      const cx = Math.floor(fb.w / 2 + cl.x - camInt * 0.08);
      const cy = cl.y;
      fb.rect(cx, cy + 4, cl.w, Math.floor(cl.h * 0.55), C.CLOUD_SHADE);
      fb.rect(cx + 4, cy + 1, cl.w - 10, Math.floor(cl.h * 0.6), C.CLOUD_LIT);
      fb.rect(cx + 10, cy - 2, Math.floor(cl.w * 0.45), 5, C.CLOUD_LIT);
      fb.hline(cx + 6, cy + Math.floor(cl.h * 0.55) + 3, cl.w - 8, C.CLOUD_SHADE);
    }
  }

  private drawFarWarsawHorizon(fb: Framebuffer, groundY: number, camInt: number): void {
    const ox = Math.floor(fb.w / 2) - Math.round(camInt * 0.12);
    const base = groundY - 22;

    // Gentle distant Mazovian hills
    for (let x = 0; x < fb.w; x++) {
      const wx = x - ox;
      const hill =
        Math.round(Math.sin(wx * 0.012) * 8 + Math.cos(wx * 0.027) * 4) + 10;
      fb.vline(x, base - hill, groundY - (base - hill), C.FAR_HILL);
    }

    // Subtle distant Warsaw skyline silhouette on left horizon (Palace of Culture & Old Town!)
    const pkx = ox - 150;
    const pky = base - 8;
    // Palace of Culture iconic stepped tower silhouette (extended cleanly down to groundY!)
    fb.rect(pkx - 16, pky - 12, 32, groundY - (pky - 12), C.FAR_CITY);
    fb.rect(pkx - 10, pky - 24, 20, 14, C.FAR_CITY);
    fb.rect(pkx - 6, pky - 36, 12, 14, C.FAR_CITY);
    fb.rect(pkx - 3, pky - 44, 6, 10, C.FAR_CITY);
    fb.vline(pkx, pky - 54, 12, C.FAR_CITY);
    // Flanking Warsaw towers & Old Town roofs (anchored solidly to groundY)
    fb.rect(pkx - 42, pky - 18, 12, groundY - (pky - 18), C.FAR_CITY);
    fb.rect(pkx - 28, pky - 10, 10, groundY - (pky - 10), C.FAR_CITY);
    fb.rect(pkx + 22, pky - 15, 14, groundY - (pky - 15), C.FAR_CITY);
    fb.rect(pkx + 40, pky - 22, 10, groundY - (pky - 22), C.FAR_CITY);
    // Tiny warm distant city window glints at dusk/night
    if (this.tod === 'night' || this.tod === 'dusk') {
      fb.px(pkx, pky - 54, C.AI_ROSE); // spire beacon
      fb.px(pkx - 2, pky - 30, C.LANTERN_GLOW);
      fb.px(pkx + 2, pky - 20, C.LANTERN_GLOW);
      fb.px(pkx - 38, pky - 12, C.LANTERN_GLOW);
      fb.px(pkx + 44, pky - 14, C.LANTERN_GLOW);
    }
  }

  private drawMidForest(fb: Framebuffer, groundY: number, camInt: number): void {
    const ox = Math.floor(fb.w / 2) - Math.round(camInt * 0.3);
    const treeBase = groundY - 4;
    const sway = Math.floor(this.monument.time * 1.4) % 4 === 0 ? 1 : 0;

    // Continuous pine & birch treeline band across the clearing
    for (let i = -22; i <= 22; i++) {
      const tx = ox + i * 22 + Math.round((hash(i * 11.7) - 0.5) * 8);
      if (tx < -24 || tx > fb.w + 24) continue;
      // Leave a natural open clearing framed right behind the monument center
      const distCenter = Math.abs(i * 22);
      const h = distCenter < 75 ? 18 + Math.floor(hash(i * 5) * 10) : 28 + Math.floor(hash(i * 7) * 20);

      if (i % 3 === 0) {
        // Organic distant birch cluster (irregular multi-lobe silhouette, never lollipop!)
        fb.vline(tx, treeBase - h, h, C.MID_TREE_LIT);
        fb.circle(tx - 4 + sway, treeBase - h + 4, 6, C.MID_TREE_DARK);
        fb.circle(tx + 4 + sway, treeBase - h + 5, 5, C.MID_TREE_DARK);
        fb.circle(tx + sway, treeBase - h - 2, 6, C.MID_TREE_DARK);
        fb.circle(tx - 3 + sway, treeBase - h + 1, 5, C.MID_TREE_LIT);
        fb.circle(tx - 1 + sway, treeBase - h - 4, 4, C.MID_TREE_LIT);
      } else {
        // Layered conifer / Polish pine triangle tiers
        for (let row = 0; row < h; row++) {
          const half = Math.max(1, Math.floor((row / h) * 9) - ((row % 6 === 0) ? 2 : 0));
          const py = treeBase - h + row;
          fb.hline(tx - half, py, half * 2, C.MID_TREE_DARK);
          fb.hline(tx - half, py, Math.max(1, half - 1), C.MID_TREE_LIT);
        }
      }
    }
  }

  private drawMeadowAndDepots(fb: Framebuffer, cx: number, groundY: number): void {
    // Meadow turf strip behind & around monument plaza
    fb.rect(0, groundY - 4, fb.w, 16, C.LEAF_MID);
    fb.hline(0, groundY - 4, fb.w, C.LEAF_LIT);
    fb.rect(0, groundY + 4, fb.w, 8, C.LEAF_PINE);

    // Sunlit grass tufts & tiny meadow wildflowers
    for (let i = -30; i <= 30; i++) {
      const gx = cx + i * 14 + Math.round(hash(i * 9) * 7);
      if (gx < 0 || gx >= fb.w) continue;
      if (Math.abs(gx - cx) < 96) continue;
      fb.vline(gx, groundY - 6, 3, C.LEAF_LIT);
      fb.px(gx + 1, groundY - 5, C.LEAF_TIP);
      if (i % 5 === 0) fb.px(gx + 3, groundY - 5, C.LANTERN_GLOW);
    }

    // Stone Monument Plaza apron under Tier I
    fb.rect(cx - 102, groundY - 1, 204, 6, C.STONE_MID);
    fb.hline(cx - 102, groundY - 1, 204, C.STONE_HIGH);
    fb.hline(cx - 102, groundY + 4, 204, C.STONE_DARK);
    // Plaza paving stone seams
    for (let px = cx - 96; px < cx + 96; px += 12) {
      fb.vline(px, groundY, 4, C.STONE_SHADE);
    }

    // Foreground meadow birch trees framing the clearing (organic multi-cluster crowns!)
    const sway = Math.floor(this.monument.time * 1.8) % 4 === 0 ? 1 : 0;
    const birchSpecs: Array<[number, number]> = [
      [cx - 182, 46],
      [cx - 160, 38],
      [cx + 160, 39],
      [cx + 184, 47],
    ];
    for (let bi = 0; bi < birchSpecs.length; bi++) {
      const [bx, bh] = birchSpecs[bi]!;
      const s = bi % 2 === 0 ? sway : -sway;
      // Tapered white birch trunk with flared roots & dark bark dashes
      fb.rect(bx - 1, groundY - 2, 4, 2, C.STONE_LIT);
      for (let i = 0; i < bh; i++) {
        const lean = i > bh * 0.55 ? s : 0;
        const w = i < 10 ? 3 : 2;
        fb.hline(bx + lean, groundY - i, w, C.BIRCH_WHITE);
        fb.px(bx + w - 1 + lean, groundY - i, i % 4 === 0 ? C.INK_PLUM : C.STONE_MID);
        if (i % 5 === 2) fb.px(bx + lean, groundY - i, C.INK_SLATE);
      }
      // Small Y-branches peeking into canopy
      const ty = groundY - bh;
      fb.line(bx + s, ty + 10, bx - 6 + s, ty + 4, C.BIRCH_WHITE);
      fb.line(bx + 1 + s, ty + 8, bx + 6 + s, ty + 3, C.STONE_LIT);

      // Irregular sculpted pixel-art foliage lobes (deep shadow -> pine -> mid -> lit -> sunlit tips)
      const lobes: Array<[number, number, number]> = [
        [-7 + s, 3, 6],
        [6 + s, 5, 6],
        [0 + s, -2, 7],
        [-5 + s, -5, 5],
        [4 + s, -4, 5],
        [-1 + s, -8, 4],
      ];
      for (const [dx, dy, r] of lobes) {
        fb.circle(bx + dx + 1, ty + dy + 2, r, C.LEAF_DEEP);
      }
      for (const [dx, dy, r] of lobes) {
        fb.circle(bx + dx + 1, ty + dy + 1, Math.max(2, r - 1), C.LEAF_PINE);
      }
      for (const [dx, dy, r] of lobes) {
        fb.circle(bx + dx, ty + dy, Math.max(2, r - 1), C.LEAF_MID);
      }
      for (const [dx, dy, r] of lobes) {
        fb.circle(bx + dx - 1, ty + dy - 1, Math.max(1, r - 3), C.LEAF_LIT);
      }
      // Sunlit top-left leaf clusters & delicate hanging birch twigs
      fb.rect(bx - 7 + s, ty - 7, 3, 2, C.LEAF_TIP);
      fb.rect(bx - 3 + s, ty - 10, 3, 2, C.LEAF_TIP);
      fb.rect(bx - 11 + s, ty, 2, 2, C.LEAF_LIT);
      fb.vline(bx - 9 + s, ty + 7, 4, C.LEAF_PINE);
      fb.vline(bx + 9 + s, ty + 8, 3, C.LEAF_DEEP);
    }

    // Left Supply Depot: Sandstone Ashlar Stack & Wooden Crate
    const ldx = cx - 144;
    fb.bevelBox(ldx, groundY - 10, 14, 10, C.STONE_MID, C.STONE_HIGH, C.STONE_DARK);
    fb.bevelBox(ldx + 12, groundY - 6, 12, 6, C.STONE_LIT, C.STONE_HIGH, C.STONE_SHADE);
    fb.bevelBox(ldx + 3, groundY - 16, 10, 6, C.STONE_LIT, C.STONE_HIGH, C.STONE_SHADE);

    // Right Supply Depot: Brass Optics & Birch Timber Yard
    const rdx = cx + 124;
    fb.bevelBox(rdx, groundY - 8, 14, 8, C.WOOD_MID, C.WOOD_LIT, C.WOOD_DARK);
    fb.bevelBox(rdx + 12, groundY - 6, 12, 6, C.BRASS_MID, C.BRASS_LIT, C.BRASS_DARK);
    fb.rect(rdx + 15, groundY - 4, 6, 2, C.PHOTON_AQUA);
    // Birch log stack
    for (let lx = 0; lx < 3; lx++) {
      fb.rect(rdx + 2 + lx * 4, groundY - 11, 3, 3, C.BIRCH_WHITE);
      fb.px(rdx + 3 + lx * 4, groundY - 10, C.WOOD_MID);
    }
  }

  private drawWorkers(fb: Framebuffer, cx: number, groundY: number): void {
    const activeTier = Math.max(0, this.getActiveTierIndex());
    const cargo = CARGO_SPRITES[activeTier] ?? CARGO_SPRITES[0]!;

    for (const w of this.workers) {
      const wx = Math.round(cx + w.x) - 5;
      const wy = Math.round(groundY + w.y) - 12;
      const remap = WORKER_REMAPS[w.remapIdx];

      if (w.phase === 'climb' || (w.phase === 'descend' && w.y < 0)) {
        const spr = WORKER_CLIMB[w.animFrame % WORKER_CLIMB.length]!;
        fb.blit(spr, wx, wy, false, remap);
      } else if (w.phase === 'work' && Math.abs(w.targetX - w.x) <= 3) {
        const spr = WORKER_HAMMER[w.animFrame % WORKER_HAMMER.length]!;
        fb.blit(spr, wx - 1, wy, w.facingLeft, remap);
      } else {
        const spr = WORKER_WALK[w.animFrame % WORKER_WALK.length]!;
        fb.blit(spr, wx, wy, w.facingLeft, remap);
      }

      if (w.carrying) {
        fb.blit(cargo, wx + 2, wy - 4);
      }
    }
  }

  private drawAmbientLife(
    fb: Framebuffer,
    cx: number,
    groundY: number,
    camInt: number,
  ): void {
    // Daytime & dawn/dusk sky swallows
    if (this.tod !== 'night') {
      for (const b of this.birds) {
        const bx = Math.floor(fb.w / 2 + b.x - camInt * 0.25);
        const by = Math.round(b.y + Math.sin(b.phase * 0.4) * 3);
        const frame = BIRD_FRAMES[Math.floor(b.phase) % BIRD_FRAMES.length]!;
        fb.blit(frame, bx, by, b.vx < 0);
      }
    }

    // Particles (strictly whole pixels, stepped palette colors, zero alpha!)
    for (const p of this.particles) {
      const u = Math.min(0.999, p.life / p.maxLife);
      const col = p.ramp[Math.floor(u * p.ramp.length)] ?? p.ramp[p.ramp.length - 1] ?? C.LANTERN_CORE;
      const px = Math.round(cx + p.x);
      const py = Math.round(groundY + p.y);
      if (p.size === 2) {
        fb.rect(px, py, 2, 2, col);
      } else {
        fb.px(px, py, col);
      }
    }
  }

  // Shimmering Vistula pond below the meadow reflecting the actual Monument & lanterns!
  private drawReflectivePond(fb: Framebuffer, cx: number, groundY: number): void {
    const waterTop = groundY + 11;
    if (waterTop >= fb.h) return;

    // Pond bank stone/moss edge with natural shoreline ripples
    fb.hline(0, waterTop - 2, fb.w, C.LEAF_DEEP);
    fb.hline(0, waterTop - 1, fb.w, C.WOOD_DARK);
    fb.hline(0, waterTop, fb.w, C.WATER_DEEP);
    // Occasional bank pebbles along the shore
    for (let px = 12; px < fb.w - 12; px += 23) {
      fb.rect(px, waterTop - 2, 3, 2, C.STONE_SHADE);
      fb.px(px, waterTop - 2, C.STONE_LIT);
    }

    // Map reflected monument/sky palette indices cleanly into serene water tones
    const reflectColor = (src: number): number => {
      if (src === C.LANTERN_CORE || src === C.LANTERN_GLOW || src === C.BRASS_LIT) return C.LANTERN_GLOW;
      if (src === C.PHOTON_CORE || src === C.PHOTON_AQUA || src === C.PHOTON_CYAN) return C.PHOTON_CYAN;
      if (src === C.AI_SPARK || src === C.AI_ROSE) return C.AI_PLUM;
      if (src === C.STONE_HIGH || src === C.STONE_LIT || src === C.STONE_MID || src === C.BIRCH_WHITE) return C.WATER_MID;
      if (src === C.SKY_HORIZON || src === C.CLOUD_LIT || src === C.SKY_LOW) return C.WATER_MID;
      if (src === C.SKY_MID || src === C.SKY_ZENITH || src === C.LEAF_MID || src === C.LEAF_PINE || src === C.LEAF_LIT) return C.WATER_DEEP;
      return C.INK_PLUM;
    };

    const t = this.monument.time;
    for (let y = waterTop + 1; y < fb.h; y++) {
      const depth = y - waterTop;
      // Compressed vertical reflection sampling above groundY
      const srcY = Math.max(0, groundY - Math.floor(depth * 2.6));
      const waveShift = Math.round(Math.sin(depth * 0.65 + t * 2.8) * 1.4);
      const isHighlightRow = (depth + Math.floor(t * 2)) % 5 === 0;

      for (let x = 0; x < fb.w; x++) {
        // Subtle meadow shore edges on far left/right
        const shoreEdge = Math.abs(x - cx) > 195 + Math.round(Math.sin(y * 0.4) * 5);
        if (shoreEdge) {
          fb.px(x, y, depth < 6 ? C.LEAF_PINE : C.LEAF_DEEP);
          continue;
        }
        const sx = Math.max(0, Math.min(fb.w - 1, x + waveShift));
        const sampled = fb.getPx(sx, srcY);
        let col = reflectColor(sampled);
        if (
          isHighlightRow &&
          col === C.WATER_MID &&
          hash((x >> 2) * 13.7 + depth * 3.1 + Math.floor(t * 2)) > 0.89
        ) {
          col = C.PHOTON_CYAN;
        }
        fb.px(x, y, col);
      }
    }
  }

  // Sparse dark foreground reeds/cat-tails at far viewport edges (scroll 1.25, never obscuring monument!)
  private drawForegroundReeds(
    fb: Framebuffer,
    _cx: number,
    groundY: number,
    camInt: number,
  ): void {
    const shift = Math.round(camInt * 0.25);
    const sway = Math.floor(this.monument.time * 1.6) % 4 === 0 ? 1 : 0;
    const reedPositions = [10 - shift, 18 - shift, 27 - shift, fb.w - 28 - shift, fb.w - 19 - shift, fb.w - 10 - shift];
    for (let i = 0; i < reedPositions.length; i++) {
      const rx = reedPositions[i]!;
      if (rx < -4 || rx >= fb.w + 4) continue;
      const h = 18 + (i % 3) * 7;
      for (let k = 0; k < h; k++) {
        const lean = k > h * 0.5 ? sway : 0;
        fb.px(rx + lean, fb.h - 1 - k, C.INK_DEEP);
        if (k < h - 4) fb.px(rx + 1 + lean, fb.h - 1 - k, C.LEAF_DEEP);
      }
      // Cattail head
      if (i % 2 === 0) {
        fb.rect(rx - 1 + sway, fb.h - h - 2, 3, 5, C.WOOD_DARK);
      }
    }
    // Keep parameter used cleanly
    void groundY;
  }
}
