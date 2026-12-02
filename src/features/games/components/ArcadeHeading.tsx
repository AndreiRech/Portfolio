"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Maximize2,
  Minimize2,
  PackageOpen,
  Sparkles,
  X,
} from "lucide-react";
import { useCollection } from "@/features/collectibles/hooks/CollectionContext";
import { useSettings } from "@/shared/i18n/SettingsContext";
import { playCopy } from "@/shared/i18n/play";
import { MODES } from "../termo/model/modes";
import { useHistory } from "../daily/hooks/useHistory";
import { useToday } from "../daily/hooks/useDaily";
import {
  CATALOG_SECTIONS,
  adjacentEntries,
  entriesInSection,
  entryDailyStatus,
  hasDailyMode,
  nextDailyEntry,
  type ArcadePage,
  type CatalogEntry,
} from "../model/catalog";

type ArcadeHeadingProps = {
  page: ArcadePage;
  mode?: string;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onCatalogOpenChange?: (open: boolean) => void;
};

/**
 * Compact arcade command bar + grouped slide-over catalog drawer.
 * Keeps the active game above the fold in both standard and fullscreen views.
 */
export default function ArcadeHeading({
  page,
  mode = "classic",
  fullscreen = false,
  onToggleFullscreen,
  onCatalogOpenChange,
}: ArcadeHeadingProps) {
  const selectedMode = MODES.find((value) => value === mode) ?? "classic";
  const { saved } = useCollection();
  const { copy: c, language } = useSettings();
  const play = playCopy[language];
  const history = useHistory();
  const today = useToday();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerTitleId = useId();

  const dailyMode = hasDailyMode(page) && mode === "daily";
  const { current, prev, next } = adjacentEntries(page, mode);
  const dailyShortcut = nextDailyEntry(history, today?.key ?? null, language);

  const labels: Record<ArcadePage, string> = {
    memory: play.memoryTab,
    songs: play.songsTab,
    "higher-lower": play.animeTab,
    duel: play.duelTab,
    termo:
      selectedMode === "classic"
        ? play.termoTab
        : play.termoModes[selectedMode],
    conexo: play.conexoTab,
    crossword: play.cwTab,
    rarity: play.rarityTab,
    sudoku: play.sudokuTab,
    minesweeper: language === "pt" ? "Campo minado" : "Minesweeper",
    color: language === "pt" ? "Cores" : "Color",
    scale: language === "pt" ? "Escala" : "Size it up",
    companions: play.companionTab,
    cases: c.boxes,
    inventory: c.inventory,
  };

  const entryLabel = (entry: CatalogEntry) =>
    entry.page === "termo" ? play.termoTab : labels[entry.page];

  const entryTitleWithBadge = (title: string, isDailyBadge: boolean) =>
    isDailyBadge ? `${title} · ${play.arcadeDailyBadge}` : title;

  const stepLabel = (entry: CatalogEntry) =>
    `${play.arcadeSections[entry.section]} — ${entryTitleWithBadge(entryLabel(entry), entry.mode === "daily")}`;

  const openDrawer = () => {
    setDrawerOpen(true);
    onCatalogOpenChange?.(true);
  };

  const closeDrawer = useCallback(
    (restoreFocus = false) => {
      setDrawerOpen(false);
      onCatalogOpenChange?.(false);
      if (restoreFocus) queueMicrotask(() => triggerRef.current?.focus());
    },
    [onCatalogOpenChange],
  );

  useEffect(() => {
    if (!drawerOpen) return;
    queueMicrotask(() => closeBtnRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeDrawer(true);
        return;
      }
      if (event.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [drawerOpen, closeDrawer]);

  return (
    <>
      <div
        className="arcade-command-bar"
        data-fullscreen={fullscreen || undefined}
      >
        <div className="arcade-bar-left">
          <button
            ref={triggerRef}
            type="button"
            className="arcade-catalog-btn"
            onClick={openDrawer}
            aria-label={play.arcadeMenuOpen}
            aria-expanded={drawerOpen}
            aria-haspopup="dialog"
          >
            <LayoutGrid size={17} aria-hidden="true" />
            <span>{play.arcadeMenuOpen}</span>
          </button>
          <div className="arcade-quick-links">
            <Link
              href={dailyShortcut.href}
              aria-current={current.section === "daily" ? "page" : undefined}
            >
              <CalendarDays size={15} aria-hidden="true" />
              <span>{play.dailyGamesTab}</span>
            </Link>
            {!fullscreen ? (
              <>
                <Link
                  href="/cases"
                  className="arcade-quick-secondary"
                  aria-current={page === "cases" ? "page" : undefined}
                >
                  <PackageOpen size={15} aria-hidden="true" />
                  <span>{c.boxes}</span>
                </Link>
                <Link
                  href="/inventory"
                  className="arcade-quick-secondary"
                  aria-current={page === "inventory" ? "page" : undefined}
                >
                  <Sparkles size={15} aria-hidden="true" />
                  <span>{c.inventory}</span>
                </Link>
              </>
            ) : null}
          </div>
        </div>

        <div className="arcade-bar-center">
          <Link
            href={prev.href}
            className="arcade-step-btn"
            aria-label={`${play.arcadePrev}: ${stepLabel(prev)}`}
            title={stepLabel(prev)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </Link>
          <div className="arcade-current-title">
            <span className="arcade-section-tag">
              {play.arcadeSections[current.section]}
            </span>
            <h1>{entryTitleWithBadge(labels[page], dailyMode)}</h1>
          </div>
          <Link
            href={next.href}
            className="arcade-step-btn"
            aria-label={`${play.arcadeNext}: ${stepLabel(next)}`}
            title={stepLabel(next)}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </Link>
        </div>

        <div className="arcade-bar-right">
          {onToggleFullscreen ? (
            <button
              type="button"
              className="arcade-fullscreen-btn"
              onClick={onToggleFullscreen}
              aria-pressed={fullscreen}
              aria-label={
                fullscreen
                  ? play.arcadeFullscreenExit
                  : play.arcadeFullscreenEnter
              }
            >
              {fullscreen ? (
                <Minimize2 size={16} aria-hidden="true" />
              ) : (
                <Maximize2 size={16} aria-hidden="true" />
              )}
              <span>
                {fullscreen
                  ? play.arcadeFullscreenExit
                  : play.arcadeFullscreenEnter}
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {!saved ? (
        <p className="storage-warning" role="status">
          {c.storageUnavailable}
        </p>
      ) : null}

      {drawerOpen ? (
        <div
          className="arcade-drawer-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDrawer(true);
          }}
        >
          <aside
            ref={drawerRef}
            className="arcade-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby={drawerTitleId}
          >
            <div className="arcade-drawer-head">
              <h2 id={drawerTitleId}>{play.arcadeMenuTitle}</h2>
              <button
                ref={closeBtnRef}
                type="button"
                className="arcade-drawer-close"
                onClick={() => closeDrawer(true)}
                aria-label={play.arcadeMenuClose}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="arcade-drawer-body">
              {CATALOG_SECTIONS.map((section) => {
                const items = entriesInSection(section);
                return (
                  <section
                    key={section}
                    className="arcade-drawer-group"
                    aria-label={play.arcadeSections[section]}
                  >
                    <h3>
                      <span>{play.arcadeSections[section]}</span>
                      <small>{items.length}</small>
                    </h3>
                    <ul className="arcade-drawer-list">
                      {items.map((entry) => {
                        const isActive =
                          entry.page === page &&
                          Boolean(entry.mode === "daily") === dailyMode;
                        const status = entryDailyStatus(
                          entry,
                          history,
                          today?.key ?? null,
                        );
                        return (
                          <li key={entry.id}>
                            <Link
                              href={entry.href}
                              className="arcade-drawer-item"
                              aria-current={isActive ? "page" : undefined}
                              onClick={() => closeDrawer(false)}
                            >
                              <span className="arcade-drawer-name">
                                {entryLabel(entry)}
                                {entry.portugueseOnly && language === "en" ? (
                                  <em className="arcade-lang-chip">PT</em>
                                ) : null}
                              </span>
                              {status ? (
                                <span
                                  className="arcade-status-badge"
                                  data-outcome={status}
                                  title={
                                    status === "won"
                                      ? play.arcadeDoneWon
                                      : play.arcadeDoneLost
                                  }
                                  aria-label={
                                    status === "won"
                                      ? play.arcadeDoneWon
                                      : play.arcadeDoneLost
                                  }
                                >
                                  {status === "won" ? (
                                    <Check size={13} aria-hidden="true" />
                                  ) : (
                                    <X size={13} aria-hidden="true" />
                                  )}
                                </span>
                              ) : null}
                            </Link>
                            {entry.termoModes ? (
                              <div
                                className="arcade-termo-submodes"
                                aria-label={play.termoMode}
                              >
                                {entry.termoModes.map((termMode) => (
                                  <Link
                                    key={termMode}
                                    href={`/games?activity=termo&mode=${termMode}`}
                                    aria-current={
                                      page === "termo" &&
                                      selectedMode === termMode
                                        ? "page"
                                        : undefined
                                    }
                                    onClick={() => closeDrawer(false)}
                                  >
                                    {play.termoModes[termMode]}
                                  </Link>
                                ))}
                              </div>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
