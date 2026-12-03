"use client";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FastForward,
  PackageOpen,
  SkipForward,
  Sparkles,
} from "lucide-react";
import GameHelp from "../../components/GameHelp";
import { useSettings } from "@/shared/i18n/SettingsContext";
import { playCopy } from "@/shared/i18n/play";
import { sfx } from "@/shared/lib/sfx";
import { THEMES } from "@/features/games/rarity/data/themes";
import {
  useDailyProgress,
  useToday,
} from "@/features/games/daily/hooks/useDaily";
import PixelRain from "./PixelRain";
import DungeonScene from "./DungeonScene";
import { ExpeditionChestIcon, RelicIcon } from "./RelicIcon";
import { useCollection } from "@/features/collectibles/hooks/CollectionContext";
import { useCompanion } from "@/features/companions/hooks/CompanionContext";
import {
  RARITIES,
  getRarity,
  getReward,
  rarityName,
} from "@/features/collectibles/data/collectibles";
import RewardArt from "@/features/collectibles/components/RewardArt";
import {
  biomeOf,
  depthAfter,
  depthBefore,
  pickCompanion,
} from "@/features/games/rarity/model/descent";
import {
  RELICS,
  drawExpeditionReward,
  expeditionChest,
  motionProfile,
  nextRelic,
} from "@/features/games/rarity/model/expedition";
import { useRecordDailyResult } from "@/features/games/daily/hooks/useHistory";
import DailyFinish from "@/features/games/daily/components/DailyFinish";
import PortugueseOnly from "@/features/games/daily/components/PortugueseOnly";
import {
  MAX_POINTS,
  POINTS_PER_FLOOR,
  floorsFor,
  THEMES_PER_DAY,
  band,
  isOver,
  shareText,
  suggestAnswers,
  themesFor,
  totalPoints,
  type Answer,
  type Theme,
} from "@/features/games/rarity/model/rarity";
import {
  ROUND_MS,
  beginRound,
  claimExpeditionReward,
  expireRound,
  expired,
  freshTimedRarity,
  parseTimedRarity,
  skipRound,
  submitTimed,
} from "../model/timed";

const METER_SEGMENTS = MAX_POINTS / POINTS_PER_FLOOR;

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** Ten pixel segments (one per dungeon floor), lit in sync with the live dive. */
function Meter({
  points,
  finalPoints,
}: {
  points: number;
  finalPoints: number;
}) {
  return (
    <span
      className="rarity-meter"
      data-band={band(finalPoints)}
      aria-hidden="true"
    >
      {Array.from({ length: METER_SEGMENTS }, (_, index) => (
        <i key={index} data-on={index < points} />
      ))}
    </span>
  );
}

export default function RarityGame() {
  const { language, copy: siteCopy } = useSettings();
  const c = playCopy[language];
  const today = useToday();
  const { data: collection, grant, equip } = useCollection();
  const { preview, visit } = useCompanion();
  const companion = pickCompanion(collection, preview);
  const themes = useMemo(
    () => (today ? themesFor(THEMES, today.number) : []),
    [today],
  );
  const [state, setState] = useDailyProgress(
    "rarity-timed-v3",
    today?.key ?? null,
    freshTimedRarity,
    parseTimedRarity,
  );
  const [guess, setGuess] = useState("");
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(
    null,
  );
  const [revealed, setRevealed] = useState<{
    theme: Theme;
    answer: Answer | null;
    timedOut?: boolean;
    fromFloor: number;
    toFloor: number;
    runId: number;
  } | null>(null);
  const [liveProgress, setLiveProgress] = useState<{
    shownPoints: number;
    floor: number;
    settled: boolean;
  }>({ shownPoints: 0, floor: 0, settled: true });
  const [skipSignal, setSkipSignal] = useState(0);
  const [justClaimed, setJustClaimed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const triggerTimeout = useCallback(
    (currentState: typeof state, time: number) => {
      if (!currentState) return;
      const floor = depthAfter(currentState);
      setRevealed({
        theme: themes[currentState.rounds.length],
        answer: null,
        timedOut: true,
        fromFloor: floor,
        toFloor: floor,
        runId: currentState.rounds.length + 1,
      });
      setLiveProgress({ shownPoints: 0, floor, settled: true });
      setState((current) => expireRound(current, time));
      setGuess("");
    },
    [themes, setState],
  );

  useEffect(() => {
    if (!state?.deadline) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (expired(state, time)) triggerTimeout(state, time);
    };
    queueMicrotask(tick);
    const timer = window.setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [state, triggerTimeout]);

  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  const won = Boolean(
    state &&
    isOver(state) &&
    state.rounds.every((round) => round.answer !== null),
  );
  useRecordDailyResult(
    "rarity",
    today?.key ?? null,
    state && isOver(state) ? (won ? "won" : "lost") : null,
  );

  const handleStep = useCallback(
    (shownPoints: number, floor: number, roundPoints: number) => {
      setLiveProgress((current) => {
        if (current.shownPoints === shownPoints && current.floor === floor)
          return current;
        return { ...current, shownPoints, floor };
      });
      if (roundPoints > 0 && shownPoints > 0) {
        if (RELICS.some((relic) => relic.floor === floor)) sfx.coin();
        else sfx.digStep(shownPoints, roundPoints >= 7);
      }
    },
    [],
  );

  const handleBiomeCross = useCallback(() => {
    sfx.biomeBreak();
  }, []);

  const handleComplete = useCallback((roundPoints: number) => {
    setLiveProgress((current) =>
      current.settled ? current : { ...current, settled: true },
    );
    if (roundPoints <= 0) return;
    const tier = band(roundPoints * POINTS_PER_FLOOR);
    if (tier === "legendary") sfx.meteorImpact();
    else if (tier === "rare") sfx.reveal(2);
    else if (tier === "uncommon") sfx.roundClear();
    else sfx.land();
  }, []);

  const currentTheme =
    themes[Math.min(state?.rounds.length ?? 0, THEMES_PER_DAY - 1)];
  const suggestions = useMemo(
    () => (currentTheme ? suggestAnswers(currentTheme, guess, 1) : []),
    [currentTheme, guess],
  );

  if (!today || !state || !themes.length)
    return (
      <div className="game-loading" role="status">
        {c.loading}
      </div>
    );

  const index = state.rounds.length;
  const over = isOver(state);
  const theme = themes[Math.min(index, THEMES_PER_DAY - 1)];
  const currentDepth = depthAfter(state);
  const sceneFrom = revealed ? revealed.fromFloor : currentDepth;
  const sceneTo = revealed ? revealed.toFloor : currentDepth;
  const displayedFloor = revealed?.answer
    ? Math.max(revealed.fromFloor, liveProgress.floor)
    : currentDepth;
  const upcomingRelic = nextRelic(displayedFloor);

  const chest = expeditionChest(currentDepth);
  const claimedReward = state.claimedReward
    ? getReward(state.claimedReward)
    : null;
  const pendingReward =
    !claimedReward && over && currentDepth > 0
      ? drawExpeditionReward(currentDepth, today.number)
      : null;
  const activeReward = claimedReward ?? pendingReward;
  const rewardEquipped = activeReward
    ? collection.equipped[activeReward.kind] === activeReward.id
    : false;

  function submit() {
    if (!state) return;
    const result = submitTimed(
      state,
      themes,
      suggestions[0]?.name ?? guess,
      Date.now(),
    );
    if (!result.ok) {
      if (result.reason === "time") {
        const time = Date.now();
        if (expired(state, time)) triggerTimeout(state, time);
        return;
      }
      if (result.reason === "unknown") {
        sfx.wrong();
        setNotice({ id: Date.now(), text: c.rarityUnknown });
      }
      return;
    }
    const fromFloor = depthBefore(result.state);
    const toFloor = depthAfter(result.state);
    sfx.whoosh();
    setLiveProgress({ shownPoints: 0, floor: fromFloor, settled: false });
    setRevealed({
      theme: themes[state.rounds.length],
      answer: result.answer,
      fromFloor,
      toFloor,
      runId: result.state.rounds.length,
    });
    setState(result.state);
    setGuess("");
  }

  function pass() {
    if (!state || state.deadline === null) return;
    const time = Date.now();
    if (expired(state, time)) {
      triggerTimeout(state, time);
      return;
    }
    const floor = depthAfter(state);
    sfx.tick();
    setRevealed({
      theme: themes[state.rounds.length],
      answer: null,
      fromFloor: floor,
      toFloor: floor,
      runId: state.rounds.length + 1,
    });
    setLiveProgress({ shownPoints: 0, floor, settled: true });
    setState(skipRound(state));
    setGuess("");
  }

  function next() {
    setRevealed(null);
    setNotice(null);
    if (!over) {
      setNow(Date.now());
      setState((current) => beginRound(current, Date.now()));
    }
    queueMicrotask(() => input.current?.focus());
  }

  function openChest() {
    if (!pendingReward || !today) return;
    sfx.caseOpen();
    const tierIndex = Math.max(
      0,
      RARITIES.findIndex((item) => item.id === pendingReward.rarity),
    );
    setTimeout(() => sfx.reveal(tierIndex), 180);
    grant(`rarity-expedition-${today.key}`, pendingReward.id);
    setState((current) => claimExpeditionReward(current, pendingReward.id));
    setJustClaimed(true);
  }

  // The live dive counts floors; the score shown is the answer's own 1–30.
  const shownFloors = revealed?.answer
    ? liveProgress.settled
      ? floorsFor(revealed.answer.points)
      : liveProgress.shownPoints
    : 0;
  const shownPoints = revealed?.answer
    ? liveProgress.settled || shownFloors >= floorsFor(revealed.answer.points)
      ? revealed.answer.points
      : Math.min(revealed.answer.points, shownFloors * POINTS_PER_FLOOR)
    : 0;
  const shownTotal =
    revealed?.answer && !liveProgress.settled
      ? revealed.fromFloor + liveProgress.shownPoints
      : currentDepth;

  return (
    <article className="rarity-lab daily-lab" aria-labelledby="rarity-title">
      <div className="play-panel-heading">
        <span className="pixel-label">
          {fill(c.dailyLabel, { n: today.number })}
        </span>
        <span className="memory-best">
          {c.rarityDepth}{" "}
          <strong>
            {shownTotal}/{THEMES_PER_DAY * METER_SEGMENTS}
          </strong>
        </span>
      </div>
      <h2 id="rarity-title">{c.rarityTitle}</h2>
      <GameHelp guide="rarity" />
      <PortugueseOnly />

      <ol className="rarity-track" aria-label={c.rarityProgress}>
        {themes.map((item, position) => {
          const round = state.rounds[position];
          const isAnimatingThis =
            Boolean(revealed?.answer) &&
            !liveProgress.settled &&
            position === index - 1;
          return (
            <li
              key={item.name}
              data-current={position === index && !revealed}
              data-band={
                round?.answer && !isAnimatingThis
                  ? band(round.points)
                  : undefined
              }
              data-passed={round && !round.answer}
              data-diving={isAnimatingThis || undefined}
            >
              {isAnimatingThis
                ? `+${shownPoints}`
                : round
                  ? round.points
                  : position + 1}
            </li>
          );
        })}
      </ol>

      <div className="rarity-expedition-layout">
        <div className="rarity-stage-column">
          <DungeonScene
            from={sceneFrom}
            to={sceneTo}
            runId={revealed?.runId ?? 0}
            skipSignal={skipSignal}
            companion={companion}
            floorLabel={c.rarityFloor}
            biomeNames={c.rarityBiomes}
            motionNames={c.rarityMotionNames}
            zoneReachedTemplate={c.rarityZoneReached}
            onStep={handleStep}
            onBiomeCross={handleBiomeCross}
            onComplete={handleComplete}
          />

          <div className="rarity-relic-shelf" aria-label={c.rarityRelicsTitle}>
            <div className="rarity-relic-head">
              <span>{c.rarityRelicsTitle}</span>
              <small>
                {upcomingRelic
                  ? fill(c.rarityNextRelic, { n: upcomingRelic.floor })
                  : c.rarityAllRelics}
              </small>
            </div>
            <ul className="rarity-relic-list">
              {RELICS.map((relic) => {
                const unlocked = displayedFloor >= relic.floor;
                const fresh =
                  Boolean(revealed?.answer) &&
                  revealed!.fromFloor < relic.floor &&
                  displayedFloor >= relic.floor;
                return (
                  <li
                    key={relic.id}
                    data-unlocked={unlocked}
                    data-fresh={fresh || undefined}
                    style={{ "--relic-color": relic.color } as CSSProperties}
                    title={`${c.rarityRelics[relic.id]} (${c.rarityFloor} ${relic.floor})`}
                  >
                    <RelicIcon id={relic.id} locked={!unlocked} size={26} />
                    <span className="rarity-relic-floor">{relic.floor}</span>
                    <small>{c.rarityRelics[relic.id]}</small>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="rarity-action-column">
          {revealed ? (
            <div
              key={revealed.runId}
              className="rarity-card rarity-reveal"
              data-band={
                revealed.answer && liveProgress.settled
                  ? band(revealed.answer.points)
                  : undefined
              }
              data-tier={
                revealed.answer
                  ? motionProfile(floorsFor(revealed.answer.points)).tier
                  : undefined
              }
              data-settled={liveProgress.settled}
            >
              <span className="rarity-theme-label">{revealed.theme.name}</span>
              {revealed.answer ? (
                <>
                  {liveProgress.settled &&
                  floorsFor(revealed.answer.points) >= 4 ? (
                    <PixelRain
                      points={floorsFor(revealed.answer.points)}
                      seed={today.number * 31 + index}
                    />
                  ) : null}
                  <strong className="rarity-answer">
                    {revealed.answer.name}
                  </strong>
                  <Meter
                    points={shownFloors}
                    finalPoints={revealed.answer.points}
                  />
                  <p role="status" className="rarity-verdict-line">
                    <b>+{shownPoints}</b>{" "}
                    <span>
                      {liveProgress.settled
                        ? c.rarityBands[band(revealed.answer.points)]
                        : c.rarityDiving}
                    </span>
                  </p>
                </>
              ) : (
                <p role="status">
                  {revealed.timedOut ? c.rarityTimeUp : c.rarityPassed}
                </p>
              )}

              <div className="rarity-reveal-actions">
                {revealed.answer && !liveProgress.settled ? (
                  <button
                    type="button"
                    className="memory-replay"
                    onClick={() => setSkipSignal((n) => n + 1)}
                  >
                    <FastForward size={15} aria-hidden="true" />
                    {c.raritySkipAnim}
                  </button>
                ) : null}
                <button className="button primary" onClick={next} autoFocus>
                  {over ? c.rarityResults : c.rarityNext}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : over ? (
            <div className="rarity-summary-stack">
              <p className="dungeon-reached">
                {fill(c.rarityReached, {
                  n: currentDepth,
                  biome: c.rarityBiomes[biomeOf(currentDepth)],
                })}
              </p>

              {chest && activeReward ? (
                <section
                  className="rarity-chest-card"
                  data-claimed={Boolean(claimedReward)}
                  data-tier={chest.id}
                  style={
                    {
                      "--chest-color": chest.color,
                      "--chest-accent": chest.accent,
                    } as CSSProperties
                  }
                  aria-label={c.rarityChestLabel}
                >
                  {claimedReward ? (
                    <>
                      {justClaimed ? (
                        <PixelRain
                          points={currentDepth >= 40 ? 10 : 7}
                          seed={today.number * 97 + currentDepth}
                        />
                      ) : null}
                      <div className="rarity-chest-revealed">
                        <div className="rarity-chest-art-pair">
                          <ExpeditionChestIcon
                            tier={chest.id}
                            opened
                            size={48}
                          />
                          <RewardArt reward={claimedReward} />
                        </div>
                        <div className="rarity-chest-meta">
                          <span className="rarity-chest-kicker">
                            {c.rarityChestTiers[chest.id]} ·{" "}
                            {c.rarityChestClaimed}
                          </span>
                          <strong>{claimedReward.name[language]}</strong>
                          <span
                            className="rarity-label"
                            style={
                              {
                                "--rarity": getRarity(claimedReward.rarity)
                                  .color,
                              } as CSSProperties
                            }
                          >
                            {rarityName(
                              claimedReward.rarity,
                              siteCopy.specialRarity,
                            )}
                          </span>
                        </div>
                      </div>
                      <div className="rarity-chest-actions">
                        <button
                          type="button"
                          className="button primary"
                          disabled={rewardEquipped}
                          onClick={() => {
                            if (claimedReward.kind === "companion") visit(null);
                            sfx.sparkle();
                            equip(claimedReward.id);
                          }}
                        >
                          {rewardEquipped ? (
                            <>
                              <Check size={15} aria-hidden="true" />
                              {c.rarityChestEquipped}
                            </>
                          ) : (
                            <>
                              <Sparkles size={15} aria-hidden="true" />
                              {c.rarityChestEquip}
                            </>
                          )}
                        </button>
                        <Link href="/inventory" className="button">
                          {c.rarityChestInventory}
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="rarity-chest-unopened">
                        <ExpeditionChestIcon tier={chest.id} size={60} />
                        <div className="rarity-chest-meta">
                          <span className="rarity-chest-kicker">
                            {c.rarityChestLabel}
                          </span>
                          <strong>{c.rarityChestTiers[chest.id]}</strong>
                          <p>{c.rarityChestHint}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="button primary"
                        onClick={openChest}
                      >
                        <PackageOpen size={17} aria-hidden="true" />
                        {c.rarityChestOpen}
                      </button>
                    </>
                  )}
                </section>
              ) : null}

              <ol className="rarity-summary">
                {themes.map((item, position) => {
                  const round = state.rounds[position];
                  return (
                    <li
                      key={item.name}
                      data-band={round.answer ? band(round.points) : undefined}
                    >
                      <span>{item.name}</span>
                      <strong>{round.answer ?? c.rarityNoAnswer}</strong>
                      <b>{round.points}</b>
                    </li>
                  );
                })}
              </ol>

              <DailyFinish
                won={won}
                message={fill(c.rarityDone, {
                  n: totalPoints(state),
                  max: THEMES_PER_DAY * MAX_POINTS,
                })}
                share={shareText(state, today.number)}
              />
            </div>
          ) : state.deadline === null ? (
            <div className="rarity-card rarity-start">
              <p className="rarity-start-hint">{c.rarityChestHint}</p>
              <button
                className="button primary"
                onClick={() => {
                  setNow(Date.now());
                  setState((current) => beginRound(current, Date.now()));
                }}
              >
                {state.started ? c.rarityResume : c.rarityStart}
              </button>
            </div>
          ) : (
            <form
              className="rarity-card"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <div className="rarity-clock">
                <div
                  role="progressbar"
                  aria-label={c.rarityTime}
                  aria-valuemin={0}
                  aria-valuemax={20}
                  aria-valuenow={Math.ceil(
                    Math.max(0, state.deadline - now) / 1000,
                  )}
                  className="rarity-clock-track"
                  data-urgent={state.deadline - now < 5000}
                >
                  <span
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, (state.deadline - now) / ROUND_MS))})`,
                    }}
                  />
                </div>
                <span aria-hidden="true">
                  {Math.ceil(Math.max(0, state.deadline - now) / 1000)}s
                </span>
              </div>
              <span className="rarity-theme-label">
                {fill(c.rarityTheme, { n: index + 1, total: THEMES_PER_DAY })}
              </span>
              <strong className="rarity-theme" key={theme.name}>
                {theme.name}
              </strong>
              <label htmlFor={inputId} className="sr-only">
                {c.rarityInput}
              </label>
              <div
                className="rarity-input"
                key={notice?.id ?? "input"}
                data-shake={Boolean(notice)}
              >
                <input
                  ref={input}
                  id={inputId}
                  value={guess}
                  maxLength={100}
                  onChange={(event) => setGuess(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Tab" &&
                      !event.shiftKey &&
                      suggestions[0] &&
                      suggestions[0].name.toLowerCase() !==
                        guess.trim().toLowerCase()
                    ) {
                      event.preventDefault();
                      setGuess(suggestions[0].name);
                      setNotice(null);
                    }
                  }}
                  placeholder={c.rarityPlaceholder}
                  autoComplete="off"
                  autoCapitalize="sentences"
                  enterKeyHint="send"
                  autoFocus
                />
                <button className="button primary" disabled={!guess.trim()}>
                  {c.raritySubmit}
                </button>
              </div>
              {suggestions.length ? (
                <div
                  className="rarity-suggestions"
                  role="group"
                  aria-label={c.raritySuggestions}
                >
                  <span>{c.raritySuggestions}</span>
                  {suggestions.map((answer) => (
                    <button
                      type="button"
                      key={answer.name}
                      onClick={() => {
                        setGuess(answer.name);
                        setNotice(null);
                        input.current?.focus();
                      }}
                    >
                      {answer.name}
                    </button>
                  ))}
                </div>
              ) : null}
              <p className="song-status" role="status" aria-live="polite">
                {notice?.text ?? " "}
              </p>
              <button
                type="button"
                className="memory-replay daily-giveup"
                onClick={pass}
              >
                <SkipForward size={15} aria-hidden="true" />
                {c.rarityPass}
              </button>
            </form>
          )}
        </div>
      </div>
    </article>
  );
}
