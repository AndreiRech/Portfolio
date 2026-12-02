import assert from "node:assert/strict";
import test from "node:test";
import { REWARDS } from "../../../collectibles/data/collectibles.ts";
import {
  RELICS,
  drawExpeditionReward,
  expeditionAt,
  expeditionChest,
  motionProfile,
  newlyUnlockedRelics,
  nextRelic,
  totalExpeditionSeconds,
  unlockedRelics,
} from "./expedition.ts";

test("each rarity band maps to a distinct motion tier with escalating drama", () => {
  const chip = motionProfile(2);
  const dig = motionProfile(5);
  const drill = motionProfile(8);
  const meteor = motionProfile(10);
  assert.deepEqual(
    [chip.tier, dig.tier, drill.tier, meteor.tier],
    ["chip", "dig", "drill", "meteor"],
  );
  assert.ok(chip.tremor < dig.tremor);
  assert.ok(dig.tremor < drill.tremor);
  assert.ok(drill.tremor < meteor.tremor);
  assert.ok(totalExpeditionSeconds(2) < totalExpeditionSeconds(10));
});

test("expeditionAt advances monotonically through charge, dive, settle and done", () => {
  const from = 8;
  const to = 18;
  const profile = motionProfile(10);
  const charge = expeditionAt(0.2, from, to);
  assert.equal(charge.phase, "charge");
  assert.equal(charge.depth, from);
  assert.equal(charge.shownPoints, 0);
  assert.equal(charge.done, false);

  const mid = expeditionAt(
    profile.chargeSeconds + profile.diveSeconds * 0.5,
    from,
    to,
  );
  assert.equal(mid.phase, "dive");
  assert.ok(mid.depth > from && mid.depth < to);
  assert.ok(mid.shownPoints > 0 && mid.shownPoints <= 10);

  const settle = expeditionAt(
    profile.chargeSeconds + profile.diveSeconds + 0.1,
    from,
    to,
  );
  assert.equal(settle.phase, "settle");
  assert.equal(settle.depth, to);
  assert.equal(settle.shownPoints, 10);
  assert.ok(settle.shake > 0);

  const done = expeditionAt(totalExpeditionSeconds(10) + 1, from, to);
  assert.equal(done.phase, "done");
  assert.equal(done.depth, to);
  assert.equal(done.done, true);
  assert.equal(done.shake, 0);
  assert.equal(done.charOffsetY, 0);
  assert.equal(done.scaleX, 1);
  assert.equal(done.scaleY, 1);

  // Anticipation jump lifts character above resting position late in charge
  const leap = expeditionAt(profile.chargeSeconds * 0.8, from, to);
  assert.ok(leap.charOffsetY < 0);
  // High-speed dive lags character downward and stretches vertically
  assert.ok(mid.charOffsetY > 0);
  assert.ok(mid.scaleY > 1);
});

test("relics unlock at milestone floors and report newly crossed thresholds", () => {
  assert.equal(unlockedRelics(0).length, 0);
  assert.deepEqual(
    unlockedRelics(24).map((r) => r.id),
    ["lantern", "bone-key", "prism"],
  );
  assert.deepEqual(
    newlyUnlockedRelics(8, 21).map((r) => r.id),
    ["bone-key", "prism"],
  );
  assert.equal(nextRelic(24)?.id, "magma-core");
  assert.equal(nextRelic(50), null);
  assert.equal(unlockedRelics(50).length, RELICS.length);
});

test("expedition chest scales with floor and draws a valid deterministic collectible", () => {
  assert.equal(expeditionChest(0), null);
  assert.equal(expeditionChest(5)?.id, "stone");
  assert.equal(expeditionChest(18)?.id, "bronze");
  assert.equal(expeditionChest(28)?.id, "crystal");
  assert.equal(expeditionChest(38)?.id, "dragon");
  assert.equal(expeditionChest(48)?.id, "legendary");

  assert.equal(drawExpeditionReward(0, 80), null);
  const first = drawExpeditionReward(46, 80);
  const again = drawExpeditionReward(46, 80);
  assert.ok(first);
  assert.equal(first.id, again?.id);
  assert.ok(REWARDS.some((item) => item.id === first.id));
  const allowed = new Set(["classified", "covert", "special"]);
  assert.ok(allowed.has(first.rarity));
});
