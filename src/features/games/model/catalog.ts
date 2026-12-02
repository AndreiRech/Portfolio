/**
 * Structured catalog for the games hub navigation, quick switcher and search.
 * Keeps daily challenges, free-play games and collection pages cleanly grouped.
 */
import type {
  DailyRecord,
  HistoryGame,
  Outcome,
} from "../daily/model/history.ts";
import { MODES, type TermoMode } from "../termo/model/modes.ts";

export const GAME_ACTIVITIES = [
  "memory",
  "songs",
  "higher-lower",
  "duel",
  "termo",
  "conexo",
  "crossword",
  "rarity",
  "sudoku",
  "minesweeper",
  "color",
  "scale",
  "companions",
] as const;
export type GameActivity = (typeof GAME_ACTIVITIES)[number];
export type ArcadePage = GameActivity | "cases" | "inventory";

export const GAME_GROUPS = {
  daily: ["termo", "conexo", "crossword", "rarity", "color", "scale"],
} as const satisfies Record<string, readonly GameActivity[]>;

/** Unlimited games whose daily challenge (`mode=daily`) sits in the daily section. */
export const DAILY_MODE_GAMES = ["songs", "higher-lower"] as const;

export type CatalogSection = "daily" | "arcade" | "collection";
export const CATALOG_SECTIONS: readonly CatalogSection[] = [
  "daily",
  "arcade",
  "collection",
];

export type CatalogEntry = {
  id: string;
  page: ArcadePage;
  mode?: "daily";
  section: CatalogSection;
  href: string;
  historyGames?: readonly HistoryGame[];
  portugueseOnly?: boolean;
  termoModes?: readonly TermoMode[];
};

const TERMO_HISTORY: readonly HistoryGame[] = [
  "termo",
  "termo-dueto",
  "termo-quarteto",
  "termo-counts",
  "termo-locked",
  "termo-between",
  "termo-liar",
];

export const CATALOG_ENTRIES: readonly CatalogEntry[] = [
  {
    id: "termo",
    page: "termo",
    section: "daily",
    href: "/games?activity=termo&mode=classic",
    historyGames: TERMO_HISTORY,
    portugueseOnly: true,
    termoModes: MODES,
  },
  {
    id: "conexo",
    page: "conexo",
    section: "daily",
    href: "/games?activity=conexo",
    historyGames: ["conexo"],
    portugueseOnly: true,
  },
  {
    id: "crossword",
    page: "crossword",
    section: "daily",
    href: "/games?activity=crossword",
    historyGames: ["crossword"],
    portugueseOnly: true,
  },
  {
    id: "rarity",
    page: "rarity",
    section: "daily",
    href: "/games?activity=rarity",
    historyGames: ["rarity"],
    portugueseOnly: true,
  },
  {
    id: "color",
    page: "color",
    section: "daily",
    href: "/games?activity=color",
    historyGames: ["color"],
  },
  {
    id: "scale",
    page: "scale",
    section: "daily",
    href: "/games?activity=scale",
    historyGames: ["scale"],
  },
  {
    id: "songs-daily",
    page: "songs",
    mode: "daily",
    section: "daily",
    href: "/games?activity=songs&mode=daily",
    historyGames: ["songs"],
  },
  {
    id: "higher-lower-daily",
    page: "higher-lower",
    mode: "daily",
    section: "daily",
    href: "/games?activity=higher-lower&mode=daily",
    historyGames: ["higher-lower"],
  },
  {
    id: "songs",
    page: "songs",
    section: "arcade",
    href: "/games?activity=songs",
  },
  {
    id: "higher-lower",
    page: "higher-lower",
    section: "arcade",
    href: "/games?activity=higher-lower",
  },
  {
    id: "sudoku",
    page: "sudoku",
    section: "arcade",
    href: "/games?activity=sudoku",
  },
  {
    id: "minesweeper",
    page: "minesweeper",
    section: "arcade",
    href: "/games?activity=minesweeper",
  },
  {
    id: "duel",
    page: "duel",
    section: "arcade",
    href: "/games?activity=duel",
  },
  {
    id: "memory",
    page: "memory",
    section: "arcade",
    href: "/games?activity=memory",
  },
  {
    id: "cases",
    page: "cases",
    section: "collection",
    href: "/cases",
  },
  {
    id: "inventory",
    page: "inventory",
    section: "collection",
    href: "/inventory",
  },
  {
    id: "companions",
    page: "companions",
    section: "collection",
    href: "/games?activity=companions",
  },
];

export const hasDailyMode = (page: ArcadePage) =>
  (DAILY_MODE_GAMES as readonly string[]).includes(page);

export function findCatalogEntry(
  page: ArcadePage,
  mode?: string,
): CatalogEntry {
  const daily = hasDailyMode(page) && mode === "daily";
  return (
    CATALOG_ENTRIES.find(
      (entry) =>
        entry.page === page && Boolean(entry.mode === "daily") === daily,
    ) ?? CATALOG_ENTRIES[0]
  );
}

export function entriesInSection(
  section: CatalogSection,
): readonly CatalogEntry[] {
  return CATALOG_ENTRIES.filter((entry) => entry.section === section);
}

/** Cycles across the full ordered catalog so previous/next traverses games and categories. */
export function adjacentEntries(page: ArcadePage, mode?: string) {
  const current = findCatalogEntry(page, mode);
  const index = CATALOG_ENTRIES.findIndex((entry) => entry.id === current.id);
  const safeIndex = index === -1 ? 0 : index;
  const total = CATALOG_ENTRIES.length;
  return {
    current,
    index: safeIndex,
    total,
    prev: CATALOG_ENTRIES[(safeIndex - 1 + total) % total],
    next: CATALOG_ENTRIES[(safeIndex + 1) % total],
  };
}

const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function matchesCatalogQuery(
  query: string,
  candidates: readonly string[],
): boolean {
  const needle = fold(query);
  if (!needle) return true;
  return candidates.some((candidate) => fold(candidate).includes(needle));
}

/** Today's outcome for a daily catalog entry, preferring a win across Termo modes. */
export function entryDailyStatus(
  entry: CatalogEntry,
  history: readonly DailyRecord[],
  todayKey: string | null,
): Outcome | null {
  if (!todayKey || !entry.historyGames?.length) return null;
  let status: Outcome | null = null;
  for (const record of history) {
    if (record.date === todayKey && entry.historyGames.includes(record.game)) {
      if (record.outcome === "won") return "won";
      status = "lost";
    }
  }
  return status;
}

/** First daily game not yet finished today (respecting language preference first). */
export function nextDailyEntry(
  history: readonly DailyRecord[],
  todayKey: string | null,
  language: "pt" | "en",
): CatalogEntry {
  const daily = entriesInSection("daily");
  const preferred =
    language === "en" ? daily.filter((entry) => !entry.portugueseOnly) : daily;
  return (
    preferred.find((entry) => !entryDailyStatus(entry, history, todayKey)) ??
    daily.find((entry) => !entryDailyStatus(entry, history, todayKey)) ??
    preferred[0] ??
    daily[0]
  );
}
