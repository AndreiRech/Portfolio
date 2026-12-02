"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/shared/ui/useReducedMotion";
import { FACES_LEFT } from "@/features/companions/data/petSprites";
import { biomeOf, type Biome } from "../model/descent";
import {
  expeditionAt,
  motionProfile,
  totalExpeditionSeconds,
  type MotionTier,
} from "../model/expedition";
import { SCENE_H, SCENE_W, paintExpeditionScene } from "./paintDungeon";

type DungeonSceneProps = {
  from: number;
  to: number;
  companion: string | null;
  floorLabel: string;
  biomeNames: Record<Biome, string>;
  motionNames: Record<MotionTier, string>;
  zoneReachedTemplate: string;
  /** Increment when starting a fresh reveal animation. */
  runId?: number;
  /** Increment to immediately settle the current animation. */
  skipSignal?: number;
  onStep?: (
    shownPoints: number,
    floor: number,
    totalPoints: number,
    biome: Biome,
  ) => void;
  onBiomeCross?: (biome: Biome) => void;
  onComplete?: (totalPoints: number) => void;
};

/**
 * Live vertical excavation canvas for Raridade.
 * Drives canvas drawing and HUD counters directly in requestAnimationFrame
 * so React only updates on integer floor ticks and completion.
 */
export default function DungeonScene({
  from,
  to,
  companion,
  floorLabel,
  biomeNames,
  motionNames,
  zoneReachedTemplate,
  runId = 0,
  skipSignal = 0,
  onStep,
  onBiomeCross,
  onComplete,
}: DungeonSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hudFloor = useRef<HTMLSpanElement>(null);
  const hudDelta = useRef<HTMLSpanElement>(null);
  const hudBanner = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const callbacksRef = useRef({ onStep, onBiomeCross, onComplete });
  const copyRef = useRef({
    floorLabel,
    biomeNames,
    motionNames,
    zoneReachedTemplate,
  });
  useEffect(() => {
    callbacksRef.current = { onStep, onBiomeCross, onComplete };
    copyRef.current = {
      floorLabel,
      biomeNames,
      motionNames,
      zoneReachedTemplate,
    };
  }, [
    onStep,
    onBiomeCross,
    onComplete,
    floorLabel,
    biomeNames,
    motionNames,
    zoneReachedTemplate,
  ]);

  const skipRef = useRef(skipSignal);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;

    const points = Math.max(0, to - from);
    const profile = motionProfile(points);
    const total = totalExpeditionSeconds(points);
    const facesLeft = companion ? FACES_LEFT.has(companion) : false;

    let lastFloor = from;
    let lastBiome = biomeOf(from);
    let completed = points === 0;
    let bannerUntil = 0;

    const updateHud = (
      floor: number,
      biome: Biome,
      shownPoints: number,
      phase: string,
      clock: number,
    ) => {
      const labels = copyRef.current;
      if (hudFloor.current) {
        hudFloor.current.textContent = `${labels.floorLabel} ${floor} · ${labels.biomeNames[biome]}`;
      }
      if (hudDelta.current) {
        if (points > 0 && phase !== "idle") {
          hudDelta.current.dataset.visible = "true";
          hudDelta.current.dataset.tier = profile.tier;
          hudDelta.current.textContent =
            shownPoints > 0
              ? `+${shownPoints} · ${labels.motionNames[profile.tier]}`
              : labels.motionNames[profile.tier];
        } else {
          hudDelta.current.dataset.visible = "false";
        }
      }
      if (hudBanner.current) {
        hudBanner.current.dataset.visible =
          clock < bannerUntil ? "true" : "false";
      }
    };

    if (reduced || skipSignal > skipRef.current) {
      skipRef.current = skipSignal;
      const finalFrame = expeditionAt(total + 1, from, to);
      paintExpeditionScene(
        ctx,
        finalFrame,
        0,
        points,
        companion,
        facesLeft,
        true,
      );
      updateHud(to, biomeOf(to), points, "done", 99);
      if (points > 0) {
        callbacksRef.current.onStep?.(points, to, points, biomeOf(to));
        callbacksRef.current.onComplete?.(points);
      }
      return;
    }

    let raf = 0;
    let start: number | null = null;
    const loop = (now: number) => {
      start ??= now;
      const clock = (now - start) / 1000;
      const frame = expeditionAt(clock, from, to);
      paintExpeditionScene(
        ctx,
        frame,
        clock,
        points,
        companion,
        facesLeft,
        false,
      );

      if (points > 0 && frame.floor > lastFloor) {
        lastFloor = frame.floor;
        const b = biomeOf(frame.floor);
        if (b !== lastBiome) {
          lastBiome = b;
          bannerUntil = clock + 1.5;
          if (hudBanner.current) {
            hudBanner.current.textContent =
              copyRef.current.zoneReachedTemplate.replace(
                "{biome}",
                copyRef.current.biomeNames[b],
              );
          }
          callbacksRef.current.onBiomeCross?.(b);
        }
        callbacksRef.current.onStep?.(
          frame.shownPoints,
          frame.floor,
          points,
          b,
        );
      }

      if (!completed && frame.done) {
        completed = true;
        callbacksRef.current.onStep?.(points, to, points, biomeOf(to));
        callbacksRef.current.onComplete?.(points);
      }

      updateHud(
        frame.floor,
        frame.biome,
        frame.shownPoints,
        frame.phase,
        clock,
      );
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [from, to, companion, runId, skipSignal, reduced]);

  return (
    <div
      className="dungeon-scene"
      data-tier={to > from ? motionProfile(to - from).tier : undefined}
    >
      <canvas
        ref={canvas}
        width={SCENE_W}
        height={SCENE_H}
        aria-hidden="true"
      />
      <span className="dungeon-hud" ref={hudFloor}>
        {`${floorLabel} ${from} · ${biomeNames[biomeOf(from)]}`}
      </span>
      <span
        className="dungeon-delta"
        ref={hudDelta}
        data-visible="false"
        aria-hidden="true"
      />
      <div
        className="dungeon-zone-banner"
        ref={hudBanner}
        data-visible="false"
        aria-hidden="true"
      />
    </div>
  );
}
