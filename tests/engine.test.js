import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, resolveRound, nextRound, matchWinner, viewFor, pourLimits } from '../src/game/engine.js';
import { chooseAmount } from '../src/game/computer.js';
import { pouredAt, holdBounds } from '../src/game/pour.js';

const play = (s, a, b) => nextRound(resolveRound(s, a, b));

test('deducts once; ties score nothing but spend water', () => {
  const s = resolveRound(createMatch(), 100, 100);
  assert.deepEqual(s.players, [{ water: 900, score: 0 }, { water: 900, score: 0 }]);
  assert.equal(resolveRound(s, 100, 100), s);
});
test('ends as soon as someone reaches five; restart is clean', () => {
  let s = createMatch();
  for (let i = 0; i < 5; i++) s = play(s, 30, 20);
  assert.equal(s.status, 'over');
  assert.equal(matchWinner(s), 0);
  assert.equal(createMatch().players[0].water, 1000);
});
test('minimum, maximum and empty bottles', () => {
  assert.throws(() => resolveRound(createMatch(), 0, 20));
  assert.throws(() => resolveRound(createMatch(), 351, 20));
  assert.deepEqual(pourLimits(createMatch().config, 7), { min: 7, max: 7 });
  const s = play(createMatch({ startingWater: 30 }), 30, 15);
  assert.equal(s.status, 'choosing');
  const end = play(s, 0, 15);
  assert.equal(end.status, 'over');
  assert.equal(matchWinner(end), null);
});
test('pour depends on elapsed time and is bounded', () => {
  const c = createMatch().config;
  assert.equal(pouredAt(c.pourDelay + 1000, c, 1000), 150);
  assert.equal(pouredAt(99999, c, 1000), 350);
  assert.equal(pouredAt(holdBounds(c, 1000).shortest, c, 1000), 15);
});
test('computer stays legal over many matches', () => {
  for (let m = 0; m < 500; m++) {
    let s = createMatch();
    while (s.status !== 'over') s = play(s, chooseAmount(viewFor(s, 0)), chooseAmount(viewFor(s, 1)));
  }
});
