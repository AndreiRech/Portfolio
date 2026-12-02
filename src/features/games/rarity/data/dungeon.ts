/** Palettes, glyphs and pixel-art relic sprites for the Raridade expedition. */
import type { Biome } from "../model/descent";
import type { ChestTierId, RelicId } from "../model/expedition";

export type BiomeColors = {
  wall: string;
  mortar: string;
  hi: string;
  step: string;
  stepHi: string;
  acc: [string, string];
  bg: string;
  bgDeep: string;
  pillar: string;
  glow: string;
};

export const BIOME_COLORS: Record<Exclude<Biome, "treasure">, BiomeColors> = {
  stone: {
    wall: "#3b4252",
    mortar: "#262a35",
    hi: "#4c566a",
    step: "#6b7590",
    stepHi: "#8a94ad",
    acc: ["#5f8a5a", "#7aa36f"],
    bg: "#191c24",
    bgDeep: "#12151c",
    pillar: "#2b303d",
    glow: "#88a4c8",
  },
  catacombs: {
    wall: "#5a4a3a",
    mortar: "#3a2f25",
    hi: "#6e5b47",
    step: "#8a765c",
    stepHi: "#a8916f",
    acc: ["#e8dcc0", "#cbbd9c"],
    bg: "#211a16",
    bgDeep: "#17110e",
    pillar: "#382c24",
    glow: "#7ad6c4",
  },
  crystals: {
    wall: "#2a2045",
    mortar: "#18122c",
    hi: "#3d2f63",
    step: "#5a4a8a",
    stepHi: "#7a68b0",
    acc: ["#70d8d4", "#c38af5"],
    bg: "#140f26",
    bgDeep: "#0d091a",
    pillar: "#231a40",
    glow: "#70d8d4",
  },
  lava: {
    wall: "#3a1a14",
    mortar: "#1f0c08",
    hi: "#552418",
    step: "#6e3022",
    stepHi: "#8c4230",
    acc: ["#ff7a2a", "#ffd35c"],
    bg: "#1e0b09",
    bgDeep: "#140605",
    pillar: "#31120e",
    glow: "#ff6b24",
  },
  lair: {
    wall: "#1c1a24",
    mortar: "#0e0d14",
    hi: "#2c2838",
    step: "#3e3950",
    stepHi: "#5a5470",
    acc: ["#f7c23a", "#ffe49a"],
    bg: "#100e17",
    bgDeep: "#09080f",
    pillar: "#211d2e",
    glow: "#f7c23a",
  },
};

export const colorsOf = (biome: Biome) =>
  BIOME_COLORS[biome === "treasure" ? "lair" : biome];

export const SLIME_COLORS = {
  outline: "#173a22",
  body: "#7ad67a",
  shade: "#4fa65a",
  base: "#3d8a4a",
  shine: "#d8fbd0",
  eye: "#1b1b1b",
  mouth: "#2a0a10",
  helmetOutline: "#3a2208",
  helmet: "#f5b324",
  helmetShade: "#c27a10",
  helmetShine: "#ffe08a",
  lampRim: "#5a5f6e",
  lamp: "#fff7d6",
  beam: "rgba(255, 247, 214, 0.14)",
};

export const PLAQUE = { border: "#0e0d14", face: "#cbbd9c", ink: "#1b1b1b" };
export const TORCH = {
  stick: "#5a3a22",
  flame: "#ff7a2a",
  bright: "#ffd35c",
  core: "#fff7d6",
};
export const TREASURE = {
  wood: "#8a5a22",
  dark: "#5e3a14",
  gold: "#f7c23a",
  shine: "#ffe49a",
};

/** 3 × 5 digits for the floor markers. */
export const DIGITS: Record<string, string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["###", "..#", "###", "#..", "###"],
  "3": ["###", "..#", ".##", "..#", "###"],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", ".#.", ".#.", ".#."],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "###"],
};

export type PixelSprite = {
  rows: readonly string[];
  palette: Record<string, string>;
};

/** 9 × 9 pixel-art sprites for the six expedition relics. */
export const RELIC_SPRITES: Record<RelicId, PixelSprite> = {
  lantern: {
    rows: [
      "...###...",
      "..#AAA#..",
      ".#######.",
      ".#BYYYG#.",
      ".#YWWWY#.",
      ".#BYYYG#.",
      ".#######.",
      "..#AAA#..",
      "..#####..",
    ],
    palette: {
      "#": "#161a24",
      A: "#8a94ad",
      B: "#c89d3c",
      Y: "#ffd35c",
      W: "#fff7d6",
      G: "#e59e30",
    },
  },
  "bone-key": {
    rows: [
      "..#####..",
      ".#BWWWB#.",
      ".#W###W#.",
      ".#BWWWB#.",
      "...#W#...",
      "...#W##..",
      "...#W#...",
      "...#W###.",
      "...###...",
    ],
    palette: {
      "#": "#1e1714",
      W: "#f5ebd4",
      B: "#cbbd9c",
    },
  },
  prism: {
    rows: [
      "....#....",
      "...#C#...",
      "..#CWC#..",
      ".#CPWPC#.",
      "#CPWWWPC#",
      ".#CPPPC#.",
      "..#PPP#..",
      "...#P#...",
      "....#....",
    ],
    palette: {
      "#": "#140f26",
      C: "#70d8d4",
      P: "#b984f5",
      W: "#e9ffff",
    },
  },
  "magma-core": {
    rows: [
      "..#####..",
      ".#DOOOD#.",
      "#DOYYYOD#",
      "#OYWWWYO#",
      "#OYWWWYO#",
      "#DOYYYOD#",
      ".#DOOOD#.",
      "..#####..",
      ".........",
    ],
    palette: {
      "#": "#1f0c08",
      D: "#6e2618",
      O: "#ff6a26",
      Y: "#ffd35c",
      W: "#fff7d6",
    },
  },
  "dragon-scale": {
    rows: [
      "...###...",
      "..#PPP#..",
      ".#PLLLP#.",
      "#PLGGGLP#",
      "#PLGWGPL#",
      "#PPLGLPP#",
      ".#PPPPP#.",
      "..#PPP#..",
      "...###...",
    ],
    palette: {
      "#": "#120d1c",
      P: "#7c4bc8",
      L: "#c8a1ed",
      G: "#f7c23a",
      W: "#fff4c2",
    },
  },
  crown: {
    rows: [
      ".........",
      "#...#...#",
      "#G.#G#.G#",
      "#GG#G#GG#",
      "#GYGGGYG#",
      "#GRGGGRG#",
      "#GGGGGGG#",
      ".#######.",
      ".........",
    ],
    palette: {
      "#": "#2b1c06",
      G: "#f7c23a",
      Y: "#fff2a8",
      R: "#ef5966",
    },
  },
};

/** 12 × 10 pixel chest icons for closed and opened states. */
export const CHEST_SPRITE_CLOSED: readonly string[] = [
  "..########..",
  ".#BBBBBBBB#.",
  "#BGGGGGGGGB#",
  "#BWWWWWWWWB#",
  "#GGGGGGGGGG#",
  "#WWWWGGWWWW#",
  "#WWWWGGWWWW#",
  "#BBBBBBBBBB#",
  ".##########.",
];

export const CHEST_SPRITE_OPEN: readonly string[] = [
  ".##########.",
  "#BGGGGGGGGB#",
  "#BSSSSSSSSB#",
  "############",
  "#GSSSSSSSSG#",
  "#WWWWGGWWWW#",
  "#WWWWGGWWWW#",
  "#BBBBBBBBBB#",
  ".##########.",
];

export const CHEST_PALETTES: Record<
  ChestTierId,
  { wood: string; trim: string; shade: string; shine: string }
> = {
  stone: {
    wood: "#5a6378",
    trim: "#c6cedd",
    shade: "#3b4252",
    shine: "#eef2fa",
  },
  bronze: {
    wood: "#8a5a22",
    trim: "#e6b873",
    shade: "#5c3b14",
    shine: "#ffe8bd",
  },
  crystal: {
    wood: "#2c4668",
    trim: "#70d8d4",
    shade: "#1b2c44",
    shine: "#d9ffff",
  },
  dragon: {
    wood: "#3d2254",
    trim: "#d47cf5",
    shade: "#251438",
    shine: "#ffe29a",
  },
  legendary: {
    wood: "#8f5b12",
    trim: "#ffd35c",
    shade: "#593506",
    shine: "#fff7d6",
  },
};
