"use client";
import type { ReactNode } from "react";
import { useSettings } from "@/shared/i18n/SettingsContext";
import { playCopy } from "@/shared/i18n/play";

export type GameGuideId =
  | "termo-classic"
  | "termo-dueto"
  | "termo-quarteto"
  | "termo-counts"
  | "termo-locked"
  | "termo-between"
  | "termo-liar"
  | "conexo"
  | "crossword"
  | "rarity"
  | "color"
  | "scale"
  | "songs"
  | "songs-daily"
  | "higher-lower"
  | "higher-lower-daily"
  | "sudoku"
  | "minesweeper"
  | "duel"
  | "memory";

export function getGameGuideTitle(
  id: GameGuideId,
  language: "pt" | "en",
): string {
  const play = playCopy[language];
  const pt = language === "pt";
  switch (id) {
    case "termo-classic":
      return play.termoTab;
    case "termo-dueto":
      return `${play.termoTab} · ${play.termoModes.dueto}`;
    case "termo-quarteto":
      return `${play.termoTab} · ${play.termoModes.quarteto}`;
    case "termo-counts":
      return `${play.termoTab} · ${play.termoModes.counts}`;
    case "termo-locked":
      return `${play.termoTab} · ${play.termoModes.locked}`;
    case "termo-between":
      return `${play.termoTab} · ${play.termoModes.between}`;
    case "termo-liar":
      return `${play.termoTab} · ${play.termoModes.liar}`;
    case "conexo":
      return play.conexoTab;
    case "crossword":
      return play.cwTab;
    case "rarity":
      return play.rarityTab;
    case "color":
      return pt ? "Cores" : "Color";
    case "scale":
      return pt ? "Escala" : "Size it up";
    case "songs":
      return play.songsTab;
    case "songs-daily":
      return `${play.songsTab} · ${play.arcadeDailyBadge}`;
    case "higher-lower":
      return play.animeTab;
    case "higher-lower-daily":
      return `${play.animeTab} · ${play.arcadeDailyBadge}`;
    case "sudoku":
      return play.sudokuTab;
    case "minesweeper":
      return pt ? "Campo minado" : "Minesweeper";
    case "duel":
      return play.duelTab;
    case "memory":
      return play.memoryTab;
  }
}

type Mark = "right" | "place" | "wrong" | "neutral" | "lie" | "alert";

function TileRow({
  word,
  marks,
  locked,
}: {
  word: string;
  marks: readonly Mark[];
  locked?: readonly boolean[];
}) {
  return (
    <div className="guide-tiles" aria-hidden="true">
      {[...word].map((letter, idx) => (
        <span
          key={idx}
          className="guide-tile"
          data-mark={marks[idx]}
          data-locked={locked?.[idx] || undefined}
        >
          {letter}
        </span>
      ))}
    </div>
  );
}

function InlineTile({ letter, mark }: { letter: string; mark: Mark }) {
  return (
    <span className="guide-inline-tile" data-mark={mark}>
      {letter}
    </span>
  );
}

function GuideExample({
  label,
  visual,
  children,
}: {
  label?: string;
  visual: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="guide-example">
      {label ? <span className="guide-example-label">{label}</span> : null}
      {visual}
      <p className="guide-caption">{children}</p>
    </div>
  );
}

function GuideNotes({ items }: { items: readonly ReactNode[] }) {
  return (
    <ul className="guide-notes">
      {items.map((item, idx) => (
        <li key={idx}>{item}</li>
      ))}
    </ul>
  );
}

/**
 * Termo-inspired modal guides with multiple concrete piece examples,
 * states, limits and edge-case rules for all 20 game modes in PT and EN.
 */
export default function GameGuide({ id }: { id: GameGuideId }) {
  const { language } = useSettings();
  const pt = language === "pt";

  switch (id) {
    case "termo-classic":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Descubra a palavra certa de 5 letras em até 6 tentativas. Depois de cada tentativa, as peças mudam de cor para mostrar o quão perto você está da solução."
              : "Guess the secret 5-letter Portuguese word in up to 6 tries. After each guess, the tile colors show how close you are to the answer."}
          </p>

          <GuideExample
            visual={
              <TileRow
                word="TURMA"
                marks={["right", "neutral", "neutral", "neutral", "neutral"]}
              />
            }
          >
            {pt ? (
              <>
                A letra <InlineTile letter="T" mark="right" /> faz parte da
                palavra e está na <strong>posição correta</strong>.
              </>
            ) : (
              <>
                The letter <InlineTile letter="T" mark="right" /> is in the word
                and in the <strong>exact spot</strong>.
              </>
            )}
          </GuideExample>

          <GuideExample
            visual={
              <TileRow
                word="VIOLA"
                marks={["neutral", "neutral", "place", "neutral", "neutral"]}
              />
            }
          >
            {pt ? (
              <>
                A letra <InlineTile letter="O" mark="place" /> faz parte da
                palavra, mas em <strong>outra posição</strong>.
              </>
            ) : (
              <>
                The letter <InlineTile letter="O" mark="place" /> is in the
                word, but in <strong>another spot</strong>.
              </>
            )}
          </GuideExample>

          <GuideExample
            visual={
              <TileRow
                word="PULGA"
                marks={["neutral", "neutral", "neutral", "wrong", "neutral"]}
              />
            }
          >
            {pt ? (
              <>
                A letra <InlineTile letter="G" mark="wrong" />{" "}
                <strong>não faz parte</strong> da palavra.
              </>
            ) : (
              <>
                The letter <InlineTile letter="G" mark="wrong" /> is{" "}
                <strong>not in the word</strong> at all.
              </>
            )}
          </GuideExample>

          <GuideExample
            label={pt ? "Letras repetidas" : "Repeated letters"}
            visual={
              <TileRow
                word="ARARA"
                marks={["right", "wrong", "place", "wrong", "wrong"]}
              />
            }
          >
            {pt
              ? "Se você chutar mais cópias de uma letra do que existem na resposta, só acendem as ocorrências reais (aqui a resposta tem dois As, então o 3º A fica apagado)."
              : "If your guess repeats a letter more times than the answer does, only the real copies light up (here the answer has two As, so the 3rd A stays dark)."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Digite pelo teclado ou na tela, clique numa casa (ou use ← e →) para mover o cursor, Backspace para apagar e Enter para enviar.",
                    "Os acentos e o cedilha são preenchidos automaticamente e não são considerados nas dicas.",
                    "As palavras podem possuir letras repetidas. Um novo desafio fica disponível a cada dia.",
                  ]
                : [
                    "Type with your keyboard or on-screen keys, click any tile (or press ← / →) to move the cursor, Backspace to erase and Enter to submit.",
                    "Accents and cedillas are filled in automatically and ignored when matching hints.",
                    "Answers may contain repeated letters. Everyone gets the same word each day.",
                  ]
            }
          />
        </div>
      );

    case "termo-dueto":
    case "termo-quarteto": {
      const isQuarteto = id === "termo-quarteto";
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? isQuarteto
                ? "Descubra 4 palavras de 5 letras ao mesmo tempo em até 9 tentativas compartilhadas. Cada palpite é enviado para todos os tabuleiros abertos."
                : "Descubra 2 palavras de 5 letras ao mesmo tempo em até 7 tentativas compartilhadas. Cada palpite vale para os dois tabuleiros de uma só vez."
              : isQuarteto
                ? "Solve 4 five-letter Portuguese words at once using 9 shared tries. Every guess applies to all unsolved boards simultaneously."
                : "Solve 2 five-letter Portuguese words at once using 7 shared tries. Every guess applies to both boards at the same time."}
          </p>

          <GuideExample
            label={
              pt
                ? "1º palpite nos quadros ao mesmo tempo"
                : "Same guess scored on each board"
            }
            visual={
              <div className="guide-split" aria-hidden="true">
                <div>
                  <small>{pt ? "Quadro 1" : "Board 1"}</small>
                  <TileRow
                    word="PEDRA"
                    marks={["right", "wrong", "wrong", "place", "place"]}
                  />
                </div>
                <div>
                  <small>{pt ? "Quadro 2" : "Board 2"}</small>
                  <TileRow
                    word="PEDRA"
                    marks={["wrong", "place", "right", "wrong", "right"]}
                  />
                </div>
                {isQuarteto ? (
                  <>
                    <div>
                      <small>{pt ? "Quadro 3" : "Board 3"}</small>
                      <TileRow
                        word="PEDRA"
                        marks={["wrong", "wrong", "place", "right", "wrong"]}
                      />
                    </div>
                    <div>
                      <small>{pt ? "Quadro 4" : "Board 4"}</small>
                      <TileRow
                        word="PEDRA"
                        marks={["place", "right", "wrong", "wrong", "place"]}
                      />
                    </div>
                  </>
                ) : null}
              </div>
            }
          >
            {pt
              ? "As cores seguem o Termo clássico, mas cada quadro compara seu chute com a própria resposta secreta."
              : "Colors follow Classic Termo rules, scored independently against each board's secret word."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Quando você acerta um dos quadros"
                : "Locking a solved board"
            }
            visual={
              <div className="guide-split" aria-hidden="true">
                <div>
                  <small>
                    {pt ? "Quadro 1 · Resolvido ✓" : "Board 1 · Solved ✓"}
                  </small>
                  <TileRow
                    word="PORTA"
                    marks={["right", "right", "right", "right", "right"]}
                  />
                </div>
                <div>
                  <small>
                    {pt ? "Quadro 2 · Continua" : "Board 2 · Still open"}
                  </small>
                  <TileRow
                    word="PORTA"
                    marks={["wrong", "wrong", "wrong", "wrong", "right"]}
                  />
                </div>
              </div>
            }
          >
            {pt
              ? "O quadro resolvido congela e os chutes seguintes passam a contar apenas nas palavras que ainda faltam."
              : "Solved boards freeze immediately so your remaining guesses focus on the unfinished words."}
          </GuideExample>

          <div className="guide-legend-strip" aria-hidden="true">
            <span>
              <InlineTile letter="A" mark="right" />{" "}
              {pt ? "Posição certa" : "Right spot"}
            </span>
            <span>
              <InlineTile letter="E" mark="place" />{" "}
              {pt ? "Outra posição" : "Wrong spot"}
            </span>
            <span>
              <InlineTile letter="X" mark="wrong" />{" "}
              {pt ? "Ausente" : "Not in word"}
            </span>
          </div>

          <GuideNotes
            items={
              pt
                ? [
                    isQuarteto
                      ? "Use 2 ou 3 palpites iniciais com vogais e consoantes variadas para abrir pistas nos 4 quadros antes de cravar."
                      : "Um bom chute inicial com letras distintas ajuda a destravar os dois quadros de uma vez.",
                    "Use ← / → ou clique na casa desejada para editar qualquer posição antes do Enter. Acentos são automáticos e letras podem se repetir.",
                  ]
                : [
                    isQuarteto
                      ? "Spend your first 2–3 guesses covering common vowels and consonants across all 4 boards."
                      : "Start with broad, distinct letters to gather clues on both boards at once.",
                    "Press ← / → or click a tile to edit any spot before pressing Enter. Accents are automatic and words may repeat letters.",
                  ]
            }
          />
        </div>
      );
    }

    case "termo-counts":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Descubra a palavra em até 8 tentativas sem ver a cor individual de cada casa. Ao fim de cada linha, aparecem apenas os totais de acertos exatos, letras fora do lugar e letras ausentes."
              : "Guess the word in up to 8 tries without seeing per-tile colors. Each row reveals only the total count of exact, misplaced and absent letters."}
          </p>

          <GuideExample
            label={
              pt ? "Leitura dos contadores da linha" : "Reading row totals"
            }
            visual={
              <div className="guide-inline-row" aria-hidden="true">
                <TileRow
                  word="PEDRA"
                  marks={[
                    "neutral",
                    "neutral",
                    "neutral",
                    "neutral",
                    "neutral",
                  ]}
                />
                <div className="guide-count-pills">
                  <span data-mark="right">1</span>
                  <span data-mark="place">2</span>
                  <span data-mark="wrong">2</span>
                </div>
              </div>
            }
          >
            {pt ? (
              <>
                Em <strong>PEDRA</strong>, exatamente{" "}
                <InlineTile letter="1" mark="right" /> letra está no lugar
                certo, <InlineTile letter="2" mark="place" /> estão na palavra
                em outra casa e <InlineTile letter="2" mark="wrong" /> não
                pertencem à resposta.
              </>
            ) : (
              <>
                In <strong>PEDRA</strong>,{" "}
                <InlineTile letter="1" mark="right" /> letter is in the right
                spot, <InlineTile letter="2" mark="place" /> belong elsewhere
                and <InlineTile letter="2" mark="wrong" /> are absent.
              </>
            )}
          </GuideExample>

          <GuideExample
            label={pt ? "Anotações manuais nas peças" : "Personal tile notes"}
            visual={
              <TileRow
                word="PEDRA"
                marks={["right", "neutral", "wrong", "place", "neutral"]}
              />
            }
          >
            {pt
              ? "Clique ou toque nas letras já enviadas para alternar seu rascunho pessoal entre verde, amarelo, vermelho e neutro enquanto cruza as pistas."
              : "Click or tap any submitted letter to cycle your personal scratchpad marks (green → yellow → red → blank) as you deduce positions."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Descarte automático com 5 ausentes"
                : "Auto-marking 5 absent letters"
            }
            visual={
              <div className="guide-inline-row" aria-hidden="true">
                <TileRow
                  word="CHUVA"
                  marks={["wrong", "wrong", "wrong", "wrong", "wrong"]}
                />
                <div className="guide-count-pills">
                  <span data-mark="right">0</span>
                  <span data-mark="place">0</span>
                  <span data-mark="wrong">5</span>
                </div>
              </div>
            }
          >
            {pt
              ? "Se uma linha retornar 0 verdes, 0 amarelas e 5 ausentes, essas cinco letras são marcadas automaticamente como ausentes em todas as linhas."
              : "Whenever a guess scores 0 green, 0 yellow and 5 red, all five letters are automatically marked absent across every row."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Mude apenas 1 ou 2 letras de um chute para outro para isolar qual letra gerou cada ponto.",
                    "Suas anotações manuais são preservadas e nunca afetam o cálculo real da partida.",
                  ]
                : [
                    "Swap just 1 or 2 letters between guesses to isolate which letter changed the totals.",
                    "Manual notes stay saved on your board and never override your own markings.",
                  ]
            }
          />
        </div>
      );

    case "termo-locked":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Descubra a palavra em até 6 tentativas com modo difícil obrigatório: toda pista verde ou amarela descoberta precisa ser usada nos palpites seguintes."
              : "Solve the word in up to 6 tries under strict hard-mode rules: every green or yellow clue you uncover must be reused in subsequent guesses."}
          </p>

          <GuideExample
            label={
              pt
                ? "1ª tentativa revela duas pistas"
                : "Guess 1 reveals two clues"
            }
            visual={
              <TileRow
                word="TARDE"
                marks={["right", "wrong", "place", "wrong", "wrong"]}
              />
            }
          >
            {pt ? (
              <>
                <InlineTile letter="T" mark="right" /> acertou a 1ª casa e{" "}
                <InlineTile letter="R" mark="place" /> existe na palavra em
                outra posição.
              </>
            ) : (
              <>
                <InlineTile letter="T" mark="right" /> hit spot 1 and{" "}
                <InlineTile letter="R" mark="place" /> belongs in another
                position.
              </>
            )}
          </GuideExample>

          <GuideExample
            label={pt ? "2ª tentativa válida ✓" : "Valid next guess ✓"}
            visual={
              <TileRow
                word="TROPA"
                marks={["right", "right", "place", "wrong", "wrong"]}
                locked={[true, false, false, false, false]}
              />
            }
          >
            {pt ? (
              <>
                <InlineTile letter="T" mark="right" /> já vem travado na 1ª casa
                e <strong>TROPA</strong> inclui o{" "}
                <InlineTile letter="R" mark="place" /> obrigatório numa nova
                posição.
              </>
            ) : (
              <>
                <InlineTile letter="T" mark="right" /> stays locked in spot 1
                automatically, and <strong>TROPA</strong> reuses{" "}
                <InlineTile letter="R" mark="place" /> in a new spot.
              </>
            )}
          </GuideExample>

          <GuideExample
            label={pt ? "Tentativa recusada ✕" : "Rejected guess ✕"}
            visual={
              <div className="guide-inline-row" aria-hidden="true">
                <TileRow
                  word="TALCO"
                  marks={["right", "neutral", "neutral", "neutral", "alert"]}
                  locked={[true, false, false, false, false]}
                />
                <span className="guide-badge" data-mark="alert">
                  {pt ? "Falta usar R" : "Missing R"}
                </span>
              </div>
            }
          >
            {pt
              ? "Esquecer uma letra amarela já revelada bloqueia o envio com um aviso, sem desperdiçar tentativa."
              : "Leaving out a revealed yellow letter blocks submission with a reminder without costing a try."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "O cursor pula automaticamente as casas verdes já travadas; use ← / → ou clique nas casas livres para editar e Enter para enviar.",
                    "Evite travar muitas letras cedo demais se ainda houver várias consoantes possíveis (ex.: _ORTA: PORTA, CORTA, MORTA, TORTA).",
                  ]
                : [
                    "The cursor automatically skips locked green spots; use ← / → or click open tiles to edit and press Enter to submit.",
                    "Watch out for rhyme traps (_ORTA: PORTA, CORTA, MORTA) before locking too many green positions early.",
                  ]
            }
          />
        </div>
      );

    case "termo-between":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Descubra a palavra secreta em até 16 tentativas afunilando um intervalo em ordem alfabética de dicionário, começando entre AAAAA e ZZZZZ."
              : "Find the secret word in up to 16 tries by narrowing an alphabetical dictionary range starting between AAAAA and ZZZZZ."}
          </p>

          <GuideExample
            label={
              pt
                ? "Passo 1 · Palpite depois da resposta"
                : "Step 1 · Guess comes after the answer"
            }
            visual={
              <div className="guide-between" aria-hidden="true">
                <span className="guide-bound">AAAAA</span>
                <span className="guide-bar">
                  <i style={{ left: "34%" }} />
                </span>
                <span className="guide-bound" data-active="true">
                  MANGA
                </span>
              </div>
            }
          >
            {pt
              ? "Ao chutar MANGA, o jogo avisa que a resposta vem antes no dicionário — MANGA passa a ser o novo teto à direita."
              : "Guessing MANGA reveals the answer comes earlier alphabetically — MANGA becomes the new upper bound on the right."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Passo 2 · Palpite antes da resposta"
                : "Step 2 · Guess comes before the answer"
            }
            visual={
              <div className="guide-between-detail" aria-hidden="true">
                <div className="guide-between-pcts">
                  <span>4,20%</span>
                  <span>19,80%</span>
                </div>
                <div className="guide-between">
                  <span className="guide-bound" data-active="true">
                    CASAL
                  </span>
                  <span className="guide-bar">
                    <i style={{ left: "18%" }} />
                  </span>
                  <span className="guide-bound">MANGA</span>
                </div>
              </div>
            }
          >
            {pt
              ? "Chutar CASAL fecha o piso à esquerda. Os percentuais indicam a distância até cada limite como fração do dicionário inteiro — aqui a resposta está muito mais perto de CASAL do que de MANGA."
              : "Guessing CASAL tightens the lower bound. Each percentage shows the distance to that bound as a share of the full dictionary — here the answer sits much closer to CASAL than to MANGA."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Digite a palavra de 5 letras (← / → e Backspace editam) e aperte Enter. A ordem alfabética desconsidera acentos (C → CA → CASAL → CORAL → MANGA).",
                    "Chutes válidos fora dos limites atuais continuam permitidos com um aviso, mas só apertam o intervalo se caírem entre as duas pontas.",
                  ]
                : [
                    "Type a 5-letter word (← / → and Backspace edit) and press Enter. Alphabetical order ignores accents (C → CA → CASAL → CORAL → MANGA).",
                    "Valid words outside the current bounds are still accepted with a warning, though only in-range guesses tighten the interval.",
                  ]
            }
          />
        </div>
      );

    case "termo-liar":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Descubra a palavra em até 7 tentativas sabendo que, em todo palpite errado, exatamente 1 das 5 cores exibidas é mentira. As outras 4 cores são verdadeiras."
              : "Guess the word in up to 7 tries with a twist: on every wrong guess, exactly 1 of the 5 tile colors is a lie and the other 4 tell the truth."}
          </p>

          <GuideExample
            label={
              pt
                ? "1ª linha · Uma das 5 cores mente"
                : "Row 1 · One of the five tiles lies"
            }
            visual={
              <TileRow
                word="TURMA"
                marks={["right", "wrong", "place", "wrong", "lie"]}
              />
            }
          >
            {pt
              ? "No jogo real a peça mentirosa usa uma cor normal (verde, amarela ou escura) sem se entregar — aqui destacada em lilás apenas como ilustração."
              : "During play the lying tile wears an ordinary green, yellow or dark color without giving itself away — highlighted in purple here only as an example."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "2ª linha · Caçando contradições"
                : "Row 2 · Exposing contradictions"
            }
            visual={
              <div className="guide-stack" aria-hidden="true">
                <TileRow
                  word="PORTA"
                  marks={["wrong", "place", "place", "right", "place"]}
                />
                <TileRow
                  word="PEDRA"
                  marks={["right", "place", "wrong", "place", "place"]}
                />
              </div>
            }
          >
            {pt ? (
              <>
                <strong>PORTA</strong> marcou{" "}
                <InlineTile letter="P" mark="wrong" /> ausente, mas{" "}
                <strong>PEDRA</strong> acendeu{" "}
                <InlineTile letter="P" mark="right" /> verde na 1ª casa (ex.:
                resposta <strong>PRATO</strong>) — logo,{" "}
                <strong>uma dessas duas dicas sobre P é a mentira</strong>{" "}
                daquela linha!
              </>
            ) : (
              <>
                <strong>PORTA</strong> marked{" "}
                <InlineTile letter="P" mark="wrong" /> absent, yet{" "}
                <strong>PEDRA</strong> lit{" "}
                <InlineTile letter="P" mark="right" /> green in spot 1 (e.g.
                answer <strong>PRATO</strong>) — proving{" "}
                <strong>one of those two P clues is that row&apos;s lie</strong>
                !
              </>
            )}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Digite normalmente com teclado ou na tela (← / → move o cursor, Backspace apaga, Enter envia). O teclado virtual permanece neutro para não entregar qual casa mentiu.",
                    "Apenas o palpite 100% correto acende as 5 peças verdes: a mentira nunca transforma a última letra errada na 5ª verde.",
                  ]
                : [
                    "Type with your keyboard or on-screen keys (← / → moves cursor, Backspace erases, Enter submits). The on-screen keyboard stays neutral so it never leaks which tile lied.",
                    "Only the exact answer lights up all 5 green tiles — the lie never turns a 4-green miss into 5 greens.",
                  ]
            }
          />
        </div>
      );

    case "conexo":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Encontre os 4 grupos de 4 palavras que compartilham uma conexão específica em até 8 tentativas no total (cada envio certo ou errado conta 1 tentativa)."
              : "Group the 16 Portuguese words into 4 sets of 4 connected by a specific theme within 8 total attempts (both solved and missed submissions count)."}
          </p>

          <GuideExample
            label={pt ? "Formando um grupo" : "Solving a group"}
            visual={
              <div className="guide-conexo" aria-hidden="true">
                <div className="guide-conexo-pick">
                  <span>SOL</span>
                  <span>LUA</span>
                  <span>MARTE</span>
                  <span>VÊNUS</span>
                </div>
                <div className="guide-conexo-solved">
                  <strong>{pt ? "ASTROS" : "CELESTIAL BODIES"}</strong>
                  <span>SOL · LUA · MARTE · VÊNUS</span>
                </div>
              </div>
            }
          >
            {pt
              ? "Selecione 4 palavras e envie (botão ou Enter). Se estiverem certas, o grupo fecha revelando o tema; se errar, o tabuleiro treme sem informar quantas passaram perto."
              : "Select 4 words and submit (button or Enter). Correct sets lock in and reveal their category; wrong sets shake the board without revealing whether 3 of 4 matched."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Atenção às palavras de duplo sentido"
                : "Watch out for red herrings"
            }
            visual={
              <div className="guide-conexo-trap" aria-hidden="true">
                <span>BANCO</span>
                <span>VELA</span>
                <span>CHAVE</span>
                <span>PLANTA</span>
              </div>
            }
          >
            {pt
              ? "Muitas palavras parecem caber em dois temas (ex.: VELA de barco, de bolo ou de motor). Antes de chutar, confirme se sobram 4 palavras exatas para os outros grupos."
              : "Words often fit multiple themes (e.g., VELA = candle, sail or spark plug). Verify the remaining groups still have 4 clean matches before submitting."}
          </GuideExample>

          <GuideExample
            label={pt ? "Os 4 níveis de dificuldade" : "The 4 difficulty tiers"}
            visual={
              <div className="guide-levels" aria-hidden="true">
                <span data-level="1">{pt ? "1 · Direto" : "1 · Direct"}</span>
                <span data-level="2">{pt ? "2 · Médio" : "2 · Medium"}</span>
                <span data-level="3">{pt ? "3 · Sutil" : "3 · Tricky"}</span>
                <span data-level="4">
                  {pt ? "4 · Jogo de palavras" : "4 · Wordplay"}
                </span>
              </div>
            }
          >
            {pt
              ? "Todo painel traz um grupo de cada cor, indo de categorias diretas até expressões, gírias ou palavras que completam uma mesma frase (ex.: “Pé de ___”)."
              : "Every daily board includes one group per color, ranging from straightforward categories to idioms or fill-in-the-blank wordplay."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Com 4 grupos para descobrir e limite de 8 tentativas, você pode errar no máximo 4 vezes e ainda vencer.",
                    "Use Embaralhar para quebrar falsas associações visuais e Escape para desmarcar a seleção.",
                  ]
                : [
                    "Because solving all 4 groups takes 4 submissions out of 8, you can afford at most 4 wrong guesses.",
                    "Use Shuffle to rearrange the grid and Escape to clear your current selection.",
                  ]
            }
          />
        </div>
      );

    case "crossword":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Preencha a grade 11×11 em português guiando-se pelas pistas horizontais e verticais. Digite sem acentos e use C no lugar de Ç."
              : "Fill the 11×11 Portuguese crossword grid using the across and down clues. Type without accents and use C for Ç."}
          </p>

          <GuideExample
            label={
              pt
                ? "Navegação e troca de direção"
                : "Navigation & flipping direction"
            }
            visual={
              <div className="guide-cw" aria-hidden="true">
                <div className="guide-cw-clue">
                  <b>1H</b> {pt ? "Morada (4)" : "Home (4)"}
                </div>
                <div className="guide-tiles">
                  <span className="guide-tile" data-mark="place">
                    C
                  </span>
                  <span className="guide-tile guide-cw-focus">A</span>
                  <span className="guide-tile guide-cw-word">S</span>
                  <span className="guide-tile guide-cw-word">A</span>
                </div>
              </div>
            }
          >
            {pt
              ? "Clique numa célula ou pista para destacar a palavra e ver quantas letras ela tem. Clique novamente na casa ativa (ou pressione Espaço) para alternar entre Horizontal e Vertical."
              : "Click a cell or clue to highlight its word and letter count. Click the active cell again (or press Space) to flip between Across and Down."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Conferir letras (até 5 usos)"
                : "Checking letters (up to 5 uses)"
            }
            visual={
              <div className="guide-cw" aria-hidden="true">
                <div className="guide-tiles">
                  <span className="guide-tile" data-mark="right">
                    C
                  </span>
                  <span className="guide-tile" data-mark="right">
                    A
                  </span>
                  <span className="guide-tile" data-mark="neutral">
                    {" "}
                  </span>
                  <span className="guide-tile guide-cw-wrong" data-mark="wrong">
                    X
                  </span>
                </div>
                <span className="guide-badge" data-mark="neutral">
                  {pt
                    ? "2 certas · 1 erro · 1 vazia"
                    : "2 right · 1 wrong · 1 empty"}
                </span>
              </div>
            }
          >
            {pt
              ? "Use Conferir para validar o rascunho atual: letras incorretas aparecem riscadas para você substituir. Você tem até 5 conferências — gastar a 5ª com erros encerra a partida."
              : "Use Check to inspect your progress: wrong letters are struck through so you can fix them. You get up to 5 checks — failing on the 5th check ends the puzzle."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Quando todas as casas estão preenchidas, o botão muda para Conferir resposta final; a vitória só é declarada após essa verificação.",
                    "Use Setas para andar pela grade, Tab ou os botões < > para pular de pista e Backspace para apagar.",
                  ]
                : [
                    "Once every cell is filled, the button becomes Check final answer — victory is confirmed when that check finds zero errors.",
                    "Use Arrow keys to move, Tab or < > buttons to jump between clues, and Backspace to erase.",
                  ]
            }
          />
        </div>
      );

    case "rarity":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Você recebe 5 temas e 20 segundos por rodada para dar uma resposta válida. Quanto menos óbvia for sua escolha no banco local, mais pontos (1 a 30) você ganha e mais fundo escava até o andar 50. Só uma resposta por tema vale 30: a mais improvável de todas."
              : "Face 5 daily themes with 20 seconds per round to name one valid answer. Less obvious picks score more points (1 to 30) and drill deeper down to floor 50. Only one answer per theme is worth 30: the most improbable of all."}
          </p>

          <GuideExample
            label={
              pt
                ? "Exemplo para o tema “Um mamífero”"
                : "Example for theme “A mammal”"
            }
            visual={
              <div className="guide-rarity-compare" aria-hidden="true">
                <div className="guide-rarity-row">
                  <strong>Cachorro</strong>
                  <span className="guide-badge" data-mark="neutral">
                    +2 · {pt ? "Comum" : "Common"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <strong>Tamanduá</strong>
                  <span className="guide-badge" data-mark="place">
                    +13 · {pt ? "Incomum" : "Uncommon"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <strong>Narval</strong>
                  <span className="guide-badge" data-mark="right">
                    +23 · {pt ? "Rara" : "Rare"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <strong>Ornitorrinco</strong>
                  <span className="guide-badge" data-mark="lie">
                    +30 · {pt ? "Raríssima" : "Legendary"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? "Respostas muito lembradas cavam poucos andares; respostas raras acionam a broca ou queda meteórica e descem até 10 andares de uma vez."
              : "Everyday answers dig shallowly; rare picks trigger the arcane drill or meteor drop for up to 10 floors in a single round."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Sugestões, tentativas e tempo"
                : "Suggestions, retries & timer"
            }
            visual={
              <div className="guide-duel-steps" aria-hidden="true">
                <span>
                  {pt ? "Fora da lista → Tente outra" : "Unlisted → Try again"}
                </span>
                <span data-mark="place">
                  {pt ? "20s por tema" : "20s per theme"}
                </span>
                <span data-mark="alert">
                  {pt ? "Pular / 0s = 0 pts" : "Skip / 0s = 0 pts"}
                </span>
              </div>
            }
          >
            {pt
              ? "Acentos, plurais e 1 erro de digitação (em nomes com 6+ letras) são aceitos. Uma sugestão aparece enquanto você digita (clique ou Tab preenche; Enter envia). Se o termo não estiver no banco, você pode trocar enquanto restar tempo."
              : "Accents, plurals and 1 typo (on 6+ letter words) are forgiven. Live suggestions appear as you type (click or Tab fills; Enter submits). Unlisted answers let you retry until the 20s timer runs out."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Cruzar os andares 1, 10, 20, 30, 40 e 50 desbloqueia relíquias na bandeja da expedição.",
                    "Para registrar vitória no histórico é preciso responder aos 5 temas sem pular. Terminar com ao menos 1 ponto libera 1 Baú da Expedição por dia com item real para seu inventário.",
                  ]
                : [
                    "Crossing floors 1, 10, 20, 30, 40 and 50 unlocks pixel relics on your expedition tray.",
                    "Winning for your daily streak requires answering all 5 themes without skipping. Finishing with at least 1 point awards a daily Expedition Chest containing a real portfolio collectible.",
                  ]
            }
          />
        </div>
      );

    case "color":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Desafio diário em 5 rodadas. Memorize a amostra exibida por 5 segundos e depois recrie a cor de cabeça ajustando Matiz, Saturação e Luminosidade."
              : "5-round daily visual memory challenge. Study the target swatch for 5 seconds, then recreate it from memory using Hue, Saturation and Lightness sliders."}
          </p>

          <GuideExample
            label={
              pt ? "O que cada controle ajusta" : "What each slider controls"
            }
            visual={
              <div className="guide-hsl-bars" aria-hidden="true">
                <div>
                  <b>{pt ? "Matiz (H)" : "Hue (H)"}</b>
                  <span className="guide-hsl-track" data-kind="h" />
                </div>
                <div>
                  <b>{pt ? "Saturação (S)" : "Saturation (S)"}</b>
                  <span className="guide-hsl-track" data-kind="s" />
                </div>
                <div>
                  <b>{pt ? "Luminosidade (L)" : "Lightness (L)"}</b>
                  <span className="guide-hsl-track" data-kind="l" />
                </div>
              </div>
            }
          >
            {pt
              ? "Escolha primeiro a família da cor no Matiz, regule quão viva ou acinzentada ela é na Saturação e acerte o quão clara ou escura ela fica na Luminosidade."
              : "Pick the color family with Hue first, tune vividness vs grayness with Saturation, then dial brightness with Lightness."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Comparação e faixas de pontuação"
                : "Side-by-side reveal & score bands"
            }
            visual={
              <div className="guide-stack" aria-hidden="true">
                <div className="guide-color-demo">
                  <span
                    className="guide-swatch"
                    style={{ background: "#4fa89b" }}
                  >
                    {pt ? "Original" : "Target"}
                  </span>
                  <span
                    className="guide-swatch"
                    style={{ background: "#56b0a2" }}
                  >
                    {pt ? "Sua cor" : "Yours"}
                  </span>
                  <span className="guide-score-chip" data-mark="right">
                    94/100 · {pt ? "Excelente" : "Excellent"}
                  </span>
                </div>
                <div className="guide-color-demo">
                  <span
                    className="guide-swatch"
                    style={{ background: "#4fa89b" }}
                  >
                    {pt ? "Original" : "Target"}
                  </span>
                  <span
                    className="guide-swatch"
                    style={{ background: "#5379a6" }}
                  >
                    {pt ? "Sua cor" : "Yours"}
                  </span>
                  <span className="guide-score-chip" data-mark="place">
                    54/100 · {pt ? "Regular" : "Fair"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? "A nota (0 a 100) usa distância perceptual OKLab: 90+ Excelente, 70–89 Boa, 40–69 Regular e abaixo de 40 Baixa."
              : "Scores (0–100) use perceptual OKLab distance: 90+ Excellent, 70–89 Good, 40–69 Fair, and under 40 Low."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Alcançar média final de 70/100 ou mais nas 5 rodadas garante vitória no desafio diário.",
                    "Ao encerrar a 5ª rodada, clique nos cartões de nota para rever qualquer cor do dia no palco.",
                  ]
                : [
                    "Average 70/100 or higher across all 5 rounds to win today's challenge.",
                    "After round 5, click any round score card to inspect that round's comparison again.",
                  ]
            }
          />
        </div>
      );

    case "scale":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Desafio diário com 5 pares de objetos, monumentos, animais e personagens (até 8× de diferença). A silhueta da esquerda mostra sua altura real de referência; ajuste a altura da direita para acertar a proporção entre as duas."
              : "5-pair daily proportion challenge (up to an 8× size difference). The left silhouette shows its real-world reference height; resize the right silhouette so both stand at true relative scale."}
          </p>

          <GuideExample
            label={
              pt
                ? "Exemplo 1 · Alvo menor que a referência"
                : "Example 1 · Target smaller than reference"
            }
            visual={
              <div className="guide-scale-demo" aria-hidden="true">
                <div className="guide-scale-bar" style={{ height: 56 }}>
                  <small>5,5 m</small>
                </div>
                <div
                  className="guide-scale-bar guide-scale-guess"
                  style={{ height: 18 }}
                >
                  <small>↕</small>
                </div>
                <span className="guide-score-chip" data-mark="right">
                  93/100
                </span>
              </div>
            }
          >
            {pt
              ? "Se a referência à esquerda mede 5,5 m (ex.: girafa) e o alvo é uma pessoa (~1,7 m), diminua a silhueta da direita para perto de um terço da altura."
              : "If the reference on the left is 5.5 m (e.g., giraffe) and the target is a person (~1.7 m), shrink the right silhouette to roughly one-third height."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Exemplo 2 · Alvo maior + contorno na revelação"
                : "Example 2 · Taller target & reveal outline"
            }
            visual={
              <div className="guide-scale-demo" aria-hidden="true">
                <div className="guide-scale-bar" style={{ height: 20 }}>
                  <small>10 cm</small>
                </div>
                <div
                  className="guide-scale-bar guide-scale-guess"
                  style={{ height: 52 }}
                >
                  <small>28 cm</small>
                </div>
                <span className="guide-badge" data-mark="neutral">
                  {pt ? "Contorno exato" : "True outline"}
                </span>
              </div>
            }
          >
            {pt
              ? "Quando o item da direita é maior (ex.: caneca de 10 cm vs garrafa de 28 cm), amplie-o acima da referência. Após confirmar, a silhueta tracejada mostra o tamanho real e ambas as medidas."
              : "When the right item is taller (e.g., 10 cm mug vs 28 cm bottle), scale it past the reference. Confirming reveals the dashed true-height outline and exact measurements."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Ajuste com o controle deslizante, teclado ou os botões − e + para sintonia fina.",
                    "As alturas representam medidas típicas aproximadas. Média final de 70/100 ou mais nas 5 rodadas garante vitória.",
                  ]
                : [
                    "Use the slider, arrow keys, or the − / + buttons for fine adjustments.",
                    "Heights reflect typical real-world measurements. Average 70/100 or higher across 5 pairs to win.",
                  ]
            }
          />
        </div>
      );

    case "songs":
    case "songs-daily": {
      const isDaily = id === "songs-daily";
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? isDaily
                ? "Uma única música igual para todos hoje. Ouça trechos progressivos a partir de 0,1 segundo e identifique a faixa em até 8 tentativas."
                : "Escolha uma das 7 playlists, toque o trecho inicial de 0,1 segundo e descubra qual é a música em até 8 tentativas."
              : isDaily
                ? "One shared daily song for everyone today. Listen to growing audio clips starting at 0.1 seconds and name the track within 8 tries."
                : "Pick one of the 7 playlists, play the opening 0.1-second clip, and identify the song within 8 tries."}
          </p>

          <GuideExample
            label={
              pt
                ? "Progressão dos 8 trechos de áudio"
                : "8 progressive clip lengths"
            }
            visual={
              <div className="guide-song-steps" aria-hidden="true">
                <span>0,1s</span>
                <span>0,5s</span>
                <span>1s</span>
                <span>2s</span>
                <span>4s</span>
                <span>7s</span>
                <span>11s</span>
                <span>16s</span>
              </div>
            }
          >
            {pt
              ? "Cada erro ou pulo destrava o próximo marco na barra de tempo, liberando até 16 segundos da prévia."
              : "Every wrong guess or skip unlocks the next marker on the timeline, up to 16 seconds of the preview."}
          </GuideExample>

          <GuideExample
            label={
              pt ? "Como funcionam os palpites" : "How attempts are scored"
            }
            visual={
              <div className="guide-rarity-compare" aria-hidden="true">
                <div className="guide-rarity-row">
                  <span>1 · {pt ? "Pular trecho" : "Skip clip"}</span>
                  <span className="guide-badge" data-mark="neutral">
                    ⏭ {pt ? "Libera 0,5s" : "Unlocks 0.5s"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <span>2 · Queen — Bohemian Rhapsody</span>
                  <span className="guide-badge" data-mark="alert">
                    ✕ {pt ? "Libera 1s" : "Unlocks 1s"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <span>3 · Queen — Don&apos;t Stop Me Now (Remastered)</span>
                  <span className="guide-badge" data-mark="right">
                    ✓ {pt ? "Acertou!" : "Correct!"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? "Digite parte do título ou artista para buscar no catálogo e selecione uma sugestão. Qualquer versão (ao vivo, remasterizada ou com participação) que coincida em título e artista principal conta como acerto!"
              : "Search by title or artist and pick from the dropdown. Any version (remastered, live, featured) matching both title and lead artist counts as a hit!"}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    isDaily
                      ? "No modo diário a música é sorteada entre as mais tocadas da história, os hits por ano e os clássicos pop e brasileiros; acertar em até 8 tentativas registra vitória."
                      : "No modo livre, acertar de primeira em 0,1s rende 8 pontos (7 pts na 2ª, até 1 pt na 8ª) e libera a conquista Ouvido Absoluto.",
                    "Ao encerrar a rodada, a prévia completa continua tocando até você avançar.",
                  ]
                : [
                    isDaily
                      ? "Daily songs are drawn from all-time hits, hits by year, and pop & Brazilian classics; solving within 8 tries records a daily win."
                      : "In free play, nailing it on the 0.1s clip scores 8 points (down to 1 pt on try 8) and unlocks the Perfect Pitch achievement.",
                    "Once the round ends, the full preview keeps playing until you move on.",
                  ]
            }
          />
        </div>
      );
    }

    case "higher-lower":
    case "higher-lower-daily": {
      const isDaily = id === "higher-lower-daily";
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? isDaily
                ? "Enfrente a cadeia diária de 10 pares iguais para todo mundo hoje. Veja o número da esquerda e adivinhe se o próximo item tem Mais ou Menos."
                : "Compare o número exibido no item da esquerda e adivinhe se o desafiante da direita tem um valor Maior (▲) ou Menor (▼)."
              : isDaily
                ? "Tackle today's shared chain of 10 pairs. Check the left card's stat and call whether the right card is Higher or Lower."
                : "Check the stat shown on the left card and guess whether the right challenger is Higher (▲) or Lower (▼)."}
          </p>

          <GuideExample
            label={pt ? "Mecânica da rodada" : "Round flow"}
            visual={
              <div className="guide-hl-demo" aria-hidden="true">
                <div className="guide-hl-box">
                  <small>{pt ? "Revelado" : "Known"}</small>
                  <b>8,9</b>
                </div>
                <span className="guide-hl-vs">VS</span>
                <div className="guide-hl-box">
                  <small>{pt ? "Seu palpite" : "Your call"}</small>
                  <span className="guide-hl-btns">
                    {pt ? "▲ Mais / ▼ Menos" : "▲ Higher / ▼ Lower"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? "Cada acerto soma +1 na sequência e promove o item da direita para a próxima disputa. Um único erro encerra a partida na hora; valores empatados contam como acerto para qualquer escolha."
              : "Every right call adds +1 to your streak and slides the challenger left for the next duel. A single miss ends the run immediately; exact ties count as right either way."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "O que é medido em cada categoria"
                : "What each category measures"
            }
            visual={
              <div className="guide-rarity-compare" aria-hidden="true">
                {!isDaily ? (
                  <div className="guide-rarity-row">
                    <strong>{pt ? "Animes" : "Anime"}</strong>
                    <span className="guide-badge" data-mark="neutral">
                      {pt ? "Usuários no AniList" : "AniList users"}
                    </span>
                  </div>
                ) : null}
                <div className="guide-rarity-row">
                  <strong>{pt ? "Filmes e séries" : "Movies & series"}</strong>
                  <span className="guide-badge" data-mark="place">
                    {pt
                      ? "Nota média IMDb (ex.: 8,7)"
                      : "IMDb rating (e.g. 8.7)"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <strong>{pt ? "Músicas" : "Songs"}</strong>
                  <span className="guide-badge" data-mark="right">
                    {pt
                      ? "Total de streams no Spotify"
                      : "Total Spotify streams"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? isDaily
                ? "O desafio diário alterna entre músicas (dias ímpares) e filmes/séries (dias pares) para garantir exatamente os mesmos números a todos."
                : "Pares com números quase idênticos são filtrados automaticamente para evitar puro cara ou coroa."
              : isDaily
                ? "Daily runs alternate between songs (odd days) and movies/series (even days) so everyone gets identical snapshots."
                : "Near-identical pairs are automatically filtered out so rounds don't come down to pure coin flips."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    isDaily
                      ? "Meta do dia: acerte pelo menos 5 seguidos (5/10) para vencer no histórico — ou chegue a 10/10 sem errar!"
                      : "Sua maior sequência de cada categoria fica registrada durante a sessão atual.",
                  ]
                : [
                    isDaily
                      ? "Daily goal: reach a streak of at least 5 in a row (5/10) to claim the win — or clear all 10/10!"
                      : "Your best streak is tracked across your current session.",
                  ]
            }
          />
        </div>
      );
    }

    case "sudoku":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Complete a grade 9×9 usando os números de 1 a 9 sem repetir nenhum dígito na mesma linha, coluna ou bloco 3×3. Toda partida tem solução única."
              : "Fill the 9×9 grid with digits 1 through 9 so no number repeats in any row, column or 3×3 box. Every puzzle has a unique solution."}
          </p>

          <GuideExample
            label={
              pt
                ? "Peças, anotações e erros no bloco 3×3"
                : "Cells, notes & mistakes in a 3×3 box"
            }
            visual={
              <div className="guide-inline-row" aria-hidden="true">
                <div className="guide-sudoku-demo">
                  <span data-given="true">5</span>
                  <span data-mark="right">7</span>
                  <span className="guide-sudoku-notes">1 4 9</span>
                  <span data-mark="wrong">5</span>
                  <span data-given="true">2</span>
                  <span data-given="true">8</span>
                </div>
                <div className="guide-mini-list">
                  <span>
                    <b>5</b>{" "}
                    {pt ? "Pista fixa da grade" : "Fixed starting clue"}
                  </span>
                  <span>
                    <b data-tone="accent">7</b>{" "}
                    {pt ? "Jogada correta" : "Correct placement"}
                  </span>
                  <span>
                    <b>1 4 9</b>{" "}
                    {pt ? "Anotações (sem risco)" : "Notes (risk-free)"}
                  </span>
                  <span>
                    <b data-tone="danger">5</b>{" "}
                    {pt ? "Erro (−1 vida)" : "Mistake (−1 life)"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? "Você começa com 3 vidas: colocar um número errado na casa consome 1 vida, e o 3º erro encerra a partida. Ative Anotações (tecla N) para rascunhar candidatos sem gastar vidas — conflitos diretos já são bloqueados."
              : "You have 3 lives: placing a wrong digit costs 1 life, and 3 mistakes end the game. Toggle Notes (N key) to pencil in candidates safely — direct row/column/box conflicts are blocked automatically."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Dicas, destaque e teclado inteligente"
                : "Hints, highlights & smart keypad"
            }
            visual={
              <div className="guide-duel-steps" aria-hidden="true">
                <span>{pt ? "Tecla N · Anotar" : "N key · Notes"}</span>
                <span data-mark="place">
                  {pt ? "Tecla H · Dica (máx. 3)" : "H key · Hint (max 3)"}
                </span>
                <span data-mark="right">
                  {pt
                    ? "Teclado mostra quantos faltam"
                    : "Keypad shows remaining count"}
                </span>
              </div>
            }
          >
            {pt
              ? "Selecionar um número ilumina todas as casas e anotações iguais. Cada Dica (até 3 por partida) resolve e trava a casa selecionada ou a casa vazia mais restrita."
              : "Selecting a number highlights all matching cells and notes. Each Hint (up to 3 per game) fills and locks your selected cell or the most constrained empty cell."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "São 6 dificuldades (Iniciante a Mestre) com progresso e menor tempo de vitória salvos por nível.",
                    "Vencer no Difícil ou superior sem erros nem dicas desbloqueia conquista especial.",
                  ]
                : [
                    "Choose from 6 difficulties (Beginner to Master), each saving its own progress and best win time.",
                    "Clearing Hard or higher with zero mistakes and zero hints unlocks an achievement.",
                  ]
            }
          />
        </div>
      );

    case "minesweeper":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Abra todas as casas seguras do campo sem detonar nenhuma mina. O seu primeiro clique — junto com as 8 casas ao redor dele — é sempre garantido sem minas."
              : "Uncover every safe square on the board without triggering a mine. Your very first click — along with all 8 surrounding cells — is always guaranteed safe."}
          </p>

          <GuideExample
            label={
              pt
                ? "Contagem das vizinhas e marcação com bandeira"
                : "Neighbor counts & flagging mines"
            }
            visual={
              <div className="guide-inline-row" aria-hidden="true">
                <div className="guide-mine-demo">
                  <span data-open="true">1</span>
                  <span data-open="true">2</span>
                  <span data-flag="true">⚑</span>
                  <span data-open="true">1</span>
                  <span data-flag="true">⚑</span>
                  <span />
                </div>
                <div className="guide-mini-list">
                  <span>
                    <b data-tone="accent">2</b>{" "}
                    {pt
                      ? "Exatamente 2 minas nas 8 casas vizinhas"
                      : "Exactly 2 mines in the 8 adjacent cells"}
                  </span>
                  <span>
                    <b data-tone="warn">⚑</b>{" "}
                    {pt
                      ? "Botão direito ou tecla F marca mina"
                      : "Right-click or press F to place a flag"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? "Casas marcadas com bandeira ficam protegidas contra cliques acidentais. No celular ou notebook, use o botão de bandeira ou a tecla F para alternar o modo marcação."
              : "Flagged cells are protected from accidental clicks. On touchscreens or trackpads, toggle Flag mode with the top button or the F key."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Abertura rápida (clique em número já completo)"
                : "Quick chord (click a satisfied number)"
            }
            visual={
              <div className="guide-duel-steps" aria-hidden="true">
                <span data-mark="place">
                  {pt ? "Casa [1] + 1 ⚑ vizinha" : "Cell [1] + 1 adjacent ⚑"}
                </span>
                <span>→</span>
                <span data-mark="right">
                  {pt
                    ? "Clique no [1] abre o resto!"
                    : "Click [1] to open remaining neighbors!"}
                </span>
              </div>
            }
          >
            {pt
              ? "Quando um número aberto já toca a quantidade exata de bandeiras que ele indica, clique nele para abrir todas as outras vizinhas fechadas de uma vez. Atenção: se a bandeira estiver errada, a mina real explode!"
              : "Once an open number touches as many flags as its value, click that number to auto-open all remaining closed neighbors. Careful: misplaced flags will detonate the real mine!"}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Três dificuldades: Fácil (9×9 · 10 minas), Normal (12×12 · 24 minas) e Difícil (16×16 · 40 minas), com menor tempo salvo em cada uma.",
                  ]
                : [
                    "Three board sizes: Easy (9×9 · 10 mines), Normal (12×12 · 24 mines) and Hard (16×16 · 40 mines), each tracking your best time.",
                  ]
            }
          />
        </div>
      );

    case "duel":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Escolha um companheiro liberado nas caixas para enfrentar monstros sorteados em turnos de RPG. Você arremessa um D20 3D para decidir cada ação e dados de dano ou cura quando acerta."
              : "Pick a companion unlocked from cases to battle random monsters in tabletop-RPG turns. Throw a 3D D20 to resolve every action, followed by damage or healing dice."}
          </p>

          <GuideExample
            label={
              pt ? "Como funciona a rolagem de ataque" : "How attack rolls work"
            }
            visual={
              <div className="guide-duel-steps" aria-hidden="true">
                <span data-mark="place">D20 (14) + ATQ (+4) = 18</span>
                <span>≥</span>
                <span>CA 13</span>
                <span>→</span>
                <span data-mark="right">
                  {pt ? "Rola dano (ex.: 1d8+2)" : "Roll damage (e.g. 1d8+2)"}
                </span>
              </div>
            }
          >
            {pt
              ? "Se D20 + seu bônus de ataque alcançar ou superar a Classe de Armadura (CA) do monstro, o golpe entra! Tirar 20 natural garante acerto crítico com o dobro de dados; tirar 1 natural falha sempre."
              : "Meet or beat the monster's Armor Class (AC) with D20 + Attack bonus to land a hit! A natural 20 scores a critical hit (double damage dice); a natural 1 always fumbles."}
          </GuideExample>

          <GuideExample
            label={pt ? "As 4 ações do seu turno" : "Your 4 turn actions"}
            visual={
              <div className="guide-rarity-compare" aria-hidden="true">
                <div className="guide-rarity-row">
                  <strong>{pt ? "Atacar" : "Attack"}</strong>
                  <span className="guide-badge" data-mark="neutral">
                    {pt
                      ? "Golpe padrão sem recarga"
                      : "Standard strike, no cooldown"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <strong>{pt ? "Defender" : "Defend"}</strong>
                  <span className="guide-badge" data-mark="place">
                    {pt
                      ? "1–9: +2 CA · 10–19: +5 CA e ½ dano · 20: bloqueio"
                      : "1–9: +2 AC · 10–19: +5 AC & ½ dmg · 20: full block"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <strong>{pt ? "Especial" : "Special"}</strong>
                  <span className="guide-badge" data-mark="lie">
                    {pt
                      ? "Poder único do pet (tem recarga)"
                      : "Unique pet skill (with cooldown)"}
                  </span>
                </div>
                <div className="guide-rarity-row">
                  <strong>{pt ? "Curar" : "Heal"}</strong>
                  <span className="guide-badge" data-mark="right">
                    {pt
                      ? "1 falha · 15–19: +50% · 20: 2× dados + 50%"
                      : "1 fails · 15–19: +50% · 20: 2× dice + 50%"}
                  </span>
                </div>
              </div>
            }
          >
            {pt
              ? "Cada companheiro tem vida, CA, dados e especial próprios (vantagem com 2×D20, golpes múltiplos, roubo de vida ou crítico expandido)."
              : "Every companion brings distinct HP, AC, dice and a signature special (advantage 2×D20, multi-hit, life drain or expanded crit range)."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Ainda não tem um companheiro? Abra caixas gratuitamente na aba Caixas até ganhar um pet.",
                    "Vitórias seguidas acumulam sequência; perder ou abandonar uma batalha iniciada zera a sequência atual (preservando o recorde).",
                  ]
                : [
                    "Need a companion first? Open free cases on the Cases page until you unlock a pet.",
                    "Consecutive wins build your streak; losing or abandoning an active fight resets the current streak while keeping your record.",
                  ]
            }
          />
        </div>
      );

    case "memory":
      return (
        <div className="game-guide">
          <p className="guide-lead">
            {pt
              ? "Observe a sequência dos sinais bruxos de The Witcher acendendo na arena e repita todos exatamente na mesma ordem. A cada rodada vencida, a sequência ganha +1 sinal ao final."
              : "Watch the sequence of Witcher signs light up on the board and repeat them in the exact same order. Every cleared round appends +1 new sign to the chain."}
          </p>

          <GuideExample
            label={
              pt
                ? "Sequência acumulativa a cada rodada"
                : "Growing sequence each round"
            }
            visual={
              <div className="guide-rarity-compare" aria-hidden="true">
                <div className="guide-rarity-row">
                  <small>{pt ? "Rodada 1" : "Round 1"}</small>
                  <span>1 · Yrden</span>
                </div>
                <div className="guide-rarity-row">
                  <small>{pt ? "Rodada 2" : "Round 2"}</small>
                  <span>1 · Yrden → 3 · Igni</span>
                </div>
                <div className="guide-rarity-row">
                  <small>{pt ? "Rodada 3" : "Round 3"}</small>
                  <span>1 · Yrden → 3 · Igni → 2 · Quen</span>
                </div>
              </div>
            }
          >
            {pt
              ? "Espere a demonstração terminar antes de responder. Ao acertar toda a cadeia, a rodada seguinte começa automaticamente após cerca de 2 segundos."
              : "Wait for the demonstration to finish, then input the full chain from the beginning. Clearing a round starts the next one automatically after ~2 seconds."}
          </GuideExample>

          <GuideExample
            label={
              pt
                ? "Os 5 sinais e atalhos numéricos (1–5)"
                : "The 5 signs & number shortcuts (1–5)"
            }
            visual={
              <div className="guide-memory-demo" aria-hidden="true">
                <span>1 · Yrden</span>
                <span>2 · Quen</span>
                <span>3 · Igni</span>
                <span>4 · Axii</span>
                <span>5 · Aard</span>
              </div>
            }
          >
            {pt
              ? "Clique/toque nos blocos ou pressione as teclas 1 a 5 do teclado. Fácil usa 3 sinais em ritmo lento; Normal usa os 5; Difícil usa os 5 em velocidade acelerada."
              : "Click/tap the pads or press keys 1–5 on your keyboard. Easy uses 3 signs at a slower pace; Normal uses all 5; Hard uses all 5 at fast speed."}
          </GuideExample>

          <GuideNotes
            items={
              pt
                ? [
                    "Um erro encerra a tentativa atual; clique em Tentar de novo para iniciar uma nova sequência e superar seu recorde da sessão.",
                  ]
                : [
                    "Any wrong press ends the current run — hit Try again to start a fresh sequence and beat your session best.",
                  ]
            }
          />
        </div>
      );
  }
}
