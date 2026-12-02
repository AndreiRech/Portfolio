import assert from "node:assert/strict";
import test from "node:test";
import {
  CATALOG_ENTRIES,
  GAME_ACTIVITIES,
  adjacentEntries,
  entriesInSection,
  entryDailyStatus,
  findCatalogEntry,
  matchesCatalogQuery,
  nextDailyEntry,
} from "./catalog.ts";

test("every game activity, cases and inventory appear in the catalog", () => {
  const pages = new Set(CATALOG_ENTRIES.map((entry) => entry.page));
  for (const activity of GAME_ACTIVITIES) {
    assert.ok(pages.has(activity), `missing activity ${activity}`);
  }
  assert.ok(pages.has("cases"));
  assert.ok(pages.has("inventory"));
});

test("findCatalogEntry distinguishes daily and free-play modes", () => {
  assert.equal(findCatalogEntry("songs", "daily").id, "songs-daily");
  assert.equal(findCatalogEntry("songs", "daily").section, "daily");
  assert.equal(findCatalogEntry("songs").id, "songs");
  assert.equal(findCatalogEntry("songs").section, "arcade");
  assert.equal(
    findCatalogEntry("higher-lower", "daily").id,
    "higher-lower-daily",
  );
  assert.equal(findCatalogEntry("termo", "quarteto").id, "termo");
});

test("adjacentEntries traverses games and crosses category boundaries cleanly", () => {
  const daily = entriesInSection("daily");
  const arcade = entriesInSection("arcade");
  const collection = entriesInSection("collection");

  const firstDaily = adjacentEntries(daily[0].page, daily[0].mode);
  assert.equal(firstDaily.prev.id, collection.at(-1)!.id);
  assert.equal(firstDaily.next.id, daily[1].id);

  const lastDaily = adjacentEntries(daily.at(-1)!.page, daily.at(-1)!.mode);
  assert.equal(lastDaily.next.id, arcade[0].id);

  const lastArcade = adjacentEntries(arcade.at(-1)!.page, arcade.at(-1)!.mode);
  assert.equal(lastArcade.next.id, collection[0].id);

  const lastCollection = adjacentEntries(
    collection.at(-1)!.page,
    collection.at(-1)!.mode,
  );
  assert.equal(lastCollection.next.id, daily[0].id);
});

test("matchesCatalogQuery folds accents and case", () => {
  assert.equal(matchesCatalogQuery("musicas", ["Músicas"]), true);
  assert.equal(matchesCatalogQuery("CRUZADA", ["Palavra cruzada"]), true);
  assert.equal(matchesCatalogQuery("quarteto", ["Termo", "Quarteto"]), true);
  assert.equal(
    matchesCatalogQuery("xadrez", ["Sudoku", "Campo minado"]),
    false,
  );
  assert.equal(matchesCatalogQuery("   ", ["Qualquer"]), true);
});

test("entryDailyStatus checks today's history and prefers a win across modes", () => {
  const termo = findCatalogEntry("termo");
  const rarity = findCatalogEntry("rarity");
  const history = [
    { date: "2026-12-01", game: "termo" as const, outcome: "lost" as const },
    {
      date: "2026-12-01",
      game: "termo-dueto" as const,
      outcome: "won" as const,
    },
    { date: "2026-11-30", game: "rarity" as const, outcome: "won" as const },
  ];
  assert.equal(entryDailyStatus(termo, history, "2026-12-01"), "won");
  assert.equal(entryDailyStatus(rarity, history, "2026-12-01"), null);
  assert.equal(entryDailyStatus(rarity, history, "2026-11-30"), "won");
  assert.equal(nextDailyEntry(history, "2026-12-01", "pt").id, "conexo");
  assert.equal(nextDailyEntry(history, "2026-12-01", "en").id, "color");
});
