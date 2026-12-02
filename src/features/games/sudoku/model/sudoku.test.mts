import assert from "node:assert/strict";
import test from "node:test";
import {
  LEVELS,
  buildSudoku,
  conflicts,
  countSolutions,
  isComplete,
  parseSudokuDay,
  emptySudokuDay,
} from "./sudoku.ts";

test("each day's puzzles have one solution that agrees with every clue", () => {
  for (const level of LEVELS)
    for (let day = 1; day <= 5; day++) {
      const { puzzle, solution } = buildSudoku(day, level);
      assert.equal(countSolutions(puzzle), 1, `${level} day ${day}`);
      assert.equal(conflicts(solution).size, 0);
      puzzle.forEach(
        (digit, index) => digit && assert.equal(digit, solution[index]),
      );
    }
  const easy = buildSudoku(1, "easy").puzzle.filter(Boolean).length;
  const hard = buildSudoku(1, "hard").puzzle.filter(Boolean).length;
  assert.ok(easy > hard);
});

test("conflicts flag repeated digits in a row, column or box", () => {
  const grid = Array(81).fill(0);
  grid[0] = 5;
  grid[8] = 5;
  grid[40] = 3;
  assert.deepEqual(
    [...conflicts(grid)].sort((a, b) => a - b),
    [0, 8],
  );
  const { solution } = buildSudoku(2, "normal");
  assert.ok(isComplete(solution, solution));
});

test("saved progress needs all core difficulties and migrates legacy 3-level saves", () => {
  const full = emptySudokuDay();
  assert.deepEqual(parseSudokuDay(full), full);
  assert.equal(parseSudokuDay({ easy: full.easy }), null);
  const legacy = { easy: full.easy, normal: full.normal, hard: full.hard };
  assert.deepEqual(parseSudokuDay(legacy), full);
  assert.equal(parseSudokuDay({ ...legacy, expert: "invalid" }), null);
});

test("each mode has three lives, notes are free, and the third mistake ends play", async () => {
  const { enterDigit, takeHint, sudokuOver, sudokuGrid } =
    await import("./sudoku.ts");
  const sudoku = buildSudoku(30, "normal");
  const day = emptySudokuDay();
  const index = sudoku.puzzle.findIndex((n) => !n);
  const wrong = (sudoku.solution[index] % 9) + 1;
  let state = enterDigit(sudoku, day.normal, index, wrong, true);
  assert.equal(state.mistakes, 0);
  state = enterDigit(sudoku, state, index, wrong);
  assert.equal(state.mistakes, 1);
  state = enterDigit(sudoku, state, index, 0);
  assert.equal(state.mistakes, 1);
  state = enterDigit(sudoku, state, index, wrong);
  state = enterDigit(sudoku, state, index, 0);
  state = enterDigit(sudoku, state, index, wrong);
  assert.equal(state.mistakes, 3);
  assert.ok(sudokuOver(sudoku, state));
  assert.equal(enterDigit(sudoku, state, index, sudoku.solution[index]), state);
  assert.equal(takeHint(sudoku, state, index), state);
  assert.equal(day.easy.mistakes, 0);
  assert.equal(day.hard.mistakes, 0);
  assert.ok(!isComplete(sudokuGrid(sudoku, state), sudoku.solution));
  assert.deepEqual(parseSudokuDay({ ...day, normal: state })?.normal, state);
});

test("hints fill and protect a correct cell, stop at three, and survive reloading", async () => {
  const { enterDigit, takeHint, sudokuGrid } = await import("./sudoku.ts");
  const sudoku = buildSudoku(30, "hard");
  const day = emptySudokuDay();
  const index = sudoku.puzzle.findIndex((n) => !n);
  let state = takeHint(sudoku, day.hard, index);
  assert.equal(state.entries[index], sudoku.solution[index]);
  assert.equal(state.hints.length, 1);
  assert.equal(enterDigit(sudoku, state, index, 0), state);
  state = takeHint(sudoku, state, index); // Already correct: choose another cell.
  state = takeHint(sudoku, state, null);
  assert.equal(state.hints.length, 3);
  assert.equal(takeHint(sudoku, state, null), state);
  assert.equal(state.mistakes, 0);
  assert.deepEqual(parseSudokuDay({ ...day, hard: state })?.hard, state);
  assert.equal(sudokuGrid(sudoku, state)[index], sudoku.solution[index]);
  assert.equal(day.easy.hints.length, 0);
  assert.equal(day.normal.hints.length, 0);
  assert.equal(
    parseSudokuDay({ ...day, hard: { ...state, hints: [0, 0] } }),
    null,
  );
  assert.equal(
    parseSudokuDay({ ...day, hard: { ...state, mistakes: 4 } }),
    null,
  );
});

test("Sudoku preserves timing per level and accepts older progress without inventing a completion time", () => {
  const boards = emptySudokuDay();
  boards.normal.clock = { startedAt: 1000, finishedAt: 10000 };
  assert.deepEqual(parseSudokuDay(JSON.parse(JSON.stringify(boards))), boards);
  assert.equal(boards.easy.clock?.startedAt, null);
  const legacy = { ...boards.normal, clock: undefined };
  legacy.entries[0] = 2;
  assert.equal(
    parseSudokuDay({ ...boards, normal: legacy })?.normal.clock,
    null,
  );
  assert.equal(
    parseSudokuDay({
      ...boards,
      normal: { ...legacy, clock: { startedAt: 20, finishedAt: 10 } },
    }),
    null,
  );
});

test("all six difficulties exist in ascending difficulty and generate unique puzzles quickly", () => {
  assert.deepEqual(
    [...LEVELS],
    ["beginner", "easy", "normal", "hard", "expert", "master"],
  );
  const start = performance.now();
  const counts = LEVELS.map(
    (level) => buildSudoku(7, level).puzzle.filter(Boolean).length,
  );
  assert.ok(counts[0] > counts[1], "beginner should have more clues than easy");
  assert.ok(counts[1] > counts[2], "easy should have more clues than normal");
  assert.ok(counts[2] > counts[3], "normal should have more clues than hard");
  assert.ok(counts[3] > counts[4], "hard should have more clues than expert");
  assert.ok(
    counts[4] >= counts[5],
    "expert should have at least as many clues as master",
  );
  assert.ok(
    performance.now() - start < 2500,
    "generating all six levels should remain fast",
  );
});

test("remainingDigits counts only given and correctly placed digits", async () => {
  const { remainingDigits, enterDigit } = await import("./sudoku.ts");
  const sudoku = buildSudoku(12, "normal");
  const initial = emptySudokuDay().normal;
  const counts = remainingDigits(sudoku, initial);
  const totalMissing = Object.values(counts).reduce((sum, n) => sum + n, 0);
  assert.equal(
    totalMissing,
    sudoku.puzzle.filter((digit) => digit === 0).length,
  );
  const emptyIndex = sudoku.puzzle.findIndex((digit) => digit === 0);
  const right = sudoku.solution[emptyIndex];
  const wrong = (right % 9) + 1;

  // A wrong entry does not reduce remaining count.
  const afterWrong = enterDigit(sudoku, initial, emptyIndex, wrong);
  assert.equal(remainingDigits(sudoku, afterWrong)[wrong], counts[wrong]);
  assert.equal(remainingDigits(sudoku, afterWrong)[right], counts[right]);

  // A correct entry reduces remaining count by 1.
  const afterRight = enterDigit(sudoku, initial, emptyIndex, right);
  assert.equal(remainingDigits(sudoku, afterRight)[right], counts[right] - 1);

  // Revealed boards have 0 remaining for every digit.
  const revealedCounts = remainingDigits(sudoku, {
    ...initial,
    revealed: true,
  });
  for (let d = 1; d <= 9; d++) assert.equal(revealedCounts[d], 0);
});

test("notes cannot be added when the digit already appears in the same row, column or box", async () => {
  const { canAddNote, conflictingPeers, enterDigit, hasNote } =
    await import("./sudoku.ts");
  const sudoku = buildSudoku(15, "easy");
  const state = emptySudokuDay().easy;
  // Build a controlled grid with an empty cell at (0, 0) and distinct conflicts:
  // row conflict at (0, 5) = 1, column conflict at (5, 0) = 2, box conflict at (1, 1) = 3.
  const controlledGrid = Array(81).fill(0);
  controlledGrid[5] = 1; // same row as 0
  controlledGrid[45] = 2; // same column as 0
  controlledGrid[10] = 3; // same 3x3 box as 0 (different row & col)

  assert.deepEqual(conflictingPeers(controlledGrid, 0, 1), [5]);
  assert.deepEqual(conflictingPeers(controlledGrid, 0, 2), [45]);
  assert.deepEqual(conflictingPeers(controlledGrid, 0, 3), [10]);
  assert.equal(canAddNote(controlledGrid, 0, 1), false);
  assert.equal(canAddNote(controlledGrid, 0, 2), false);
  assert.equal(canAddNote(controlledGrid, 0, 3), false);
  assert.equal(canAddNote(controlledGrid, 0, 4), true);

  const synthetic = { puzzle: controlledGrid, solution: sudoku.solution };
  for (const blocked of [1, 2, 3]) {
    const attempted = enterDigit(synthetic, state, 0, blocked, true);
    assert.equal(attempted, state);
    assert.equal(attempted.mistakes, 0);
  }

  // Adding a valid note works, and toggling it off works cleanly.
  const noted = enterDigit(synthetic, state, 0, 4, true);
  assert.equal(hasNote(noted, 0, 4), true);
  const cleared = enterDigit(synthetic, noted, 0, 4, true);
  assert.equal(hasNote(cleared, 0, 4), false);
});

test("takeHint prefers a selected cell or the most constrained empty cell when none is selected", async () => {
  const { hintCell, takeHint, sudokuGrid } = await import("./sudoku.ts");
  // Construct a puzzle where cell 0 has 2 candidates and cell 1 is a naked single (1 candidate).
  const sudoku = buildSudoku(19, "beginner");
  const state = emptySudokuDay().beginner;
  // Find an empty cell with the minimum number of candidates.
  const grid = sudokuGrid(sudoku, state);
  const picked = hintCell(sudoku, state, null);
  assert.ok(picked >= 0 && picked < 81);
  assert.equal(grid[picked], 0);

  const candidateCount = (idx: number) => {
    const row = Math.floor(idx / 9);
    const col = idx % 9;
    const boxR = Math.floor(row / 3) * 3;
    const boxC = Math.floor(col / 3) * 3;
    const taken = new Set<number>();
    for (let i = 0; i < 81; i++) {
      if (
        grid[i] &&
        (Math.floor(i / 9) === row ||
          i % 9 === col ||
          (Math.floor(i / 9) >= boxR &&
            Math.floor(i / 9) < boxR + 3 &&
            i % 9 >= boxC &&
            i % 9 < boxC + 3))
      )
        taken.add(grid[i]);
    }
    return 9 - taken.size;
  };
  const minCandidates = Math.min(
    ...grid.flatMap((v, idx) => (v === 0 ? [candidateCount(idx)] : [])),
  );
  assert.equal(candidateCount(picked), minCandidates);

  const afterHint = takeHint(sudoku, state, null);
  assert.equal(afterHint.hints.at(-1), picked);
  assert.equal(afterHint.entries[picked], sudoku.solution[picked]);
});
