import { mergeAnswers } from "./expand.ts";
import { ANIMAL_LETTERS } from "./culture.ts";
import type { Answer, Theme } from "../model/rarity.ts";

/**
 * Older banks were scored 1–10. They are stretched to 1–29 here so a theme
 * keeps its relative order; only one answer per theme, the most improbable,
 * reaches 30. Newer banks are written directly on the 1–30 scale.
 */
const LEGACY_SCALE = [0, 1, 4, 7, 10, 13, 17, 20, 23, 26, 29] as const;

/** Every answer of the first theme is also valid in the second, broader one. */
const NESTED: readonly (readonly [narrow: string, broad: string])[] = [
  ["Jogos FPS", "Jogos de videogame"],
  ["Jogos RPG", "Jogos de videogame"],
  ["Jogos de Pokémon", "Jogos de videogame"],
  ["Jogos de Nintendo", "Jogos de videogame"],
  ["Jogos de PlayStation", "Jogos de videogame"],
  ["Jogos de Xbox", "Jogos de videogame"],
  ["Filmes da Pixar", "Filmes de animação"],
  ["Filmes de animação", "Filmes"],
  ["Filmes premiados pelo Oscar", "Filmes"],
  ["Animes", "Séries"],
  ["Esportes olímpicos", "Esportes"],
  ["Animais da Amazônia", "Animais"],
  ...ANIMAL_LETTERS.map(
    (letter) => [`Animais que começam com ${letter}`, "Animais"] as const,
  ),
];

/** The rarest answer: highest score, then the longest and last by name. */
const rarer = (a: Answer, b: Answer) =>
  a.points - b.points ||
  a.name.length - b.name.length ||
  b.name.localeCompare(a.name, "pt-BR");

export function rescaleThemes(
  legacy: Theme[],
  additions: readonly Theme[],
): Theme[] {
  for (const theme of legacy)
    for (const answer of theme.answers)
      answer.points = LEGACY_SCALE[Math.min(10, Math.max(1, answer.points))];
  const byName = new Map(legacy.map((theme) => [theme.name, theme]));
  for (const addition of additions) {
    let target = byName.get(addition.name);
    if (!target) {
      target = { name: addition.name, answers: [] };
      legacy.push(target);
      byName.set(target.name, target);
    }
    mergeAnswers(
      target,
      addition.answers.map((answer) => ({
        ...answer,
        keys: [...answer.keys],
      })),
    );
  }
  for (const [narrow, broad] of NESTED) {
    const from = byName.get(narrow);
    const to = byName.get(broad);
    if (from && to)
      mergeAnswers(
        to,
        from.answers.map((answer) => ({ ...answer, keys: [...answer.keys] })),
      );
  }
  for (const theme of legacy) {
    for (const answer of theme.answers)
      answer.points = Math.min(29, Math.max(1, answer.points));
    const top = theme.answers.reduce((best, answer) =>
      rarer(answer, best) > 0 ? answer : best,
    );
    top.points = 30;
  }
  return legacy;
}
