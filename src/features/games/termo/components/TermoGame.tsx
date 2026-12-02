"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSettings } from "@/shared/i18n/SettingsContext";
import { playCopy } from "@/shared/i18n/play";
import { MODES, type TermoMode } from "../model/modes";
import ClassicTermoGame from "./ClassicTermoGame";
import VariantTermoGame from "./VariantTermoGame";

export default function TermoGame() {
  const params = useSearchParams();
  const { language } = useSettings();
  const c = playCopy[language];
  const mode: TermoMode =
    MODES.find((value) => value === params.get("mode")) ?? "classic";
  return (
    <div className="termo-shell">
      <nav className="termo-mode-strip" aria-label={c.termoMode}>
        {MODES.map((item) => (
          <Link
            key={item}
            href={`/games?activity=termo&mode=${item}`}
            aria-current={mode === item ? "page" : undefined}
          >
            {c.termoModes[item]}
          </Link>
        ))}
      </nav>
      {mode === "classic" ? (
        <ClassicTermoGame />
      ) : (
        <VariantTermoGame key={mode} mode={mode} />
      )}
    </div>
  );
}
