// 48-color master indexed palette with hue-shifted ramps and 4 time-of-day LUTs.
// Principle 3 (One Palette): every pixel on screen is one of these 48 indices.
// Shadows shift cool (violet/indigo); highlights shift warm (ochre/cream).

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export const TIME_ORDER: readonly TimeOfDay[] = ['day', 'dusk', 'night', 'dawn'] as const;

export const TIME_LABELS: Record<TimeOfDay, string> = {
  dawn: 'DAWN',
  day: 'DAY',
  dusk: 'DUSK',
  night: 'NIGHT',
};

// Semantic palette indices (0..47)
export const C = {
  // Ramp 0: Deep Ink & Shadow Outlines (0..3)
  INK_DEEP: 0,
  INK_PLUM: 1,
  INK_SLATE: 2,
  INK_WARM: 3,

  // Ramp 1: Sky & Atmospheric Layers (4..9)
  SKY_ZENITH: 4,
  SKY_MID: 5,
  SKY_LOW: 6,
  SKY_HORIZON: 7,
  CLOUD_SHADE: 8,
  CLOUD_LIT: 9,

  // Ramp 2: Far Parallax / Haze Silhouettes (10..13)
  FAR_CITY: 10,
  FAR_HILL: 11,
  MID_TREE_DARK: 12,
  MID_TREE_LIT: 13,

  // Ramp 3: Warsaw Sandstone & Masonry (14..18)
  STONE_DARK: 14,
  STONE_SHADE: 15,
  STONE_MID: 16,
  STONE_LIT: 17,
  STONE_HIGH: 18,

  // Ramp 4: Warsaw Brick & Terracotta (19..22)
  BRICK_DARK: 19,
  BRICK_MID: 20,
  BRICK_LIT: 21,
  BRICK_HIGH: 22,

  // Ramp 5: Timber, Scaffolding & Birch Bark (23..27)
  WOOD_DARK: 23,
  WOOD_SHADE: 24,
  WOOD_MID: 25,
  WOOD_LIT: 26,
  BIRCH_WHITE: 27,

  // Ramp 6: Brass, Gold & Lantern Light (28..32)
  BRASS_DARK: 28,
  BRASS_MID: 29,
  BRASS_LIT: 30,
  LANTERN_GLOW: 31,
  LANTERN_CORE: 32,

  // Ramp 7: Birch Foliage, Pine & Meadow (33..37)
  LEAF_DEEP: 33,
  LEAF_PINE: 34,
  LEAF_MID: 35,
  LEAF_LIT: 36,
  LEAF_TIP: 37,

  // Ramp 8: Quantum Photons & Pond Water (38..42)
  WATER_DEEP: 38,
  WATER_MID: 39,
  PHOTON_CYAN: 40,
  PHOTON_AQUA: 41,
  PHOTON_CORE: 42,

  // Ramp 9: AI / Neural / Balfolk Accent (43..47)
  AI_DARK: 43,
  AI_PLUM: 44,
  AI_ROSE: 45,
  AI_SPARK: 46,
  SKIN_LIT: 47,
} as const;

export type ColorIndex = (typeof C)[keyof typeof C];

// 48-color hex tables for each time of day.
// Every ramp preserves luminance hierarchy while shifting atmosphere naturally.
const HEX_PALETTES: Record<TimeOfDay, readonly string[]> = {
  day: [
    // 0..3: Ink & darks (deep violet-black -> warm charcoal)
    '#141020', '#241c35', '#382f4e', '#524669',
    // 4..9: Sky & clouds (soft cerulean zenith -> warm horizon mist)
    '#4f79b8', '#6e9cd0', '#96bde0', '#c9dfea', '#b6c9dc', '#f6f2e4',
    // 10..13: Atmospheric far/mid parallax (low contrast, hazy)
    '#7c9bc2', '#6989ad', '#486b7a', '#648b8c',
    // 14..18: Sandstone (cool violet shadow -> sunlit limestone)
    '#4c4057', '#756377', '#a68f8c', '#d1b99e', '#efe0c2',
    // 19..22: Warsaw Brick (plum-red -> coral highlight)
    '#522436', '#853844', '#b8544b', '#df7e63',
    // 23..27: Timber & Birch (deep umber -> golden pine -> birch bark)
    '#3d272c', '#663f38', '#966146', '#c68c59', '#ebe3d3',
    // 28..32: Brass & Lantern (bronze -> bright gold -> warm cream)
    '#6b4b2a', '#a37735', '#d6a846', '#f2cf66', '#fff3c4',
    // 33..37: Foliage & Meadow (spruce-teal -> sunlit chartreuse)
    '#1e3b3b', '#2e5749', '#4a7a52', '#77a359', '#adc96b',
    // 38..42: Pond Water & Quantum Photons (deep teal -> ice cyan)
    '#244866', '#386e8f', '#36a8b8', '#75dfd9', '#d9fff8',
    // 43..47: AI / Neural / Balfolk & Skin
    '#3d204d', '#75336c', '#c74c74', '#f28c9c', '#f2c29b',
  ],

  dusk: [
    // 0..3: Ink & darks
    '#120d1f', '#211733', '#36264d', '#503b66',
    // 4..9: Golden-violet sunset sky
    '#38346e', '#63437d', '#a65978', '#e38c6b', '#875778', '#f7be8b',
    // 10..13: Atmospheric far/mid parallax
    '#664c78', '#523c69', '#383254', '#504766',
    // 14..18: Sandstone warmed by sunset
    '#3b2c4a', '#614663', '#946d75', '#c79685', '#ebd0ae',
    // 19..22: Brick
    '#471c33', '#782c42', '#ad454c', '#db7463',
    // 23..27: Timber & Birch
    '#301d2b', '#573138', '#854e45', '#b87958', '#e3cfb8',
    // 28..32: Brass & Warm Lanterns (luminous against dusk!)
    '#634128', '#9c6a32', '#d99c3f', '#f7cb5e', '#fff5c2',
    // 33..37: Foliage & Meadow (cooler shadows, warm rim)
    '#1a2b36', '#284245', '#3e614e', '#668757', '#9eb066',
    // 38..42: Water & Photons (glowing vivid cyan)
    '#223557', '#385278', '#30a4b8', '#70e6e0', '#dbfff9',
    // 43..47: AI / Neural / Balfolk & Skin
    '#361847', '#732b6e', '#cf4879', '#ff8ca8', '#edb58c',
  ],

  night: [
    // 0..3: Deep starry night ink
    '#0b0917', '#161229', '#252040', '#39335c',
    // 4..9: Midnight indigo sky & moonlit clouds
    '#131836', '#1e284f', '#2b3d69', '#3f5885', '#2c3c63', '#8ca6cc',
    // 10..13: Moonlit silhouette horizon
    '#212c52', '#1a2445', '#15243b', '#223852',
    // 14..18: Moonlit cool sandstone
    '#26233d', '#3e3b5c', '#5e5c7d', '#8687a6', '#bac0d6',
    // 19..22: Night brick
    '#30172b', '#52243b', '#7a3548', '#a8535d',
    // 23..27: Night timber & birch
    '#211626', '#3b2636', '#5c3c44', '#855c58', '#b9bdd1',
    // 28..32: Bright brass & glowing lantern firelight (high contrast!)
    '#5c3b24', '#99642e', '#de9c3a', '#ffd059', '#fff7cc',
    // 33..37: Moonlit pines & meadow
    '#101d2b', '#192e3b', '#27474d', '#3e6963', '#67947d',
    // 38..42: Night water & bright quantum cyan
    '#12213d', '#1d365c', '#29b3c4', '#70f0eb', '#e0fffa',
    // 43..47: Neon-free yet luminous AI rose & warm skin
    '#2c1442', '#66266b', '#cf427a', '#ff87b0', '#d6a489',
  ],

  dawn: [
    // 0..3: Cool dawn ink
    '#151124', '#261e3b', '#3c3257', '#584b73',
    // 4..9: Pastel morning rose-gold sky
    '#4a5f9c', '#757eb0', '#b599b5', '#f0bfa6', '#b89fb8', '#ffead1',
    // 10..13: Misty morning Warsaw & birchwoods
    '#7d7ea3', '#6b6f96', '#46586e', '#657a85',
    // 14..18: Morning sandstone
    '#473a54', '#705b73', '#a3878a', '#cfaea0', '#f2dbc7',
    // 19..22: Morning brick
    '#4f2238', '#823648', '#b85154', '#e37e71',
    // 23..27: Timber & Birch
    '#3b252e', '#633c3b', '#945d4a', '#c78a61', '#f0e4d8',
    // 28..32: Brass & Morning Gold
    '#6b492c', '#a37238', '#d9a448', '#f5ce69', '#fff4c7',
    // 33..37: Dewy foliage
    '#1c363b', '#2c524c', '#487358', '#759c63', '#b0c777',
    // 38..42: Dawn pond & quantum cyan
    '#264266', '#3d658c', '#38a6ba', '#78e0dc', '#defff9',
    // 43..47: AI & Balfolk
    '#3d1e4f', '#78306f', '#cc4978', '#f78ca6', '#f2bfa0',
  ],
};

function parseHexToABGR(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  // Little-endian Uint32 for ImageData (ABGR)
  return (255 << 24) | (b << 16) | (g << 8) | r;
}

export const PALETTE_LUT: Record<TimeOfDay, Uint32Array> = {
  day: new Uint32Array(HEX_PALETTES.day.map(parseHexToABGR)),
  dusk: new Uint32Array(HEX_PALETTES.dusk.map(parseHexToABGR)),
  night: new Uint32Array(HEX_PALETTES.night.map(parseHexToABGR)),
  dawn: new Uint32Array(HEX_PALETTES.dawn.map(parseHexToABGR)),
};

export function getPaletteHex(tod: TimeOfDay): readonly string[] {
  return HEX_PALETTES[tod];
}

// Stepped light remap tables (Principle 4: lamps cast 2-3 flat stepped rings,
// shifting underlying pixels up their material ramp toward warm lantern/cyan light,
// NEVER inventing out-of-palette alpha-blended colors!)
export const WARM_LIGHT_STEP1 = new Uint8Array(48);
export const WARM_LIGHT_STEP2 = new Uint8Array(48);
export const CYAN_LIGHT_STEP1 = new Uint8Array(48);

function buildLightMaps(): void {
  // Default: identity
  for (let i = 0; i < 48; i++) {
    WARM_LIGHT_STEP1[i] = i;
    WARM_LIGHT_STEP2[i] = i;
    CYAN_LIGHT_STEP1[i] = i;
  }

  // Warm lantern step 1 (outer halo: +1 step brighter along material ramp)
  const w1: Array<[number, number]> = [
    [C.INK_DEEP, C.INK_PLUM],
    [C.INK_PLUM, C.INK_WARM],
    [C.INK_SLATE, C.STONE_SHADE],
    [C.INK_WARM, C.STONE_MID],
    [C.SKY_ZENITH, C.SKY_MID],
    [C.SKY_MID, C.SKY_LOW],
    [C.SKY_LOW, C.SKY_HORIZON],
    [C.FAR_CITY, C.FAR_HILL],
    [C.MID_TREE_DARK, C.MID_TREE_LIT],
    [C.STONE_DARK, C.STONE_SHADE],
    [C.STONE_SHADE, C.STONE_MID],
    [C.STONE_MID, C.STONE_LIT],
    [C.STONE_LIT, C.STONE_HIGH],
    [C.STONE_HIGH, C.LANTERN_CORE],
    [C.BRICK_DARK, C.BRICK_MID],
    [C.BRICK_MID, C.BRICK_LIT],
    [C.BRICK_LIT, C.BRICK_HIGH],
    [C.BRICK_HIGH, C.LANTERN_GLOW],
    [C.WOOD_DARK, C.WOOD_SHADE],
    [C.WOOD_SHADE, C.WOOD_MID],
    [C.WOOD_MID, C.WOOD_LIT],
    [C.WOOD_LIT, C.LANTERN_GLOW],
    [C.BIRCH_WHITE, C.LANTERN_CORE],
    [C.BRASS_DARK, C.BRASS_MID],
    [C.BRASS_MID, C.BRASS_LIT],
    [C.BRASS_LIT, C.LANTERN_GLOW],
    [C.LANTERN_GLOW, C.LANTERN_CORE],
    [C.LEAF_DEEP, C.LEAF_PINE],
    [C.LEAF_PINE, C.LEAF_MID],
    [C.LEAF_MID, C.LEAF_LIT],
    [C.LEAF_LIT, C.LEAF_TIP],
    [C.WATER_DEEP, C.WATER_MID],
    [C.WATER_MID, C.BRASS_LIT],
    [C.AI_DARK, C.AI_PLUM],
    [C.AI_PLUM, C.AI_ROSE],
  ];
  for (const [from, to] of w1) {
    WARM_LIGHT_STEP1[from] = to;
  }

  // Warm lantern step 2 (inner ring: apply step 1 twice, nudging sky/darks warmer — never darker!)
  for (let i = 0; i < 48; i++) {
    const mid = WARM_LIGHT_STEP1[i] ?? i;
    WARM_LIGHT_STEP2[i] = WARM_LIGHT_STEP1[mid] ?? mid;
  }
  WARM_LIGHT_STEP2[C.SKY_ZENITH] = C.SKY_LOW;
  WARM_LIGHT_STEP2[C.SKY_MID] = C.SKY_HORIZON;
  WARM_LIGHT_STEP2[C.SKY_LOW] = C.LANTERN_GLOW;
  WARM_LIGHT_STEP2[C.SKY_HORIZON] = C.LANTERN_CORE;
  WARM_LIGHT_STEP2[C.MID_TREE_DARK] = C.WOOD_MID;
  WARM_LIGHT_STEP2[C.STONE_MID] = C.LANTERN_GLOW;
  WARM_LIGHT_STEP2[C.WOOD_MID] = C.LANTERN_GLOW;

  // Cyan quantum light step 1 (for photon hall glow)
  const c1: Array<[number, number]> = [
    [C.INK_DEEP, C.WATER_DEEP],
    [C.INK_PLUM, C.WATER_DEEP],
    [C.INK_SLATE, C.WATER_MID],
    [C.STONE_DARK, C.WATER_MID],
    [C.STONE_SHADE, C.WATER_MID],
    [C.STONE_MID, C.PHOTON_CYAN],
    [C.STONE_LIT, C.PHOTON_AQUA],
    [C.BRASS_DARK, C.WATER_MID],
    [C.BRASS_MID, C.PHOTON_CYAN],
    [C.WATER_DEEP, C.WATER_MID],
    [C.WATER_MID, C.PHOTON_CYAN],
    [C.PHOTON_CYAN, C.PHOTON_AQUA],
    [C.PHOTON_AQUA, C.PHOTON_CORE],
  ];
  for (const [from, to] of c1) {
    CYAN_LIGHT_STEP1[from] = to;
  }
}

buildLightMaps();
