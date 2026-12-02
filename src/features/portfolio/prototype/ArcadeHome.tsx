"use client";
/**
 * SPIKE (throwaway): the home as one big arcade cabinet. The screen is a
 * stage-select menu; choosing a stage zooms into the screen and opens that
 * part of the portfolio on a full-viewport CRT.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useSettings } from "@/shared/i18n/SettingsContext";
import { playCopy } from "@/shared/i18n/play";
import { sfx } from "@/shared/lib/sfx";
import PixelFrame from "@/shared/ui/PixelFrame";
import { useReducedMotion } from "@/shared/ui/useReducedMotion";
import PixelPet from "@/features/companions/components/PixelPet";
import { getProjects } from "@/features/portfolio/data/projects";
import { getExperiences } from "@/features/portfolio/data/experiences";
import {
  arcadeGames,
  arcadeHref,
  arcadeStatus,
} from "@/features/portfolio/model/arcade";
import {
  ARCADE_PREVIEWS,
  PREVIEW_PALETTE,
} from "@/features/portfolio/data/arcadePreviews";
import { useToday } from "@/features/games/daily/hooks/useDaily";
import { useHistory } from "@/features/games/daily/hooks/useHistory";

type Lang = "pt" | "en";
type StageId = "about" | "experience" | "projects" | "games" | "contact";

const EMAIL = "andreirech22@outlook.com";
const ZOOM_MS = 560;

const words = {
  pt: {
    pressStart: "Aperte START",
    insertCoin: "Ficha grátis",
    select: "Escolha uma fase",
    open: "Abrir",
    back: "Voltar",
    simple: "Versão simples",
    hint: "↑ ↓ para escolher, Enter para abrir",
    stages: {
      about: ["Sobre", "Quem joga este fliperama"],
      experience: ["Experiência", "As fases que já passei"],
      projects: ["Projetos", "A estante de cartuchos"],
      games: ["Jogos", "Os desafios de hoje"],
      contact: ["Contato", "Continuar?"],
    },
    player: "Jogador 1",
    skills: "Inventário",
    education: "Formação",
    youAreHere: "Você está aqui",
    stage: "Fase",
    today: "Jogos de hoje",
    more: "Mais jogos",
    cases: "Abrir caixas",
    pets: "Companheiros",
    won: "Vencido",
    lost: "Perdido",
    notPlayed: "Jogar",
    continue: "Continuar?",
    gameOver: "Fim de jogo",
    playAgain: "Jogar de novo",
    thanks: "Valeu! Até a próxima fase.",
    copy: "Copiar e-mail",
    copied: "E-mail copiado",
    viewProject: "Ver projeto",
    pickCartridge: "Escolha um cartucho",
  },
  en: {
    pressStart: "Press START",
    insertCoin: "Free play",
    select: "Select a stage",
    open: "Open",
    back: "Back",
    simple: "Simple version",
    hint: "↑ ↓ to choose, Enter to open",
    stages: {
      about: ["About", "Who plays this cabinet"],
      experience: ["Experience", "Stages I have cleared"],
      projects: ["Projects", "The cartridge shelf"],
      games: ["Games", "Today's challenges"],
      contact: ["Contact", "Continue?"],
    },
    player: "Player 1",
    skills: "Inventory",
    education: "Education",
    youAreHere: "You are here",
    stage: "Stage",
    today: "Today's games",
    more: "More games",
    cases: "Open cases",
    pets: "Companions",
    won: "Cleared",
    lost: "Lost",
    notPlayed: "Play",
    continue: "Continue?",
    gameOver: "Game over",
    playAgain: "Play again",
    thanks: "Thanks! See you on the next stage.",
    copy: "Copy email",
    copied: "Email copied",
    viewProject: "View project",
    pickCartridge: "Pick a cartridge",
  },
} as const;

const STAGES: StageId[] = [
  "about",
  "experience",
  "projects",
  "games",
  "contact",
];

/** 9 × 9 menu icons. */
const ICON_PALETTE: Record<string, string> = {
  a: "var(--accent)",
  f: "#e6e7eb",
  r: "#e56d68",
  y: "#eac67d",
  g: "#99c28a",
  d: "#3c3e44",
};
const ICONS: Record<StageId, string[]> = {
  about: [
    "...fff...",
    "..fffff..",
    "..f.f.f..",
    "..fffff..",
    "...fff...",
    ".aaaaaaa.",
    "aaaaaaaaa",
    "aaaaaaaaa",
    "aaaaaaaaa",
  ],
  experience: [
    "f........",
    "frrrr....",
    "frrrrrr..",
    "frrrr....",
    "f........",
    "f........",
    "f........",
    "f...gg...",
    "fggggggg.",
  ],
  projects: [
    ".aaaaaaa.",
    ".a.....a.",
    ".afffffa.",
    ".afrrrfa.",
    ".afffffa.",
    ".aaaaaaa.",
    ".aaaaaaa.",
    ".a.a.a.a.",
    ".a.a.a.a.",
  ],
  games: [
    "....r....",
    "...rrr...",
    "....r....",
    "....d....",
    "....d....",
    ".ddddddd.",
    "ddaddddyd",
    "ddddddddd",
    ".ddddddd.",
  ],
  contact: [
    ".........",
    "yyyyyyyyy",
    "yy.....yy",
    "y.y...y.y",
    "y..y.y..y",
    "y...y...y",
    "y.......y",
    "yyyyyyyyy",
    ".........",
  ],
};

function Icon({ id }: { id: StageId }) {
  return (
    <svg
      className="fp-icon"
      viewBox="0 0 9 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <PixelFrame rows={ICONS[id]} palette={ICON_PALETTE} />
    </svg>
  );
}

export default function ArcadeHome() {
  const { language } = useSettings();
  const w = words[language];
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<
    "title" | "menu" | "zooming" | "open" | "closing"
  >("title");
  const [cursor, setCursor] = useState(0);
  const [zoom, setZoom] = useState<CSSProperties>({});
  const cabinet = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const backButton = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const stage = STAGES[cursor];

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const start = useCallback(() => {
    sfx.coin();
    setPhase("menu");
    later(() => items.current[0]?.focus(), 0);
  }, [later]);

  const move = useCallback(
    (step: number) => {
      sfx.tick();
      const next = (cursor + step + STAGES.length) % STAGES.length;
      setCursor(next);
      items.current[next]?.focus();
    },
    [cursor],
  );

  const open = useCallback(
    (index: number) => {
      const cab = cabinet.current?.getBoundingClientRect();
      const scr = screen.current?.getBoundingClientRect();
      if (!cab || !scr) return;
      sfx.roundClear();
      setCursor(index);
      const cx = scr.left + scr.width / 2;
      const cy = scr.top + scr.height / 2;
      const scale =
        Math.max(innerWidth / scr.width, innerHeight / scr.height) * 1.08;
      setZoom({
        transformOrigin: `${cx - cab.left}px ${cy - cab.top}px`,
        transform: `translate(${innerWidth / 2 - cx}px, ${innerHeight / 2 - cy}px) scale(${scale})`,
      });
      setPhase("zooming");
      later(
        () => {
          setPhase("open");
          later(() => backButton.current?.focus(), 0);
        },
        reduced ? 0 : ZOOM_MS,
      );
    },
    [later, reduced],
  );

  const close = useCallback(() => {
    sfx.tick();
    setPhase("closing");
    later(
      () => {
        setZoom({});
        setPhase("menu");
        later(() => items.current[cursor]?.focus(), reduced ? 0 : ZOOM_MS);
      },
      reduced ? 0 : 220,
    );
  }, [cursor, later, reduced]);

  const shift = (step: number) => {
    sfx.tick();
    setCursor((value) => (value + step + STAGES.length) % STAGES.length);
  };

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (phase === "title" && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        start();
      } else if (phase === "menu") {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          move(event.key === "ArrowDown" ? 1 : -1);
        }
      } else if (phase === "open" && event.key === "Escape") {
        close();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, start, move, close]);

  useEffect(() => {
    const locked = phase === "open" || phase === "zooming";
    document.documentElement.style.overflow = locked ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [phase]);

  return (
    <main id="main" className="fp-room" data-phase={phase}>
      <Link href="/" className="fp-simple">
        {w.simple}
      </Link>
      <div className="fp-floor" aria-hidden="true" />
      <PixelPet id="chicken" className="fp-pet" />
      <div className="fp-cabinet" ref={cabinet} style={zoom}>
        <div className="fp-marquee">
          <span className="fp-bulbs" aria-hidden="true" />
          <p>
            andrei<span>.</span>rech
          </p>
          <span className="fp-bulbs" aria-hidden="true" />
        </div>
        <div className="fp-bezel">
          <div className="fp-screen" ref={screen}>
            {phase === "title" ? (
              <button type="button" className="fp-title" onClick={start}>
                <span className="fp-title-role">
                  {language === "pt"
                    ? "Desenvolvedor iOS & Fullstack"
                    : "iOS & Fullstack Developer"}
                </span>
                <span className="fp-title-name">
                  Andrei
                  <br />
                  Rech
                </span>
                <span className="fp-blink">{w.pressStart}</span>
                <span className="fp-credit">{w.insertCoin}</span>
              </button>
            ) : (
              <div className="fp-menu">
                <p className="fp-menu-title">{w.select}</p>
                <ul role="list">
                  {STAGES.map((id, index) => (
                    <li key={id}>
                      <button
                        type="button"
                        ref={(element) => {
                          items.current[index] = element;
                        }}
                        aria-current={cursor === index ? "true" : undefined}
                        onFocus={() => setCursor(index)}
                        onPointerEnter={() => setCursor(index)}
                        onClick={() => open(index)}
                      >
                        <span className="fp-pointer" aria-hidden="true">
                          ▶
                        </span>
                        <Icon id={id} />
                        <span className="fp-menu-label">
                          <strong>{w.stages[id][0]}</strong>
                          <small>{w.stages[id][1]}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="fp-hint">{w.hint}</p>
              </div>
            )}
          </div>
        </div>
        <div className="fp-panel">
          <div className="fp-stick">
            <button
              type="button"
              aria-label={language === "pt" ? "Subir" : "Up"}
              onClick={() => (phase === "title" ? start() : move(-1))}
            >
              ▲
            </button>
            <span className="fp-knob" aria-hidden="true" />
            <button
              type="button"
              aria-label={language === "pt" ? "Descer" : "Down"}
              onClick={() => (phase === "title" ? start() : move(1))}
            >
              ▼
            </button>
          </div>
          <div className="fp-buttons">
            <button
              type="button"
              className="fp-btn fp-btn-b"
              onClick={() => setPhase("title")}
              disabled={phase === "title"}
            >
              <span>B</span>
              <small>{w.back}</small>
            </button>
            <button
              type="button"
              className="fp-btn fp-btn-a"
              onClick={() => (phase === "title" ? start() : open(cursor))}
            >
              <span>A</span>
              <small>{phase === "title" ? "Start" : w.open}</small>
            </button>
          </div>
        </div>
        <div className="fp-base">
          <span className="fp-coin" aria-hidden="true" />
          <span className="fp-grille" aria-hidden="true" />
          <span className="fp-coin" aria-hidden="true" />
        </div>
      </div>

      {phase === "open" || phase === "closing" ? (
        <div
          className="fp-crt"
          role="dialog"
          aria-modal="true"
          aria-label={w.stages[stage][0]}
          data-closing={phase === "closing" || undefined}
        >
          <header className="fp-crt-bar">
            <button
              ref={backButton}
              type="button"
              className="fp-crt-back"
              onClick={close}
            >
              <kbd>Esc</kbd> {w.back}
            </button>
            <nav className="fp-crt-tabs" aria-label={w.select}>
              {STAGES.map((id, index) => (
                <button
                  type="button"
                  key={id}
                  aria-current={id === stage ? "page" : undefined}
                  onClick={() => {
                    sfx.tick();
                    setCursor(index);
                  }}
                >
                  <Icon id={id} />
                  <span>{w.stages[id][0]}</span>
                </button>
              ))}
            </nav>
            <div className="fp-crt-shift">
              <button type="button" aria-label="◀" onClick={() => shift(-1)}>
                ◀
              </button>
              <button type="button" aria-label="▶" onClick={() => shift(1)}>
                ▶
              </button>
            </div>
          </header>
          <div className="fp-crt-body" key={stage}>
            {stage === "about" ? <About lang={language} /> : null}
            {stage === "experience" ? <Experience lang={language} /> : null}
            {stage === "projects" ? <Projects lang={language} /> : null}
            {stage === "games" ? <Games lang={language} /> : null}
            {stage === "contact" ? <Contact lang={language} /> : null}
          </div>
        </div>
      ) : null}
    </main>
  );
}

function StageTitle({ children, sub }: { children: ReactNode; sub: string }) {
  return (
    <div className="fp-stage-title">
      <h1>{children}</h1>
      <p>{sub}</p>
    </div>
  );
}

const SKILLS: [string, string[]][] = [
  [
    "iOS",
    ["Swift", "SwiftUI", "UIKit", "SpriteKit", "CloudKit", "Xcode Cloud"],
  ],
  ["Web", ["Next.js", "React", "NestJS", "FastAPI", "Spring Boot", "JS/TS"]],
  ["Data", ["PostgreSQL", "MongoDB", "MySQL", "Cassandra"]],
  ["Tools", ["GitHub Actions", "AWS", "Figma", "Claude"]],
];

function About({ lang }: { lang: Lang }) {
  const { t, copy: c } = useSettings();
  const w = words[lang];
  return (
    <section className="fp-about">
      <StageTitle sub={c.aboutTitle}>{w.player}</StageTitle>
      <div className="fp-about-grid">
        <div className="fp-portrait">
          <PixelPet id="cat" className="fp-portrait-pet" />
          <p>
            <strong>Andrei Rech</strong>
            <span>{c.intro}</span>
          </p>
          <dl>
            <div>
              <dt>{w.education}</dt>
              <dd>{t("about_edu_degree")}</dd>
            </div>
            <div>
              <dt>PUCRS</dt>
              <dd>{t("about_edu_period")}</dd>
            </div>
          </dl>
        </div>
        <div className="fp-prose">
          <p>{t("about_p1")}</p>
          <p>{t("about_p2")}</p>
          <p>{t("about_p3")}</p>
        </div>
      </div>
      <h2 className="fp-sub">{w.skills}</h2>
      <div className="fp-inventory">
        {SKILLS.map(([group, list]) => (
          <div key={group}>
            <h3>{group}</h3>
            <ul>
              {list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function Experience({ lang }: { lang: Lang }) {
  const w = words[lang];
  const { copy: c } = useSettings();
  const stages = useMemo(() => {
    // Oldest first; periods read "Mon YYYY — ..." in either language.
    const month: Record<string, number> = {
      jan: 0,
      feb: 1,
      fev: 1,
      mar: 2,
      apr: 3,
      abr: 3,
      may: 4,
      mai: 4,
      jun: 5,
      jul: 6,
      aug: 7,
      ago: 7,
      sep: 8,
      set: 8,
      oct: 9,
      out: 9,
      nov: 10,
      dec: 11,
      dez: 11,
    };
    const start = (period: string) => {
      const [, name = "jan", year = "0"] =
        period.match(/([a-zç]{3})\w*\.? (\d{4})/i) ?? [];
      return Number(year) * 12 + (month[name.toLowerCase()] ?? 0);
    };
    return [...getExperiences(lang)].sort(
      (a, b) => start(a.period) - start(b.period),
    );
  }, [lang]);
  const [active, setActive] = useState(stages.length - 1);
  const current = stages[active];
  return (
    <section className="fp-exp">
      <StageTitle sub={c.experienceTitle}>{w.stages.experience[0]}</StageTitle>
      <ol
        className="fp-map"
        onKeyDown={(event) => {
          const step =
            event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          event.preventDefault();
          const next = Math.min(stages.length - 1, Math.max(0, active + step));
          sfx.tick();
          setActive(next);
          (
            event.currentTarget.querySelectorAll("button")[next] as
              HTMLButtonElement | undefined
          )?.focus();
        }}
      >
        {stages.map((item, index) => (
          <li key={item.id} data-cleared={!item.current || undefined}>
            <button
              type="button"
              aria-pressed={index === active}
              onClick={() => {
                sfx.tick();
                setActive(index);
              }}
            >
              <span className="fp-node">1-{index + 1}</span>
              <strong>{item.company}</strong>
              <small>{item.period}</small>
              {index === stages.length - 1 ? (
                <em className="fp-here">{w.youAreHere}</em>
              ) : null}
            </button>
          </li>
        ))}
      </ol>
      <article className="fp-exp-card" key={current.id}>
        <p className="fp-exp-kicker">
          {w.stage} 1-{active + 1}
        </p>
        <h2>{current.role}</h2>
        <p className="fp-exp-meta">
          {current.company}, {current.period}
        </p>
        <div className="fp-exp-text">{current.description}</div>
        <ul className="fp-tags">
          {current.technologies.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
      </article>
    </section>
  );
}

function Projects({ lang }: { lang: Lang }) {
  const w = words[lang];
  const { copy: c } = useSettings();
  const projects = getProjects(lang);
  const [picked, setPicked] = useState(projects[0].id);
  const project = projects.find((item) => item.id === picked) ?? projects[0];
  return (
    <section className="fp-projects">
      <StageTitle sub={c.projectIntro}>{w.stages.projects[0]}</StageTitle>
      <div className="fp-shelf-layout">
        <ul className="fp-shelf" aria-label={w.pickCartridge}>
          {projects.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="fp-cart"
                aria-pressed={item.id === picked}
                onClick={() => {
                  sfx.tick();
                  setPicked(item.id);
                }}
              >
                <span className="fp-cart-label">
                  {item.logoUrl ? (
                    <Image src={item.logoUrl} alt="" width={40} height={40} />
                  ) : null}
                  <strong>{item.name}</strong>
                  <small>{item.date}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <article className="fp-cart-detail" key={project.id}>
          <div className="fp-cart-shot">
            <Image
              src={project.cardImageUrl ?? project.media[0]}
              alt={project.name}
              fill
              sizes="(max-width: 800px) 90vw, 50vw"
            />
          </div>
          <p className="fp-exp-kicker">{project.category}</p>
          <h2>{project.name}</h2>
          <p className="fp-cart-desc">{project.shortDescription}</p>
          <ul className="fp-tags">
            {project.technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
          <Link className="fp-action" href={`/projects/${project.id}`}>
            {w.viewProject}
          </Link>
        </article>
      </div>
    </section>
  );
}

function Games({ lang }: { lang: Lang }) {
  const w = words[lang];
  const play = playCopy[lang];
  const today = useToday();
  const history = useHistory();
  const games = arcadeGames(lang);
  const labels: Record<string, string> = {
    termo: play.termoTab,
    conexo: play.conexoTab,
    crossword: play.cwTab,
    rarity: play.rarityTab,
    sudoku: play.sudokuTab,
    color: lang === "pt" ? "Cores" : "Color",
    scale: lang === "pt" ? "Escala" : "Size it up",
    songs: play.songsTab,
    "higher-lower": play.animeTab,
  };
  return (
    <section className="fp-games">
      <StageTitle sub={today ? `#${today.number}` : ""}>{w.today}</StageTitle>
      <ul className="fp-game-grid">
        {games.map((game) => {
          const status = today ? arcadeStatus(game, history, today.key) : null;
          return (
            <li key={game.id}>
              <Link href={arcadeHref(game)} data-status={status ?? "open"}>
                <svg
                  viewBox="0 0 20 12"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <PixelFrame
                    rows={ARCADE_PREVIEWS[game.id]}
                    palette={PREVIEW_PALETTE}
                  />
                </svg>
                <strong>{labels[game.id]}</strong>
                <small>
                  {status === "won"
                    ? w.won
                    : status === "lost"
                      ? w.lost
                      : w.notPlayed}
                </small>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="fp-game-extra">
        <Link href="/cases" className="fp-action">
          {w.cases}
        </Link>
        <Link href="/games?activity=companions" className="fp-action ghost">
          {w.pets}
        </Link>
        <Link href="/games?activity=duel" className="fp-action ghost">
          {w.more}
        </Link>
      </div>
    </section>
  );
}

function Contact({ lang }: { lang: Lang }) {
  const w = words[lang];
  const reduced = useReducedMotion();
  const [count, setCount] = useState(9);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (done || count === 0) return;
    const timer = window.setTimeout(
      () => setCount((value) => value - 1),
      reduced ? 2000 : 1000,
    );
    return () => clearTimeout(timer);
  }, [count, done, reduced]);
  const over = count === 0 && !done;
  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    sfx.roundClear();
    setDone(true);
  }
  return (
    <section className="fp-contact">
      <p className="fp-continue">
        {done ? w.thanks : over ? w.gameOver : w.continue}
      </p>
      {!done && !over ? (
        <p className="fp-count" aria-hidden="true" key={count}>
          {count}
        </p>
      ) : null}
      <a className="fp-email" href={`mailto:${EMAIL}`}>
        {EMAIL}
      </a>
      <div className="fp-contact-actions">
        <button type="button" className="fp-action" onClick={copy}>
          {copied ? w.copied : w.copy}
        </button>
        <a
          className="fp-action ghost"
          href="https://www.linkedin.com/in/rechandrei/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setDone(true)}
        >
          LinkedIn
        </a>
        <a
          className="fp-action ghost"
          href="https://github.com/AndreiRech"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setDone(true)}
        >
          GitHub
        </a>
        {over ? (
          <button
            type="button"
            className="fp-action ghost"
            onClick={() => setCount(9)}
          >
            {w.playAgain}
          </button>
        ) : null}
      </div>
    </section>
  );
}
