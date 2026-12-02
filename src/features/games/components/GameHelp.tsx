"use client";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useSettings } from "@/shared/i18n/SettingsContext";
import GameGuide, {
  getGameGuideTitle,
  type GameGuideId,
} from "@/features/games/components/GameGuide";

export default function GameHelp({
  guide,
  children,
}: {
  guide?: GameGuideId;
  children?: ReactNode;
}) {
  const { language } = useSettings();
  const pt = language === "pt";
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const label = pt ? "Como jogar" : "How to play";
  const closeLabel = pt ? "Fechar instruções" : "Close instructions";
  const gameTitle = guide ? getGameGuideTitle(guide, language) : null;

  const closeModal = useCallback(() => {
    setOpen(false);
    queueMicrotask(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => bodyRef.current?.focus());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^F\d+$/.test(event.key)) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeModal();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          const active = document.activeElement as HTMLElement | null;
          const inList = active
            ? Array.from(focusable).includes(active)
            : false;
          if (!inList) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          } else if (event.shiftKey && active === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
          }
        }
        event.stopImmediatePropagation();
        return;
      }

      const scrollKeys = new Set([
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "Home",
        "End",
      ]);
      if (scrollKeys.has(event.key)) {
        // Allow scrolling inside the modal without moving game board cursors behind it.
        event.stopImmediatePropagation();
        return;
      }

      const insideDialog = dialogRef.current?.contains(
        event.target as Node | null,
      );
      if (insideDialog && (event.key === "Enter" || event.key === " ")) {
        event.stopImmediatePropagation();
        return;
      }

      // Block background game hotkeys (letters, numbers, F, H, N, Backspace) while reading help.
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, closeModal]);

  return (
    <div className="game-help">
      <button
        ref={triggerRef}
        type="button"
        className="game-help-trigger"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span>{label}</span>
        <span className="game-help-badge" aria-hidden="true">
          ?
        </span>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="game-help-backdrop"
              onClick={(event) => {
                if (event.target === event.currentTarget) closeModal();
              }}
            >
              <div
                ref={dialogRef}
                className="game-help-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
              >
                <div className="game-help-head">
                  <div className="game-help-titles">
                    <span className="game-help-eyebrow">{label}</span>
                    <h3 id={titleId}>{gameTitle ?? label}</h3>
                  </div>
                  <button
                    type="button"
                    className="game-help-close"
                    onClick={closeModal}
                    aria-label={closeLabel}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>

                <div ref={bodyRef} className="game-help-body" tabIndex={-1}>
                  {guide ? <GameGuide id={guide} /> : children}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
