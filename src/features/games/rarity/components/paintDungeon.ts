/**
 * Vertical excavation canvas painters for Raridade.
 * Drawn in whole pixels on a 240 × 152 canvas scaled up with crisp edges.
 * Features breakable biome floor crusts, parabolic shattering rubble blocks,
 * anticipation jumps, camera dive lag, elastic squash/rebound, and distinct
 * animations for each rarity tier (chip, dig, drill, meteor).
 */
import { PET_SPRITES } from "@/features/companions/data/petSprites";
import {
  BIOME_COLORS,
  DIGITS,
  PLAQUE,
  RELIC_SPRITES,
  SLIME_COLORS,
  TORCH,
  TREASURE,
  colorsOf,
} from "../data/dungeon";
import { FLOORS, biomeOf, breathe, type HelmetState } from "../model/descent";
import {
  RELICS,
  motionProfile,
  type ExpeditionFrame,
  type MotionTier,
} from "../model/expedition";

type Ctx = CanvasRenderingContext2D;

export const SCENE_W = 240;
export const SCENE_H = 152;
export const SHAFT_LEFT = 40;
export const SHAFT_RIGHT = 192;
export const CAM_X = 116;
export const CAM_Y = 74;
export const PX_PER_FLOOR = 24;
const GAUGE_X = 224;
const GAUGE_W = 10;
const GAUGE_TOP = 12;
const GAUGE_H = 128;

const fill = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** Deterministic hash: identical walls, ore veins and rubble bursts on every frame. */
const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function drawDigits(ctx: Ctx, n: number, x: number, y: number, color: string) {
  String(n)
    .split("")
    .forEach((digit, k) => {
      const rows = DIGITS[digit];
      if (!rows) return;
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === "#") fill(ctx, color, x + k * 4 + i, y + j);
        }
      });
    });
}

function drawRelicCanvas(
  ctx: Ctx,
  id: (typeof RELICS)[number]["id"],
  cx: number,
  cy: number,
) {
  const sprite = RELIC_SPRITES[id];
  const left = Math.round(cx - sprite.rows[0].length / 2);
  const top = Math.round(cy - sprite.rows.length / 2);
  sprite.rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = sprite.palette[row[i]];
      if (row[i] === "." || !color) continue;
      fill(ctx, color, left + i, top + j);
    }
  });
}

/** Background cavern with parallax silhouettes and drifting biome ambiance. */
function paintBackdrop(ctx: Ctx, depth: number, clock: number) {
  const camY = depth * PX_PER_FLOOR;
  const parY = camY * 0.42;
  const bandH = 8;

  for (let sy = -bandH; sy < SCENE_H + bandH; sy += bandH) {
    const worldFloor = Math.floor((sy + camY - CAM_Y) / PX_PER_FLOOR);
    const biome = biomeOf(Math.max(0, worldFloor));
    const c = colorsOf(biome);
    fill(
      ctx,
      sy % 16 === 0 ? c.bg : c.bgDeep,
      SHAFT_LEFT,
      sy,
      SHAFT_RIGHT - SHAFT_LEFT,
      bandH,
    );
  }

  const tileH = 48;
  const startRow = Math.floor((parY - 48) / tileH);
  const endRow = Math.ceil((parY + SCENE_H + 48) / tileH);
  for (let row = startRow; row <= endRow; row++) {
    const sy = row * tileH - parY;
    const approxFloor = Math.max(
      0,
      Math.floor((row * tileH) / (PX_PER_FLOOR * 0.42)),
    );
    const biome = biomeOf(approxFloor);
    const c = colorsOf(biome);

    fill(ctx, c.pillar, SHAFT_LEFT + 14, sy, 12, tileH);
    fill(ctx, c.pillar, SHAFT_RIGHT - 26, sy, 12, tileH);

    if (biome === "stone") {
      fill(
        ctx,
        "#4f3622",
        SHAFT_LEFT + 6,
        sy + 10,
        SHAFT_RIGHT - SHAFT_LEFT - 12,
        4,
      );
      fill(
        ctx,
        "#382416",
        SHAFT_LEFT + 6,
        sy + 13,
        SHAFT_RIGHT - SHAFT_LEFT - 12,
        1,
      );
    } else if (biome === "catacombs") {
      fill(ctx, c.pillar, SHAFT_LEFT + 44, sy + 4, 64, 4);
      fill(ctx, c.bgDeep, SHAFT_LEFT + 54, sy + 10, 44, 24);
      fill(ctx, c.acc[1], SHAFT_LEFT + 72, sy + 20, 8, 5);
      fill(ctx, c.bgDeep, SHAFT_LEFT + 74, sy + 22, 1, 1);
      fill(ctx, c.bgDeep, SHAFT_LEFT + 77, sy + 22, 1, 1);
    } else if (biome === "crystals") {
      const shift = (row & 1) * 18;
      fill(ctx, c.acc[0], SHAFT_LEFT + 34 + shift, sy + 16, 4, 18);
      fill(ctx, c.acc[1], SHAFT_LEFT + 38 + shift, sy + 22, 3, 12);
      fill(ctx, c.acc[1], SHAFT_RIGHT - 48 - shift, sy + 12, 4, 20);
      fill(ctx, "#e8ffff", SHAFT_LEFT + 35 + shift, sy + 17, 1, 6);
    } else if (biome === "lava") {
      const flow = Math.floor(clock * 14) % 8;
      for (let k = 0; k < 2; k++) {
        const lx = k === 0 ? SHAFT_LEFT + 38 : SHAFT_RIGHT - 46;
        fill(ctx, "#a82d16", lx, sy, 8, tileH);
        fill(ctx, c.acc[0], lx + 2, sy, 4, tileH);
        fill(ctx, c.acc[1], lx + 3, sy + flow, 2, 10);
        fill(ctx, c.acc[1], lx + 3, sy + ((flow + 24) % tileH), 2, 10);
      }
    } else {
      fill(ctx, c.acc[0], SHAFT_LEFT + 16, sy + 20, 8, 2);
      fill(ctx, c.acc[0], SHAFT_RIGHT - 24, sy + 20, 8, 2);
      const blink = Math.sin(clock * 1.4 + row) > -0.82;
      if (row % 2 === 0 && blink) {
        fill(ctx, "#ff8b2b", CAM_X - 18, sy + 20, 6, 3);
        fill(ctx, "#ffe89a", CAM_X - 15, sy + 21, 2, 1);
        fill(ctx, "#ff8b2b", CAM_X + 12, sy + 20, 6, 3);
        fill(ctx, "#ffe89a", CAM_X + 13, sy + 21, 2, 1);
      }
    }
  }

  for (let i = 0; i < 18; i++) {
    const seedX = hash(i, 7);
    const seedY = hash(i, 19);
    const px = SHAFT_LEFT + 8 + seedX * (SHAFT_RIGHT - SHAFT_LEFT - 16);
    const worldF = Math.max(0, Math.floor(depth + (seedY - 0.5) * 5));
    const biome = biomeOf(worldF);
    const c = colorsOf(biome);
    const rise =
      biome === "lava"
        ? -clock * (14 + (i % 4) * 5)
        : clock * (4 + (i % 3) * 3);
    const drift = Math.sin(clock * 1.8 + i) * 4;
    const py =
      (((seedY * SCENE_H + rise - parY * 0.4) % SCENE_H) + SCENE_H) % SCENE_H;
    fill(
      ctx,
      i % 2 ? c.acc[0] : c.acc[1],
      px + drift,
      py,
      i % 3 === 0 ? 2 : 1,
      i % 3 === 0 ? 2 : 1,
    );
  }
}

function paintBrickStrip(
  ctx: Ctx,
  xFrom: number,
  xTo: number,
  y: number,
  wy: number,
  brickW: number,
  brickH: number,
  seedOffset: number,
  c: ReturnType<typeof colorsOf>,
) {
  const shift = wy & 1 ? 5 : 0;
  for (let x = xFrom - brickW; x < xTo; x += brickW) {
    const bx = x + shift;
    const startX = Math.max(xFrom, bx);
    const w = Math.min(bx + brickW, xTo) - startX;
    if (w <= 0) continue;
    const n = hash(Math.floor(bx / brickW) + seedOffset, wy);
    fill(ctx, c.mortar, startX, y, w, brickH);
    fill(
      ctx,
      n < 0.2 ? c.hi : c.wall,
      startX,
      y,
      Math.max(1, w - 1),
      brickH - 1,
    );
    if (n > 0.87 && w >= 5) {
      fill(ctx, n > 0.94 ? c.acc[1] : c.acc[0], startX + 1, y + 2, 3, 2);
    }
  }
}

/** Breakable tiled floor crusts that visibly crack and explode into flying rubble! */
function paintFloorBarriers(
  ctx: Ctx,
  depth: number,
  frame: ExpeditionFrame,
  points: number,
) {
  const firstFloor = Math.max(0, Math.floor(depth) - 3);
  const lastFloor = Math.min(FLOORS - 1, Math.ceil(depth) + 4);
  const profile = motionProfile(points);

  for (let f = firstFloor; f <= lastFloor; f++) {
    const fy = CAM_Y + (f - depth) * PX_PER_FLOOR + 1;
    const biome = biomeOf(f);
    const c = colorsOf(biome);
    const isMilestone = f > 0 && f % 10 === 0;
    const broken = f < depth - 0.04;
    const age = depth - f; // how many floors past this barrier we are

    if (!broken) {
      // Intact floor crust waiting to be smashed (or resting ledge at current floor)
      const isCurrentFloor = Math.abs(f - depth) < 0.12;
      const crustH = isMilestone ? 7 : 6;
      const tileW = 12;
      for (let x = SHAFT_LEFT; x < SHAFT_RIGHT; x += tileW) {
        const w = Math.min(tileW, SHAFT_RIGHT - x);
        const n = hash(x, f * 17);
        fill(ctx, c.mortar, x, fy, w, crustH);
        fill(
          ctx,
          isMilestone ? c.stepHi : n < 0.25 ? c.hi : c.step,
          x + 1,
          fy + 1,
          Math.max(1, w - 2),
          crustH - 2,
        );
        fill(
          ctx,
          isMilestone ? c.acc[0] : c.stepHi,
          x,
          fy,
          w,
          isMilestone ? 2 : 1,
        );
        // Embedded ore / bone / crystal glints inside the crust
        if (n > 0.72 && w >= 8) {
          fill(ctx, c.acc[n > 0.88 ? 1 : 0], x + 3, fy + 2, 3, 2);
        }
      }
      // Subtle under-shadow for depth
      fill(
        ctx,
        "rgba(0,0,0,0.45)",
        SHAFT_LEFT,
        fy + crustH,
        SHAFT_RIGHT - SHAFT_LEFT,
        2,
      );

      // Glowing stress cracks right beneath the character during charge or settle!
      if (
        isCurrentFloor &&
        (frame.phase === "charge" || frame.phase === "settle")
      ) {
        const crackSpan =
          frame.phase === "charge"
            ? Math.round(6 + frame.charge * 26)
            : Math.round(14 + (1 - frame.settle) * 16);
        fill(ctx, "#0b0a10", CAM_X - crackSpan / 2, fy + 1, crackSpan, 2);
        fill(
          ctx,
          profile.accent,
          CAM_X - crackSpan / 3,
          fy,
          (crackSpan * 2) / 3,
          1,
        );
      }
    } else {
      // Broken floor: jagged rock stubs remain anchored to the shaft walls!
      const gapHalf =
        frame.tier === "meteor" ? 36 : frame.tier === "drill" ? 30 : 24;
      const leftStubW = Math.max(8, CAM_X - gapHalf - SHAFT_LEFT);
      const rightStart = CAM_X + gapHalf;
      const rightStubW = Math.max(8, SHAFT_RIGHT - rightStart);

      fill(ctx, c.step, SHAFT_LEFT, fy, leftStubW, 5);
      fill(ctx, c.stepHi, SHAFT_LEFT, fy, leftStubW - 2, 1);
      fill(ctx, c.step, rightStart, fy, rightStubW, 5);
      fill(ctx, c.stepHi, rightStart + 2, fy, rightStubW - 2, 1);

      // Parabolic flying rubble chunks right after breaking through this floor!
      if (age > 0 && age < 1.9 && frame.phase === "dive") {
        const chunkCount =
          frame.tier === "meteor" ? 10 : frame.tier === "drill" ? 8 : 6;
        for (let i = 0; i < chunkCount; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const speedX =
            16 + hash(f, i * 13) * (frame.tier === "meteor" ? 42 : 28);
          const launchY = -(14 + hash(f, i * 29) * 28);
          const rx = CAM_X + side * (4 + speedX * age);
          const ry = fy + launchY * age + 34 * age * age;
          const size = Math.max(
            1,
            Math.round((i % 3 === 0 ? 4 : 3) * (1 - age / 2.2)),
          );
          const col =
            i % 4 === 0 ? profile.accent : i % 2 === 0 ? c.stepHi : c.wall;
          fill(ctx, col, rx, ry, size, size);
        }
        // Horizontal shatter flash across the broken gap
        if (age < 0.35 && frame.tier !== "chip") {
          const span = Math.round(gapHalf * (0.7 + age * 2));
          fill(
            ctx,
            frame.tier === "meteor" ? "#fff7d6" : profile.accent,
            CAM_X - span,
            fy,
            span * 2,
            frame.tier === "meteor" ? 2 : 1,
          );
        }
      }
    }
  }
}

/** Rugged shaft walls, floor plaques, torches, relics and Floor 50 treasure hall. */
function paintWallsAndLandmarks(
  ctx: Ctx,
  depth: number,
  clock: number,
  frame: ExpeditionFrame,
  points: number,
) {
  const camY = depth * PX_PER_FLOOR;
  const brickH = 6;
  const brickW = 10;

  for (let sy = -brickH; sy < SCENE_H + brickH; sy += brickH) {
    const wy = Math.floor((sy + camY - CAM_Y) / brickH);
    const y = wy * brickH - (camY - CAM_Y);
    const floor = Math.max(0, Math.floor((wy * brickH) / PX_PER_FLOOR));
    const c = colorsOf(biomeOf(floor));

    paintBrickStrip(ctx, 0, SHAFT_LEFT, y, wy, brickW, brickH, 0, c);
    const leftLip = Math.round((hash(3, wy) - 0.5) * 4);
    fill(ctx, c.stepHi, SHAFT_LEFT + leftLip - 2, y, 2, brickH);
    fill(ctx, "rgba(0,0,0,.45)", SHAFT_LEFT + leftLip, y, 2, brickH);

    paintBrickStrip(
      ctx,
      SHAFT_RIGHT,
      GAUGE_X - 2,
      y,
      wy,
      brickW,
      brickH,
      99,
      c,
    );
    const rightLip = Math.round((hash(11, wy) - 0.5) * 4);
    fill(ctx, c.stepHi, SHAFT_RIGHT + rightLip, y, 2, brickH);
  }

  paintFloorBarriers(ctx, depth, frame, points);

  const firstFloor = Math.max(0, Math.floor(depth) - 4);
  const lastFloor = Math.min(FLOORS, Math.ceil(depth) + 4);
  for (let f = firstFloor; f <= lastFloor; f++) {
    const fy = CAM_Y + (f - depth) * PX_PER_FLOOR;
    const c = colorsOf(biomeOf(f));
    const isMilestone = f > 0 && f % 10 === 0;

    if (f === 1 || f % 2 === 0 || isMilestone) {
      const labelW = String(f).length * 4 + 3;
      const px = SHAFT_LEFT - labelW - 6;
      const py = fy - 6;
      fill(ctx, PLAQUE.border, px - 1, py - 1, labelW + 2, 9);
      fill(ctx, isMilestone ? c.acc[0] : PLAQUE.face, px, py, labelW, 7);
      drawDigits(ctx, f, px + 2, py + 1, PLAQUE.ink);
    }

    if (f > 0 && f % 5 === 0) {
      const flame = Math.floor(clock * 9 + f) % 3;
      const tx = SHAFT_RIGHT + 6;
      const ty = fy - 12;
      fill(ctx, TORCH.stick, tx, ty + 4, 2, 6);
      fill(ctx, flame ? TORCH.flame : TORCH.bright, tx - 1, ty, 4, 4);
      fill(ctx, TORCH.core, tx, ty + 1, 2, 2);
    }

    const relic = RELICS.find((item) => item.floor === f);
    if (relic && f > 1 && depth < f + 0.6) {
      const bob = Math.sin(clock * 4 + f) * 2;
      const rx = SHAFT_RIGHT - 18;
      const ry = fy - 11 + bob;
      fill(ctx, relic.color + "33", rx - 7, ry - 7, 14, 14);
      drawRelicCanvas(ctx, relic.id, rx, ry);
    }
  }

  // Floor 50 Golden Treasure Vault!
  const vaultY = CAM_Y + (FLOORS - depth) * PX_PER_FLOOR;
  if (vaultY > -20 && vaultY < SCENE_H + 30) {
    fill(ctx, "#3e3018", SHAFT_LEFT, vaultY + 1, SHAFT_RIGHT - SHAFT_LEFT, 48);
    fill(
      ctx,
      TREASURE.gold,
      SHAFT_LEFT,
      vaultY + 1,
      SHAFT_RIGHT - SHAFT_LEFT,
      2,
    );
    for (let r = 0; r < 3; r++) {
      fill(
        ctx,
        "rgba(255, 224, 138, 0.08)",
        SHAFT_LEFT + 20 + r * 44,
        vaultY - 56,
        18,
        56,
      );
    }
    paintTreasure(ctx, CAM_X + 34, vaultY + 1);
    paintTreasure(ctx, CAM_X - 46, vaultY + 1);
  }
}

export function paintTreasure(ctx: Ctx, x: number, floor: number) {
  if (x < -24 || x > SCENE_W + 24) return;
  const top = floor - 9;
  fill(ctx, PLAQUE.border, x - 1, top - 1, 14, 10);
  fill(ctx, TREASURE.wood, x, top, 12, 8);
  fill(ctx, TREASURE.dark, x, top + 3, 12, 1);
  fill(ctx, TREASURE.gold, x, top + 2, 12, 1);
  fill(ctx, TREASURE.gold, x + 5, top + 2, 2, 3);
  fill(ctx, TREASURE.shine, x + 1, top, 2, 1);
  for (let k = 0; k < 7; k++)
    fill(
      ctx,
      k % 3 ? TREASURE.gold : TREASURE.shine,
      x - 5 + k * 3,
      floor - 2 - (k % 2),
      2,
      2,
    );
}

/** Tiered character trails, auras, dust clouds and landing shockwaves. */
function paintMotionEffects(
  ctx: Ctx,
  frame: ExpeditionFrame,
  clock: number,
  points: number,
  feetY: number,
) {
  if (frame.phase === "idle" || frame.phase === "done") return;
  const profile = motionProfile(points);
  const tier: MotionTier = frame.tier;

  if (frame.phase === "charge") {
    const p = frame.charge;
    if (tier === "chip") {
      const spread = Math.round(p * 12);
      fill(ctx, "#8a94ad", CAM_X - 8 - spread, CAM_Y - 2, 3, 2);
      fill(ctx, "#8a94ad", CAM_X + 5 + spread, CAM_Y - 2, 3, 2);
    } else if (tier === "dig") {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + clock * 9;
        const r = 18 * (1 - p * 0.55);
        fill(
          ctx,
          profile.accent,
          CAM_X + Math.cos(a) * r,
          feetY - 8 + Math.sin(a) * r * 0.5,
          2,
          2,
        );
      }
    } else {
      const ringR = Math.round(28 * (1 - p * 0.72));
      const count = tier === "meteor" ? 16 : 10;
      for (let i = 0; i < count; i++) {
        const a =
          (i / count) * Math.PI * 2 + clock * (tier === "meteor" ? 16 : 10);
        const rx = CAM_X + Math.cos(a) * ringR;
        const ry = feetY - 10 + Math.sin(a) * ringR * 0.65;
        fill(
          ctx,
          i % 2 ? profile.accent : profile.secondary,
          rx,
          ry,
          tier === "meteor" ? 3 : 2,
          tier === "meteor" ? 3 : 2,
        );
      }
    }
    return;
  }

  if (frame.phase === "dive") {
    const speed = Math.max(0.2, frame.speed);
    if (tier !== "chip") {
      const streakCount = tier === "meteor" ? 18 : tier === "drill" ? 12 : 6;
      for (let i = 0; i < streakCount; i++) {
        const sx =
          SHAFT_LEFT + 6 + hash(i, 31) * (SHAFT_RIGHT - SHAFT_LEFT - 12);
        const len =
          tier === "meteor"
            ? 14 + (i % 4) * 6
            : tier === "drill"
              ? 9 + (i % 3) * 5
              : 5 + (i % 3) * 3;
        const sy =
          ((((hash(i, 47) * SCENE_H - clock * (110 + speed * 240)) %
            (SCENE_H + 30)) +
            SCENE_H +
            30) %
            (SCENE_H + 30)) -
          20;
        const col =
          tier === "meteor"
            ? i % 3 === 0
              ? "#fff7d6"
              : i % 2
                ? profile.accent
                : profile.secondary
            : i % 2
              ? profile.accent
              : profile.secondary;
        fill(ctx, col, sx, sy, 1, len);
      }
    }

    if (tier === "dig") {
      // Crisp emerald aerodynamic ribbon trail behind the diving character
      for (let k = 0; k < 7; k++) {
        const sway = Math.round(Math.sin(clock * 18 + k * 0.8) * 2);
        fill(
          ctx,
          k < 3 ? "#cce5a4" : profile.accent,
          CAM_X - 7 - k + sway,
          feetY - 12 - k * 4,
          2,
          4,
        );
        fill(
          ctx,
          k < 3 ? "#cce5a4" : profile.accent,
          CAM_X + 5 + k - sway,
          feetY - 12 - k * 4,
          2,
          4,
        );
      }
    } else if (tier === "drill") {
      // Swirling helical cyan/indigo drill vortex around & beneath feet
      const spin = clock * 26;
      for (let k = 0; k < 10; k++) {
        const phase = spin + k * 0.9;
        const radius = 14 - k * 1.1;
        const hx = CAM_X + Math.cos(phase) * radius;
        const hy = feetY - 6 + k * 1.5;
        fill(ctx, k % 2 ? profile.accent : profile.secondary, hx - 2, hy, 4, 2);
      }
      // Bright downward vortex core
      for (let row = 0; row < 9; row++) {
        const hw = Math.max(1, Math.round(9 - row));
        fill(
          ctx,
          row % 2 === 0 ? "#e8ffff" : profile.accent,
          CAM_X - hw,
          feetY + 1 + row,
          hw * 2,
          1,
        );
      }
    } else if (tier === "meteor") {
      // Organic multi-layered pixel comet flame enveloping the falling character
      for (let k = 0; k < 24; k++) {
        const flicker = Math.round(Math.sin(clock * 32 + k * 0.7) * 2.5);
        const w = Math.max(2, Math.round(26 - k * 0.95));
        const col =
          k < 4
            ? "#fff7d6"
            : k < 10
              ? "#ffd35c"
              : k < 17
                ? "#ff7a2a"
                : "#c8a1ed";
        fill(ctx, col, CAM_X - w / 2 + flicker, feetY - 14 - k * 2.3, w, 3);
      }
      // Incandescent bow shock under feet
      fill(ctx, "#fff7d6", CAM_X - 13, feetY + 1, 26, 3);
      fill(ctx, "#ffd35c", CAM_X - 18, feetY - 1, 36, 2);
    }
    return;
  }

  if (frame.phase === "settle") {
    const s = frame.settle;
    // Billowing lateral pixel dust clouds on landing!
    const dustSpread = Math.round(8 + s * (tier === "meteor" ? 56 : 34));
    const dustSize = Math.max(
      1,
      Math.round((1 - s) * (tier === "meteor" ? 7 : 5)),
    );
    const dustCol = tier === "meteor" ? "#ffe49a" : "#d6d8dd";
    for (const side of [-1, 1]) {
      fill(
        ctx,
        dustCol,
        CAM_X + side * dustSpread - dustSize / 2,
        CAM_Y - dustSize,
        dustSize,
        dustSize,
      );
      fill(
        ctx,
        profile.accent,
        CAM_X + side * (dustSpread * 0.65),
        CAM_Y - Math.round(dustSize * 0.7),
        Math.max(1, dustSize - 1),
        Math.max(1, dustSize - 1),
      );
    }
    // Starburst sparks arcing up on dig/drill/meteor touchdown
    if (tier !== "chip") {
      const burst = tier === "meteor" ? 14 : tier === "drill" ? 10 : 6;
      for (let i = 0; i < burst; i++) {
        const angle = -Math.PI * (0.1 + (i / (burst - 1 || 1)) * 0.8);
        const dist = (14 + hash(i, 91) * (tier === "meteor" ? 48 : 28)) * s;
        const px = CAM_X + Math.cos(angle) * dist;
        const py = CAM_Y + Math.sin(angle) * dist + s * s * 18;
        fill(
          ctx,
          i % 2 ? profile.accent : "#fff7d6",
          px,
          py,
          tier === "meteor" ? 3 : 2,
          tier === "meteor" ? 3 : 2,
        );
      }
    }
  }
}

/** Right-edge live depth gauge showing all 5 zones and current marker. */
function paintDepthGauge(ctx: Ctx, depth: number, clock: number) {
  fill(ctx, "#0b0a10", GAUGE_X - 2, 0, SCENE_W - GAUGE_X + 2, SCENE_H);
  fill(ctx, "#2c2e38", GAUGE_X - 1, GAUGE_TOP - 1, GAUGE_W + 2, GAUGE_H + 2);

  const zones: readonly { color: string }[] = [
    { color: BIOME_COLORS.stone.stepHi },
    { color: BIOME_COLORS.catacombs.acc[0] },
    { color: BIOME_COLORS.crystals.acc[0] },
    { color: BIOME_COLORS.lava.acc[0] },
    { color: BIOME_COLORS.lair.acc[0] },
  ];
  const segH = GAUGE_H / zones.length;
  zones.forEach((zone, index) => {
    const zy = GAUGE_TOP + index * segH;
    fill(ctx, zone.color + "44", GAUGE_X, zy, GAUGE_W, segH - 1);
    fill(ctx, zone.color, GAUGE_X - 2, zy, 2, 1);
  });

  const ratio = Math.max(0, Math.min(1, depth / FLOORS));
  const fillH = Math.round(ratio * GAUGE_H);
  const currentC = colorsOf(biomeOf(Math.floor(depth)));
  fill(ctx, currentC.acc[0], GAUGE_X + 1, GAUGE_TOP, GAUGE_W - 2, fillH);

  const my = GAUGE_TOP + fillH;
  const pulse = Math.sin(clock * 8) > 0 ? "#ffffff" : "#ffe49a";
  fill(ctx, "#0b0a10", GAUGE_X - 3, my - 2, GAUGE_W + 6, 5);
  fill(ctx, pulse, GAUGE_X - 2, my - 1, GAUGE_W + 4, 3);
  fill(
    ctx,
    TREASURE.gold,
    GAUGE_X + 1,
    GAUGE_TOP + GAUGE_H + 3,
    GAUGE_W - 2,
    3,
  );
}

export function paintSlime(
  ctx: Ctx,
  fx: number,
  fy: number,
  { body, press, lifted }: HelmetState,
  {
    blink,
    beam,
    diving = false,
  }: { blink: boolean; beam: boolean; diving?: boolean },
) {
  const S = SLIME_COLORS;
  const w = Math.max(10, Math.round(body.w));
  const h = Math.max(8, Math.round(body.h));
  const top = Math.round(fy - h);
  const half = (row: number) => {
    const yn = Math.min(1, ((row + 0.5) / h) * 1.25);
    return (w / 2) * Math.sqrt(Math.max(0, 1 - (1 - yn) ** 2));
  };
  for (let row = 0; row < h; row++) {
    const hw = Math.max(1, Math.round(half(row)));
    const x0 = Math.round(fx - hw);
    const x1 = Math.round(fx + hw) - 1;
    for (let x = x0; x <= x1; x++) {
      let c = row === h - 1 ? S.base : row > h - 3 ? S.shade : S.body;
      if (x === x0 || x === x1 || row === 0) c = S.outline;
      fill(ctx, c, x, top + row);
    }
  }
  fill(ctx, S.outline, fx - w / 2, fy, w, 1);
  const shine = top + Math.round(h * 0.45);
  fill(ctx, S.shine, fx - w / 2 + 3, shine, 1, 2);
  fill(ctx, S.shine, fx - w / 2 + 4, shine - 1);
  const ey = top + Math.round(h * 0.58);
  const ex = Math.round(fx - 2);
  for (const dx of [0, 4])
    fill(ctx, S.eye, ex + dx, blink ? ey + 1 : ey, 1, blink ? 1 : 2);
  fill(ctx, S.mouth, ex + 1, ey + 3, 3, 1);
  if (diving) fill(ctx, S.mouth, ex + 2, ey + 4);

  const domeTop = top - 1 + lifted;
  const seat = top + Math.max(3, Math.round(h * 0.3)) + press + lifted;
  const edges = (y: number, back = 0, front = 0) => {
    const row = Math.max(0, Math.min(h - 1, y - lifted - top));
    const span = Math.max(2, Math.round(half(row))) + 1;
    return [Math.round(fx - span) - back, Math.round(fx + span) - 1 + front];
  };
  for (let y = domeTop; y < seat; y++) {
    const [x0, x1] = edges(y);
    for (let x = x0; x <= x1; x++) {
      let c = S.helmet;
      if (y === domeTop || x === x0 || x === x1) c = S.helmetOutline;
      else if (x === x0 + 1 && y < seat - 1) c = S.helmetShine;
      else if (x === Math.round(fx) - 1) c = S.helmetShade;
      fill(ctx, c, x, y);
    }
  }
  const [b0, b1] = edges(seat, 1, 1);
  for (let x = b0; x <= b1; x++)
    fill(ctx, x === b0 || x === b1 ? S.helmetOutline : S.helmetShade, x, seat);
  fill(ctx, S.helmetOutline, b0, seat + 1, b1 - b0 + 1, 1);

  const ly = Math.max(domeTop + 1, seat - 4);
  const lx = Math.round(fx - 2);
  for (const [a, b] of [
    [1, 0],
    [2, 0],
    [0, 1],
    [3, 1],
    [0, 2],
    [3, 2],
    [1, 3],
    [2, 3],
  ])
    fill(ctx, S.lampRim, lx + a, ly + b);
  fill(ctx, S.lamp, lx + 1, ly + 1, 2, 2);

  if (beam) {
    for (let i = 0; i < 30; i++) {
      const span = 4 + Math.floor(i * 0.72);
      fill(ctx, S.beam, fx - span / 2, fy + 2 + i, span, 1);
    }
  }
}

/** A 24 × 24 companion sprite with squash/stretch pivoted around feet `(fx, fy)`. */
export function paintSprite(
  ctx: Ctx,
  id: string,
  frame: "idle" | "blink" | "walkA",
  fx: number,
  fy: number,
  flip: boolean,
  scaleX = 1,
  scaleY = 1,
) {
  const sprite = PET_SPRITES[id];
  if (!sprite) return;
  const rows = sprite.frames[frame];
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(fx), Math.round(fy));
  ctx.scale(scaleX, scaleY);
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = sprite.palette[row[i]];
      if (row[i] === "." || !color) continue;
      const px = -12 + (flip ? row.length - 1 - i : i);
      const py = -22 + j;
      ctx.fillStyle = color;
      ctx.fillRect(px, py, 1, 1);
    }
  });
  ctx.restore();
}

export function paintVignette(ctx: Ctx, flash: number, accent: string) {
  const gradient = ctx.createRadialGradient(
    CAM_X,
    CAM_Y,
    36,
    CAM_X,
    CAM_Y,
    136,
  );
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(1, "rgba(0,0,0,.56)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, GAUGE_X - 2, SCENE_H);

  if (flash > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, flash);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, GAUGE_X - 2, SCENE_H);
    ctx.restore();
  }
}

/** Paints one complete frame of the vertical Raridade expedition. */
export function paintExpeditionScene(
  ctx: Ctx,
  frame: ExpeditionFrame,
  clock: number,
  points: number,
  companion: string | null,
  facesLeft: boolean,
  reduced: boolean,
) {
  const sx =
    !reduced && frame.shake > 0.05
      ? Math.round(Math.sin(clock * 78) * frame.shake)
      : 0;
  const sy =
    !reduced && frame.shake > 0.05
      ? Math.round(Math.cos(clock * 91) * frame.shake)
      : 0;

  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  ctx.save();
  ctx.translate(sx, sy);

  paintBackdrop(ctx, frame.depth, reduced ? 0 : clock);
  paintWallsAndLandmarks(ctx, frame.depth, reduced ? 0 : clock, frame, points);

  const charY = CAM_Y + (reduced ? 0 : frame.charOffsetY);
  const wobbleX =
    !reduced && frame.phase === "dive" && frame.tier === "drill"
      ? Math.round(Math.sin(clock * 46) * 2)
      : 0;

  paintMotionEffects(ctx, frame, reduced ? 0 : clock, points, charY);

  const idle = breathe(reduced ? 0 : clock);
  const activeMotion =
    !reduced && frame.phase !== "idle" && frame.phase !== "done";
  const w = activeMotion ? 18 * frame.scaleX : idle.w;
  const h = activeMotion ? 13 * frame.scaleY : idle.h;
  const press: 0 | 1 =
    frame.phase === "charge" || (frame.phase === "settle" && frame.settle < 0.3)
      ? 1
      : 0;
  const lifted = frame.phase === "dive" ? -2 : 0;
  const blink = !reduced && frame.phase !== "dive" && clock % 2.4 < 0.13;

  if (companion) {
    const spriteFrame =
      frame.phase === "dive" ? "walkA" : blink ? "blink" : "idle";
    paintSprite(
      ctx,
      companion,
      spriteFrame,
      CAM_X + wobbleX,
      charY,
      facesLeft,
      activeMotion ? frame.scaleX : 1,
      activeMotion ? frame.scaleY : 1,
    );
  } else {
    const helmet: HelmetState = {
      body: {
        w,
        h,
        lift: 0,
        travel: 0,
        air: frame.phase === "dive",
        hop: 0,
        x: 0,
        y: 0,
      },
      press,
      lifted,
    };
    paintSlime(ctx, CAM_X + wobbleX, charY, helmet, {
      blink,
      beam: frame.phase !== "dive" || frame.tier === "chip",
      diving: frame.phase === "dive",
    });
  }

  const profile = motionProfile(points);
  paintVignette(ctx, reduced ? 0 : frame.flash, profile.accent);
  ctx.restore();

  paintDepthGauge(ctx, frame.depth, reduced ? 0 : clock);
}
