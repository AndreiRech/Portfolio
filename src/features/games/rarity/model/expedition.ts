/**
 * Expedition animation choreography, pixel relics and tangible chest rewards
 * for Raridade. Pure functions of time and floor so the canvas runs without
 * React re-renders and every rule is unit-tested.
 */
import {
  REWARDS,
  type RarityId,
  type Reward,
} from "../../../collectibles/data/collectibles.ts";
import { gameSeed, seededRandom } from "../../daily/model/daily.ts";
import { FLOORS, biomeOf, type Biome } from "./descent.ts";
import { band, POINTS_PER_FLOOR, type Band } from "./rarity.ts";

export type MotionTier = "chip" | "dig" | "drill" | "meteor";

export type MotionProfile = {
  tier: MotionTier;
  band: Band;
  chargeSeconds: number;
  diveSeconds: number;
  settleSeconds: number;
  tremor: number;
  slam: number;
  accent: string;
  secondary: string;
};

/** `floors` is the depth an answer digs (1–10), not its 1–30 score. */
export function motionProfile(floors: number): MotionProfile {
  const clamped = Math.max(0, Math.min(10, Math.round(floors)));
  const b = band(clamped * POINTS_PER_FLOOR);
  if (b === "legendary") {
    return {
      tier: "meteor",
      band: b,
      chargeSeconds: 0.65,
      diveSeconds: 2.7,
      settleSeconds: 0.7,
      tremor: 2.2,
      slam: 3.4,
      accent: "#ffd35c",
      secondary: "#c8a1ed",
    };
  }
  if (b === "rare") {
    return {
      tier: "drill",
      band: b,
      chargeSeconds: 0.52,
      diveSeconds: 1.15 + clamped * 0.16,
      settleSeconds: 0.55,
      tremor: 1.35,
      slam: 2.1,
      accent: "#70d8d4",
      secondary: "#8b98f0",
    };
  }
  if (b === "uncommon") {
    return {
      tier: "dig",
      band: b,
      chargeSeconds: 0.4,
      diveSeconds: 0.72 + clamped * 0.14,
      settleSeconds: 0.42,
      tremor: 0.75,
      slam: 1.2,
      accent: "#8fc97f",
      secondary: "#cce5a4",
    };
  }
  return {
    tier: "chip",
    band: b,
    chargeSeconds: 0.32,
    diveSeconds: 0.48 + clamped * 0.14,
    settleSeconds: 0.34,
    tremor: 0.35,
    slam: 0.6,
    accent: "#b2b5bd",
    secondary: "#d6d8dd",
  };
}

export const totalExpeditionSeconds = (points: number) => {
  if (points <= 0) return 0;
  const p = motionProfile(points);
  return p.chargeSeconds + p.diveSeconds + p.settleSeconds;
};

/** Tier-specific easing gives each rarity band an unmistakable motion rhythm. */
function easeDive(tier: MotionTier, t: number, points: number): number {
  const u = Math.max(0, Math.min(1, t));
  switch (tier) {
    case "chip": {
      const steps = Math.max(1, points);
      const scaled = u * steps;
      const idx = Math.min(steps - 1, Math.floor(scaled));
      const local = scaled - idx;
      const move = local < 0.35 ? 0 : local < 0.8 ? (local - 0.35) / 0.45 : 1;
      return Math.min(1, (idx + move * move * (3 - 2 * move)) / steps);
    }
    case "dig":
      return 1 - (1 - u) ** 2.4;
    case "drill":
      return 1 - (1 - u) ** 3.4;
    case "meteor": {
      if (u < 0.08) return (u / 0.08) * 0.16;
      const tail = (u - 0.08) / 0.92;
      return 0.16 + 0.84 * (1 - (1 - tail) ** 3.8);
    }
  }
}

export type ExpeditionPhase = "idle" | "charge" | "dive" | "settle" | "done";

export type ExpeditionFrame = {
  phase: ExpeditionPhase;
  tier: MotionTier;
  depth: number;
  floor: number;
  shownPoints: number;
  charge: number;
  dive: number;
  settle: number;
  speed: number;
  shake: number;
  flash: number;
  charOffsetY: number;
  scaleX: number;
  scaleY: number;
  biome: Biome;
  done: boolean;
};

export function expeditionAt(
  seconds: number,
  from: number,
  to: number,
): ExpeditionFrame {
  const start = Math.max(0, Math.min(FLOORS, from));
  const end = Math.max(start, Math.min(FLOORS, to));
  const points = end - start;
  const profile = motionProfile(points);
  if (points <= 0) {
    return {
      phase: "idle",
      tier: profile.tier,
      depth: end,
      floor: Math.floor(end),
      shownPoints: 0,
      charge: 0,
      dive: 1,
      settle: 1,
      speed: 0,
      shake: 0,
      flash: 0,
      charOffsetY: 0,
      scaleX: 1,
      scaleY: 1,
      biome: biomeOf(Math.floor(end)),
      done: true,
    };
  }
  const t = Math.max(0, seconds);
  const { chargeSeconds, diveSeconds, settleSeconds } = profile;
  if (t < chargeSeconds) {
    const charge = t / chargeSeconds;
    let charOffsetY = 0;
    let scaleX = 1;
    let scaleY = 1;
    if (charge < 0.6) {
      const c = charge / 0.6;
      scaleX = 1 + 0.34 * c;
      scaleY = 1 - 0.34 * c;
    } else {
      const hop = (charge - 0.6) / 0.4;
      const arc = Math.sin(hop * Math.PI);
      charOffsetY = -(profile.tier === "meteor" ? 16 : 11) * arc;
      scaleX = 1 - 0.16 * arc;
      scaleY = 1 + 0.24 * arc;
    }
    const hitstopFlash =
      profile.tier === "meteor" && charge > 0.78 ? (charge - 0.78) / 0.22 : 0;
    return {
      phase: "charge",
      tier: profile.tier,
      depth: start,
      floor: Math.floor(start),
      shownPoints: 0,
      charge,
      dive: 0,
      settle: 0,
      speed: 0,
      shake: profile.tremor * 0.45 * charge * charge,
      flash: hitstopFlash * 0.75,
      charOffsetY,
      scaleX,
      scaleY,
      biome: biomeOf(Math.floor(start)),
      done: false,
    };
  }
  const diveT = t - chargeSeconds;
  if (diveT < diveSeconds) {
    const dive = diveT / diveSeconds;
    const eased = easeDive(profile.tier, dive, points);
    const prevEased = easeDive(profile.tier, Math.max(0, dive - 0.02), points);
    const speed = Math.min(1, ((eased - prevEased) / 0.02) * 0.48);
    const depth = start + points * eased;
    const floor = Math.min(end, Math.floor(depth));
    const shownPoints = Math.min(points, Math.max(0, floor - start));

    let charOffsetY = 0;
    let scaleX = 1;
    let scaleY = 1;
    if (profile.tier === "chip") {
      const local = (dive * Math.max(1, points)) % 1;
      if (local < 0.35) {
        const hop = Math.sin((local / 0.35) * Math.PI);
        charOffsetY = -10 * hop;
        scaleX = 1 - 0.12 * hop;
        scaleY = 1 + 0.18 * hop;
      } else if (local < 0.8) {
        charOffsetY = 3;
        scaleX = 0.88;
        scaleY = 1.18;
      } else {
        const land = 1 - (local - 0.8) / 0.2;
        scaleX = 1 + 0.28 * land;
        scaleY = 1 - 0.24 * land;
      }
    } else {
      const lagMax =
        profile.tier === "meteor" ? 16 : profile.tier === "drill" ? 13 : 9;
      charOffsetY = lagMax * speed;
      scaleX = 1 - 0.22 * (0.35 + speed * 0.65);
      scaleY = 1 + 0.32 * (0.35 + speed * 0.65);
    }

    const floorFrac = depth - Math.floor(depth);
    const breakPunch = floorFrac < 0.22 ? (1 - floorFrac / 0.22) * 0.8 : 0;
    const launchFlash =
      profile.tier === "meteor" && dive < 0.14
        ? (1 - dive / 0.14) * 0.85
        : profile.tier === "drill" && dive < 0.1
          ? (1 - dive / 0.1) * 0.35
          : 0;
    return {
      phase: "dive",
      tier: profile.tier,
      depth,
      floor,
      shownPoints,
      charge: 1,
      dive,
      settle: 0,
      speed,
      shake: profile.tremor * (0.28 + speed * 0.75 + breakPunch * 0.6),
      flash: launchFlash,
      charOffsetY,
      scaleX,
      scaleY,
      biome: biomeOf(floor),
      done: false,
    };
  }
  const settleT = diveT - diveSeconds;
  if (settleT < settleSeconds) {
    const settle = settleT / settleSeconds;
    const slamDecay = Math.exp(-8 * settle);
    let charOffsetY = 0;
    let scaleX = 1;
    let scaleY = 1;
    const impactForce =
      profile.tier === "meteor"
        ? 0.44
        : profile.tier === "drill"
          ? 0.36
          : profile.tier === "dig"
            ? 0.28
            : 0.2;
    if (settle < 0.28) {
      const k = Math.sin((settle / 0.28) * Math.PI);
      scaleX = 1 + impactForce * k;
      scaleY = 1 - impactForce * 0.9 * k;
    } else if (settle < 0.74) {
      const hop = Math.sin(((settle - 0.28) / 0.46) * Math.PI);
      charOffsetY = -(profile.tier === "meteor" ? 11 : 7) * hop;
      scaleX = 1 - 0.12 * hop;
      scaleY = 1 + 0.16 * hop;
    } else {
      const tail = 1 - (settle - 0.74) / 0.26;
      scaleX = 1 + 0.1 * tail;
      scaleY = 1 - 0.08 * tail;
    }
    return {
      phase: "settle",
      tier: profile.tier,
      depth: end,
      floor: Math.floor(end),
      shownPoints: points,
      charge: 1,
      dive: 1,
      settle,
      speed: 0,
      shake: profile.slam * slamDecay,
      flash:
        profile.tier === "meteor"
          ? slamDecay * 0.6
          : profile.tier === "drill"
            ? slamDecay * 0.25
            : 0,
      charOffsetY,
      scaleX,
      scaleY,
      biome: biomeOf(Math.floor(end)),
      done: false,
    };
  }
  return {
    phase: "done",
    tier: profile.tier,
    depth: end,
    floor: Math.floor(end),
    shownPoints: points,
    charge: 1,
    dive: 1,
    settle: 1,
    speed: 0,
    shake: 0,
    flash: 0,
    charOffsetY: 0,
    scaleX: 1,
    scaleY: 1,
    biome: biomeOf(Math.floor(end)),
    done: true,
  };
}

export type RelicId =
  "lantern" | "bone-key" | "prism" | "magma-core" | "dragon-scale" | "crown";

export type Relic = {
  id: RelicId;
  floor: number;
  biome: Biome;
  color: string;
};

export const RELICS: readonly Relic[] = [
  { id: "lantern", floor: 1, biome: "stone", color: "#9eb0c8" },
  { id: "bone-key", floor: 10, biome: "catacombs", color: "#e8dcc0" },
  { id: "prism", floor: 20, biome: "crystals", color: "#70d8d4" },
  { id: "magma-core", floor: 30, biome: "lava", color: "#ff7a2a" },
  { id: "dragon-scale", floor: 40, biome: "lair", color: "#c8a1ed" },
  { id: "crown", floor: 50, biome: "treasure", color: "#ffd35c" },
];

export const unlockedRelics = (floor: number): readonly Relic[] =>
  RELICS.filter((relic) => floor >= relic.floor);

export const newlyUnlockedRelics = (
  from: number,
  to: number,
): readonly Relic[] =>
  RELICS.filter((relic) => from < relic.floor && to >= relic.floor);

export const nextRelic = (floor: number): Relic | null =>
  RELICS.find((relic) => relic.floor > floor) ?? null;

export type ChestTierId =
  "stone" | "bronze" | "crystal" | "dragon" | "legendary";

export type ExpeditionChest = {
  id: ChestTierId;
  minFloor: number;
  color: string;
  accent: string;
  weights: readonly { rarity: RarityId; weight: number }[];
};

export const EXPEDITION_CHESTS: readonly ExpeditionChest[] = [
  {
    id: "stone",
    minFloor: 1,
    color: "#8a94ad",
    accent: "#d6d8dd",
    weights: [
      { rarity: "consumer", weight: 58 },
      { rarity: "industrial", weight: 32 },
      { rarity: "milspec", weight: 10 },
    ],
  },
  {
    id: "bronze",
    minFloor: 15,
    color: "#c29258",
    accent: "#f0c98d",
    weights: [
      { rarity: "industrial", weight: 42 },
      { rarity: "milspec", weight: 42 },
      { rarity: "restricted", weight: 16 },
    ],
  },
  {
    id: "crystal",
    minFloor: 25,
    color: "#52b8c8",
    accent: "#9ff2f0",
    weights: [
      { rarity: "milspec", weight: 35 },
      { rarity: "restricted", weight: 40 },
      { rarity: "classified", weight: 20 },
      { rarity: "covert", weight: 5 },
    ],
  },
  {
    id: "dragon",
    minFloor: 35,
    color: "#c85ae0",
    accent: "#f0a3ff",
    weights: [
      { rarity: "restricted", weight: 26 },
      { rarity: "classified", weight: 42 },
      { rarity: "covert", weight: 24 },
      { rarity: "special", weight: 8 },
    ],
  },
  {
    id: "legendary",
    minFloor: 45,
    color: "#f5b832",
    accent: "#fff0a8",
    weights: [
      { rarity: "classified", weight: 24 },
      { rarity: "covert", weight: 46 },
      { rarity: "special", weight: 30 },
    ],
  },
];

export function expeditionChest(floor: number): ExpeditionChest | null {
  if (floor < 1) return null;
  let picked: ExpeditionChest = EXPEDITION_CHESTS[0];
  for (const chest of EXPEDITION_CHESTS) {
    if (floor >= chest.minFloor) picked = chest;
  }
  return picked;
}

/** Deterministic daily collectible reward weighted by the expedition chest tier. */
export function drawExpeditionReward(
  floor: number,
  dayNumber: number,
): Reward | null {
  const chest = expeditionChest(floor);
  if (!chest) return null;
  const random = seededRandom(
    gameSeed("rarity-chest", dayNumber * 67 + Math.min(FLOORS, floor)),
  );
  const totalWeight = chest.weights.reduce((sum, item) => sum + item.weight, 0);
  let cursor = random() * totalWeight;
  let chosenRarity: RarityId = chest.weights[0].rarity;
  for (const entry of chest.weights) {
    cursor -= entry.weight;
    if (cursor < 0) {
      chosenRarity = entry.rarity;
      break;
    }
  }
  const pool = REWARDS.filter((reward) => reward.rarity === chosenRarity);
  const items = pool.length ? pool : REWARDS;
  return items[Math.floor(random() * items.length)];
}
