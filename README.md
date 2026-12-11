# Monument of Piotr Migdał — Building monuments (Day 11)

An entry for [Advent of AI Slop](https://advent-of-slop.quesma.com) (Day 11: **Building monuments**, December 2026).

![Preview](public/preview.png)

## What was built

A strict real pixel-art side-view parallax construction scene raising a four-tier **Monument of Piotr Migdał** in a birch clearing across from Warsaw:

1. **Tier I — Warsaw & Physics Base**: sandstone ashlar plinth, Warsaw-brick pilasters, arched entry lantern, carved wavefunction crest, and Old Town / Vistula relief.
2. **Tier II — Quantum Photons Hall**: brass-and-slate observatory housing an animated Mach-Zehnder interferometer (beam splitters, 45° mirrors, toggleable phase crystal, and superposed photon packets), inspired by *Quantum Game with Photons*.
3. **Tier III — AI & Coding-Agents Spire**: twin gothic-tech arches featuring a live animated training/validation loss-curve relief (`livelossplot` homage), pulsing neural-net graph, and hovering coding-agent drones.
4. **Tier IV — Sauna & Balfolk Summit**: cantilevered cedar terrace with a glowing timber sauna cabin, rising stepped pixel steam, sky-pond flanked by swaying birches, and lantern-lit balfolk/fusion dancers.

### Controls

- **Click monument / `+ BUILD` / `Space`**: boost active construction with chisel sparks, or click any completed tier to trigger its interactive mechanism (wave ripple, quantum phase flip, fresh training epoch, or sauna steam & balfolk spin).
- **Drag horizontally / `←` `→`**: pan across the 7 parallax layers.
- **`DAY` / `DUSK` / `NIGHT` / `DAWN` (`T`)**: swap the entire 48-color palette LUT.
- **`1`–`4` or bottom tier chips**: inspect each tier.
- **`FINISH` (`C`) / `REBUILD` (`R`)**: jump to the completed monument or rebuild from the foundation.

### Real pixel-art craft

Built strictly to the 8 principles from Mopan's pixel-art guide:

- **One grid (`480×270` core)** rendered onto an indexed `Uint8Array` framebuffer and integer-scaled (`image-rendering: pixelated`), expanding the viewport to show more world rather than stretching — **0 mixels**.
- **One 48-color palette** per time of day with hue-shifted material ramps (cool violet shadows, warm ochre/cream highlights) and world-locked Bayer dithering.
- **One top-left light direction** with selective outlines and flat stepped light rings (strictly in-palette, zero alpha gradients).
- **Custom bitmap pixel font** (including Polish `Ł`) rendered directly onto the framebuffer.
- **Fixed-timestep 60 Hz simulation** with whole-pixel, frame-by-frame worker, dancer, bird, and crane motion.

## Sources

- Pixel-art craft guidelines: [How to Make Real Pixel Art Games with AI — Mopan](https://mopan.ai/blog/how-to-make-real-pixel-art-games-with-ai)
- Biographical & project references for Piotr Migdał: [p.migdal.pl](https://p.migdal.pl), [Quantum Flytrap / Quantum Game with Photons](https://quantumflytrap.com), [Quesma](https://quesma.com)
- Template & calendar: [Advent of AI Slop](https://advent-of-slop.quesma.com)

All visuals, sprites, palettes, and the bitmap font are procedurally authored in TypeScript with zero external image or font assets.

## How it was made

- **Agent**: Antigravity
- **Model**: Gemini 4 (High)
- **Process**: Planned interactively from a web search of Piotr Migdał and the Mopan pixel-art craft guide, built in TypeScript + Vite with a custom indexed-palette framebuffer, visually inspected and audited via headless Chrome screenshots (verified 47/48 unique colors and 0 mixels across the 1200×630 frame), then polished in a second pass.
- **Tokens**: One interactive session (planning, implementation, visual audit & polish pass).

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/
```
