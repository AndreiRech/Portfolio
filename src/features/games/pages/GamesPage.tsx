"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSettings } from "@/shared/i18n/SettingsContext";
import { playCopy } from "@/shared/i18n/play";
import ArcadeHeading from "@/features/games/components/ArcadeHeading";
import {
  GAME_ACTIVITIES,
  GAME_GROUPS,
  hasDailyMode,
  type GameActivity,
} from "@/features/games/model/catalog";

function LoadingGame() {
  const { language } = useSettings();
  return (
    <div className="game-loading" role="status">
      {playCopy[language].loading}
    </div>
  );
}
const GAMES: Record<GameActivity, React.ComponentType> = {
  memory: dynamic(() => import("../memory/components/MemoryGame"), {
    loading: LoadingGame,
  }),
  songs: dynamic(() => import("../songs/components/SongGame"), {
    loading: LoadingGame,
  }),
  "higher-lower": dynamic(
    () => import("../higher-lower/components/HigherLowerGame"),
    { loading: LoadingGame },
  ),
  duel: dynamic(() => import("../duel/components/DuelGame"), {
    loading: LoadingGame,
  }),
  termo: dynamic(() => import("../termo/components/TermoGame"), {
    loading: LoadingGame,
  }),
  conexo: dynamic(() => import("../conexo/components/ConexoGame"), {
    loading: LoadingGame,
  }),
  crossword: dynamic(() => import("../crossword/components/CrosswordGame"), {
    loading: LoadingGame,
  }),
  rarity: dynamic(() => import("../rarity/components/RarityGame"), {
    loading: LoadingGame,
  }),
  sudoku: dynamic(() => import("../sudoku/components/SudokuGame"), {
    loading: LoadingGame,
  }),
  minesweeper: dynamic(
    () => import("../minesweeper/components/MinesweeperGame"),
    { loading: LoadingGame },
  ),
  color: dynamic(() => import("../perception/components/ColorGame"), {
    loading: LoadingGame,
  }),
  scale: dynamic(() => import("../perception/components/ScaleGame"), {
    loading: LoadingGame,
  }),
  companions: dynamic(
    () => import("../../companions/components/CompanionLab"),
    { loading: LoadingGame },
  ),
};

const DailyHistory = dynamic(() => import("../daily/components/DailyHistory"));
const DAILY_ACTIVITIES = new Set<GameActivity>(GAME_GROUPS.daily);

export default function Playground() {
  const params = useSearchParams();
  const router = useRouter();
  const [fullscreen, setFullscreen] = useState(false);
  const catalogOpenRef = useRef(false);

  // ASVS 2.2.1: URL input can only select a known activity.
  // Old links used "anime" for Higher or lower.
  const raw = params.get("activity");
  useEffect(() => {
    if (!raw) router.replace("/cases");
  }, [raw, router]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (event.defaultPrevented || catalogOpenRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select")) return;
      setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreen]);

  const toggleFullscreen = useCallback(() => {
    setFullscreen((active) => !active);
  }, []);

  const handleCatalogOpenChange = useCallback((open: boolean) => {
    catalogOpenRef.current = open;
  }, []);

  const requested = raw === "anime" ? "higher-lower" : raw;
  const activity: GameActivity =
    GAME_ACTIVITIES.find((id) => id === requested) ?? "memory";
  const Game = GAMES[activity];
  const showDailyHistory =
    DAILY_ACTIVITIES.has(activity) ||
    (hasDailyMode(activity) && params.get("mode") === "daily");

  if (!raw) return <LoadingGame />;
  return (
    <section
      id="playground"
      className="playground games-page"
      data-fullscreen={fullscreen || undefined}
    >
      <ArcadeHeading
        page={activity}
        mode={params.get("mode") ?? "classic"}
        fullscreen={fullscreen}
        onToggleFullscreen={toggleFullscreen}
        onCatalogOpenChange={handleCatalogOpenChange}
      />
      <div className="game-stage-scroll">
        <div className="game-panel" key={activity}>
          <Game />
        </div>
        {showDailyHistory ? <DailyHistory /> : null}
      </div>
    </section>
  );
}
