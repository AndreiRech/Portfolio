"use client";
import {
  CHEST_PALETTES,
  CHEST_SPRITE_CLOSED,
  CHEST_SPRITE_OPEN,
  RELIC_SPRITES,
} from "../data/dungeon";
import type { ChestTierId, RelicId } from "../model/expedition";

export function RelicIcon({
  id,
  locked = false,
  size = 28,
}: {
  id: RelicId;
  locked?: boolean;
  size?: number;
}) {
  const sprite = RELIC_SPRITES[id];
  const height = sprite.rows.length;
  const width = sprite.rows[0].length;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="relic-pixel-svg"
    >
      {sprite.rows.flatMap((row, y) =>
        [...row].map((cell, x) => {
          if (cell === ".") return null;
          const fill = locked ? "currentColor" : sprite.palette[cell];
          if (!fill) return null;
          return (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={fill}
            />
          );
        }),
      )}
    </svg>
  );
}

export function ExpeditionChestIcon({
  tier,
  opened = false,
  size = 56,
}: {
  tier: ChestTierId;
  opened?: boolean;
  size?: number;
}) {
  const rows = opened ? CHEST_SPRITE_OPEN : CHEST_SPRITE_CLOSED;
  const p = CHEST_PALETTES[tier];
  const palette: Record<string, string> = {
    "#": "#111018",
    W: p.wood,
    B: p.shade,
    G: p.trim,
    S: p.shine,
  };
  const height = rows.length;
  const width = rows[0].length;
  return (
    <svg
      width={size}
      height={Math.round((size * height) / width)}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="expedition-chest-svg"
    >
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) => {
          if (cell === ".") return null;
          const fill = palette[cell];
          if (!fill) return null;
          return (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={fill}
            />
          );
        }),
      )}
    </svg>
  );
}
