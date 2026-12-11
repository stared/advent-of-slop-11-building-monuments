// Handcrafted pixel-art sprites lit from top-left with selective outlines.
// Principle 4 (One Light) & Principle 6 (Frame-by-frame motion in whole pixels).

import { makeSprite } from './framebuffer';
import type { Sprite } from './framebuffer';
import { C } from './palette';

const WORKER_LEGEND: Record<string, number> = {
  k: C.INK_DEEP,
  p: C.INK_PLUM,
  h: C.LANTERN_GLOW, // cap lit
  H: C.BRASS_MID,    // cap shade
  s: C.SKIN_LIT,     // skin lit
  S: C.WOOD_LIT,     // skin shade
  t: C.PHOTON_CYAN,  // tunic lit (swappable per worker role!)
  T: C.WATER_MID,    // tunic shade
  o: C.INK_SLATE,    // overalls/pants
  b: C.WOOD_DARK,    // boots
  m: C.STONE_HIGH,   // mallet head
  w: C.WOOD_LIT,     // mallet handle
};

// 6-frame walk cycle (10x13 px) — clear silhouettes, top-left lighting
export const WORKER_WALK: readonly Sprite[] = [
  makeSprite([
    '...hhH....',
    '..hHHHp...',
    '...ssS....',
    '...sSp....',
    '..tttTp...',
    '.stTTtTp..',
    '.stTTTtp..',
    '..toooTp..',
    '...ooop...',
    '..oo..oo..',
    '..o....o..',
    '.bb....bb.',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '..........',
    '...hhH....',
    '..hHHHp...',
    '...ssS....',
    '...sSp....',
    '..tttTp...',
    '..tTTTtp..',
    '..stTTsp..',
    '...ooop...',
    '...o.oo...',
    '...o..o...',
    '..bb..bb..',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '...hhH....',
    '..hHHHp...',
    '...ssS....',
    '...sSp....',
    '..tttTp...',
    '..tTTTtp..',
    '..tTTstp..',
    '...ooop...',
    '...ooo....',
    '...ooo....',
    '...oo.....',
    '...bb.....',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '...hhH....',
    '..hHHHp...',
    '...ssS....',
    '...sSp....',
    '..tttTp...',
    '.stTTtTp..',
    '..tTTTsp..',
    '..toooTp..',
    '...ooop...',
    '..oo..oo..',
    '.oo....o..',
    '.bb....bb.',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '..........',
    '...hhH....',
    '..hHHHp...',
    '...ssS....',
    '...sSp....',
    '..tttTp...',
    '..tTTTtp..',
    '..tTTstp..',
    '...ooop...',
    '...oo.o...',
    '..o...o...',
    '..bb..bb..',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '...hhH....',
    '..hHHHp...',
    '...ssS....',
    '...sSp....',
    '..tttTp...',
    '..tTTTtp..',
    '..stTTtp..',
    '...ooop...',
    '...ooo....',
    '...ooo....',
    '....oo....',
    '....bb....',
    '..........',
  ], WORKER_LEGEND),
];

// 4-frame ladder climb cycle (10x13 px)
export const WORKER_CLIMB: readonly Sprite[] = [
  makeSprite([
    '.s.hhH....',
    '.t.hHHp...',
    '..tTTTp...',
    '..tTTTs...',
    '..tTTTt...',
    '...ooop...',
    '..oo..o...',
    '..b...o...',
    '......b...',
    '..........',
    '..........',
    '..........',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '...hhH....',
    '..hHHHp...',
    '.stTTts...',
    '..tTTTt...',
    '..tTTTp...',
    '...ooop...',
    '..oo.oo...',
    '..b...b...',
    '..........',
    '..........',
    '..........',
    '..........',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '...hhH.s..',
    '..hHHp.t..',
    '..tTTTp...',
    '.stTTTp...',
    '..tTTTt...',
    '...ooop...',
    '..o..oo...',
    '..o...b...',
    '..b.......',
    '..........',
    '..........',
    '..........',
    '..........',
  ], WORKER_LEGEND),
  makeSprite([
    '...hhH....',
    '..hHHHp...',
    '.stTTts...',
    '..tTTTt...',
    '..tTTTp...',
    '...ooop...',
    '..oo.oo...',
    '..b...b...',
    '..........',
    '..........',
    '..........',
    '..........',
    '..........',
  ], WORKER_LEGEND),
];

// 4-frame hammering cycle (12x13 px): windup -> high -> IMPACT -> recovery
export const WORKER_HAMMER: readonly Sprite[] = [
  makeSprite([
    '....hhH.....',
    '...hHHHp....',
    '....ssS.....',
    '.mm.sSp.....',
    '.mmwtttTp...',
    '...stTTTtp..',
    '....tTTTtp..',
    '....oooop...',
    '...oo..oo...',
    '...o....o...',
    '..bb....bb..',
    '............',
    '............',
  ], WORKER_LEGEND),
  makeSprite([
    '....mm......',
    '....mmw.....',
    '....hhHw....',
    '...hHHHps...',
    '....ssSt....',
    '....sSpt....',
    '...tttTp....',
    '...tTTTtp...',
    '....oooop...',
    '...oo..oo...',
    '...o....o...',
    '..bb....bb..',
    '............',
  ], WORKER_LEGEND),
  // Impact frame (held longer for satisfying weight!)
  makeSprite([
    '............',
    '....hhH.....',
    '...hHHHp....',
    '....ssS.....',
    '....sSp.....',
    '...tttTTsww.',
    '...tTTTt..mm',
    '...tTTTt..mm',
    '....oooop...',
    '...oo..oo...',
    '...o....o...',
    '..bb....bb..',
    '............',
  ], WORKER_LEGEND),
  makeSprite([
    '............',
    '....hhH.....',
    '...hHHHp....',
    '....ssS.....',
    '....sSp.....',
    '...tttTp.mm.',
    '...tTTTtsw..',
    '....tTTtp...',
    '....oooop...',
    '...oo..oo...',
    '...o....o...',
    '..bb....bb..',
    '............',
  ], WORKER_LEGEND),
];

// Cargo blocks carried by workers (6x5 px)
const CARGO_LEGEND: Record<string, number> = {
  s: C.STONE_HIGH,
  S: C.STONE_MID,
  d: C.STONE_DARK,
  b: C.BRASS_LIT,
  B: C.BRASS_DARK,
  c: C.PHOTON_AQUA,
  C: C.PHOTON_CYAN,
  r: C.AI_SPARK,
  R: C.AI_ROSE,
  a: C.AI_DARK,
  w: C.WOOD_LIT,
  W: C.WOOD_MID,
  u: C.WOOD_DARK,
  v: C.BIRCH_WHITE,
};

export const CARGO_SPRITES: readonly Sprite[] = [
  // Tier 0: Sandstone ashlar block
  makeSprite([
    'sssssS',
    'sSSSSd',
    'sSSSSd',
    'Sdddd.',
    '......',
  ], CARGO_LEGEND),
  // Tier 1: Brass optical prism crate
  makeSprite([
    'bbbbbB',
    'bcCcbB',
    'bCcCbB',
    'BBBBBB',
    '......',
  ], CARGO_LEGEND),
  // Tier 2: Glowing AI / neural logic block
  makeSprite([
    'aarrra',
    'arRRra',
    'aRcCra',
    'aaaaaa',
    '......',
  ], CARGO_LEGEND),
  // Tier 3: Birch timber bundle
  makeSprite([
    'vvvvvW',
    'vwvvvW',
    'wwWWWu',
    'uuuuuu',
    '......',
  ], CARGO_LEGEND),
];

// Balfolk / Fusion summit dancers (9x12 px, 6 frames with flowing folk scarf!)
const DANCER_LEGEND: Record<string, number> = {
  k: C.INK_PLUM,
  h: C.WOOD_DARK,
  s: C.SKIN_LIT,
  r: C.AI_ROSE,
  R: C.AI_SPARK,
  g: C.LEAF_LIT,
  G: C.LEAF_PINE,
  w: C.STONE_HIGH,
  b: C.WOOD_MID,
};

export const DANCER_FRAMES: readonly Sprite[] = [
  makeSprite([
    '...hh....',
    '...ss....',
    '.RRrr....',
    '..sgggs..',
    '...gGg...',
    '..ggGgg..',
    '..gGGgg..',
    '...w.w...',
    '..k...k..',
    '.........',
  ], DANCER_LEGEND),
  makeSprite([
    '.........',
    '...hh....',
    '...ss....',
    '..RrrR...',
    '..sgggs..',
    '...gGg...',
    '..ggGgg..',
    '...ww....',
    '...k.k...',
    '.........',
  ], DANCER_LEGEND),
  makeSprite([
    '...hh....',
    '...ss....',
    '...rrRR..',
    '.s.ggg.s.',
    '...gGg...',
    '..ggGgg..',
    '..gGGgg..',
    '..w...w..',
    '..k...k..',
    '.........',
  ], DANCER_LEGEND),
  makeSprite([
    '...hh....',
    '...ss....',
    '...rrrR..',
    '..sgggs..',
    '...gGg...',
    '..gGGGg..',
    '...w.w...',
    '...k.k...',
    '.........',
    '.........',
  ], DANCER_LEGEND),
  makeSprite([
    '.........',
    '...hh....',
    '...ss....',
    '.Rrrr....',
    '.s.ggg.s.',
    '...gGg...',
    '..ggGgg..',
    '..w..w...',
    '.k...k...',
    '.........',
  ], DANCER_LEGEND),
  makeSprite([
    '...hh....',
    '...ss....',
    '..RRr....',
    '..sgggs..',
    '...gGg...',
    '..gGGGg..',
    '...ww....',
    '...kk....',
    '.........',
    '.........',
  ], DANCER_LEGEND),
];

// Coding-agent mini-drone (7x6 px, 4 frames) hovering near Tier 3 AI spire
const DRONE_LEGEND: Record<string, number> = {
  k: C.INK_DEEP,
  s: C.STONE_LIT,
  c: C.PHOTON_AQUA,
  C: C.PHOTON_CORE,
  r: C.AI_ROSE,
  R: C.AI_SPARK,
};

export const AGENT_DRONE: readonly Sprite[] = [
  makeSprite([
    '..sss..',
    '.sCcck.',
    'ssccrsk',
    '.skkks.',
    '..c.c..',
    '.......',
  ], DRONE_LEGEND),
  makeSprite([
    '..sss..',
    '.scCck.',
    'ssccRsk',
    '.skkks.',
    '...c...',
    '.......',
  ], DRONE_LEGEND),
  makeSprite([
    '..sss..',
    '.sccCk.',
    'ssCcrsk',
    '.skkks.',
    '..r.r..',
    '.......',
  ], DRONE_LEGEND),
  makeSprite([
    '..sss..',
    '.scCck.',
    'ssccrsk',
    '.skkks.',
    '..c.c..',
    '.......',
  ], DRONE_LEGEND),
];

// Sky swallow (7x5 px, 3 frames)
const BIRD_LEGEND: Record<string, number> = {
  d: C.INK_SLATE,
  l: C.STONE_MID,
};

export const BIRD_FRAMES: readonly Sprite[] = [
  makeSprite([
    'd.....d',
    '.d...d.',
    '..dld..',
    '.......',
    '.......',
  ], BIRD_LEGEND),
  makeSprite([
    '.......',
    'dd...dd',
    '..dld..',
    '.......',
    '.......',
  ], BIRD_LEGEND),
  makeSprite([
    '.......',
    '..dld..',
    '.d...d.',
    'd.....d',
    '.......',
  ], BIRD_LEGEND),
];

// Worker tunic color remaps so crew has varied, harmonious outfits
export const WORKER_REMAPS: readonly Record<number, number>[] = [
  {}, // Cyan tunic
  { [C.PHOTON_CYAN]: C.BRICK_LIT, [C.WATER_MID]: C.BRICK_MID, [C.LANTERN_GLOW]: C.STONE_HIGH }, // Brick red tunic
  { [C.PHOTON_CYAN]: C.LEAF_LIT, [C.WATER_MID]: C.LEAF_PINE }, // Sage green tunic
  { [C.PHOTON_CYAN]: C.AI_ROSE, [C.WATER_MID]: C.AI_PLUM, [C.LANTERN_GLOW]: C.PHOTON_AQUA }, // Rose-violet tunic
];
