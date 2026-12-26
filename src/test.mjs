import assert from "node:assert/strict";
import {
  newSave,
  newRace,
  step,
  purchase,
  settle,
  places,
  cars,
  maps,
  routes,
  level,
} from "./drive.js";
function simulate(map, mode, skill = true, car = 0) {
  let g = newRace(map, mode, car);
  for (let frame = 0; frame < 120 * 105 && !g.over; frame++) {
    let v = g.v,
      x = g.l + g.side * 0.19,
      need = g.track.bend(g.s + v * 0.38) * v * v * 0.18,
      dir = (need - x * 2.2) / (0.309 * Math.max(1, v));
    let keys = {
      gas: true,
      nos: skill && g.boost > 12,
      right: skill && dir > 0.12,
      left: skill && dir < -0.12,
    };
    if (mode === 1 && skill)
      keys = {
        gas: true,
        hand: v > 18 && g.elapsed % 2.5 < 1.65,
        right: g.elapsed % 2 < 1,
        left: g.elapsed % 2 >= 1,
      };
    if (mode === 3 && !skill) keys = {};
    step(g, keys, 1 / 120);
    assert(Number.isFinite(g.v + g.s + g.l + g.yaw));
    assert(g.boost >= 0 && g.boost <= 100);
  }
  return g;
}
const player = newSave();
assert.equal(purchase(player, 2, 1, 2), false);
assert.equal(purchase(player, 0, 1, 2), true);
assert.equal(player.credits, 1000);
assert.equal(purchase(player, 0, 1, 0), true);
assert.equal(purchase(player, 0, 1, 2), true);
assert.equal(player.credits, 1000);
assert.equal(purchase(player, 0, 4, 2), true);
assert.equal(purchase(player, 0, 0, 1), false);
for (let rank = 1; rank <= 6; rank++) {
  let profile = newSave(),
    race = { mode: 0, over: true, rank, won: rank === 1, map: 0, elapsed: 46 };
  assert.equal(settle(profile, race).delta, places[rank - 1]);
  assert.equal(profile.wins, rank === 1 ? 1 : 0);
  assert.equal(settle(profile, race), null);
}
let empty = newSave();
empty.credits = 17;
assert.equal(settle(empty, { over: true, rank: 6, mode: 0 }).delta, -17);
assert.equal(empty.credits, 0);
for (let map = 0; map < 8; map++) {
  let race = simulate(map, 0),
    cp = simulate(map, 2),
    cops = simulate(map, 3);
  console.log(
    maps[map][0],
    "race",
    race.rank,
    "gates",
    cp.gate - 1,
    "escape",
    cops.won,
    Math.round(cops.elapsed) + "s",
  );
  assert(race.won);
  assert.equal(cp.gate, 6);
  assert(cp.won);
  assert(cops.elapsed > 8);
  let result = settle(player, race);
  if (map < 5) assert.equal(result.unlock, cars[map + 1][0]);
}
assert(level(player) > cars.length);
assert(simulate(0, 1).won);
assert(!simulate(0, 3, false).won);
assert(!simulate(1, 4).over);
assert(simulate(0, 0, false).rank > 3);
let g = newRace(0, 2, 0);
for (let i = 0; i < 4000; i++) step(g, {}, 1 / 120);
assert(g.over && !g.won);
console.log("Economy, garage, unlock, race and solo mode checks passed");
