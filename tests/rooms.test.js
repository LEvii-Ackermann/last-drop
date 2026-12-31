import test from 'node:test';
import assert from 'node:assert/strict';
import { createRooms } from '../server/rooms.js';

function setup(t, rules = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let now = 100000;
  t.mock.method(Date, 'now', () => now);
  const rooms = createRooms({ rules: { pourDelay: 0, pourRate: 1000, ...rules } });
  const player = () => {
    const p = {
      log: [],
      send: (event, data) => p.log.push([event, data]),
      get state() { return p.log.findLast(([event]) => event === 'state')[1]; },
    };
    return p;
  };
  const a = player(), b = player();
  const { code, token: ta } = rooms.create('Ann', a.send);
  const tb = rooms.join(code, 'Bo', b.send).token;
  const context = (p) => ({ game: p.state.game, round: p.state.round });
  const pour = (token, p, duration) => {
    const data = context(p);
    const started = rooms.pourStart(token, data);
    if (started.error) return started;
    now += duration;
    return rooms.pourStop(token, data);
  };
  return {
    rooms, a, b, ta, tb, code, pour, context,
    advance: (ms) => { now += ms; t.mock.timers.tick(ms); },
  };
}

test('multiple server-timed pours accumulate and submission is explicit', (t) => {
  const { rooms, a, b, ta, tb, code, pour, context, advance } = setup(t, { startingWater: 400, targetScore: 2 });
  assert.ok(rooms.join(code, 'Cy', () => {}).error);
  assert.ok(rooms.join('NOPE00', 'Cy', () => {}).error);
  assert.ok(rooms.create('x'.repeat(17), () => {}).error);
  assert.ok(rooms.start(tb).error);
  rooms.start(ta);

  const seen = b.log.length;
  assert.deepEqual(rooms.pourStart(ta, context(a)), {});
  assert.ok(rooms.pourStart(ta, context(a)).error);
  assert.ok(rooms.submit(ta, context(a)).error);
  advance(40);
  assert.deepEqual(rooms.pourStop(ta, context(a)), { amount: 40 });
  assert.deepEqual(pour(ta, a, 60), { amount: 60 });
  assert.equal(a.state.pour, 100);
  assert.equal(a.state.water, 300);
  assert.equal(b.log.length, seen);
  assert.equal('opponentWater' in a.state, false);
  assert.equal(b.state.pour, 0);
  assert.deepEqual(rooms.submit(ta, context(a)), {});
  assert.equal(a.state.submitted, true);
  assert.equal(b.state.submitted, false);
  assert.equal(b.state.pour, 0);
  assert.ok(rooms.pourStart(ta, context(a)).error);
  assert.ok(rooms.submit(ta, context(a)).error);

  assert.deepEqual(pour(tb, b, 80), { amount: 80 });
  rooms.submit(tb, context(b));
  assert.equal(a.state.phase, 'round-result');
  assert.deepEqual(a.state.last.pours, [100, 80]);
  assert.deepEqual(b.state.last.pours, [80, 100]);
  assert.deepEqual([a.state.water, b.state.water], [300, 320]);
  advance(60000);
  assert.equal(a.state.phase, 'round-result');
  assert.deepEqual(a.state.last.pours, [100, 80]);

  assert.deepEqual(rooms.nextRound(ta, context(a)), {});
  assert.deepEqual(rooms.nextRound(ta, context(a)), {});
  assert.deepEqual(a.state.ready, [true, false]);
  assert.equal(a.state.phase, 'round-result');
  assert.deepEqual(rooms.nextRound(tb, context(b)), {});
  assert.equal(a.state.phase, 'playing');
  assert.equal(a.state.round, 2);
  assert.deepEqual(a.state.ready, [false, false]);
  assert.ok(rooms.nextRound(tb, { game: 1, round: 1 }).error);
});

test('server enforces minimum and full-glass capacity while conserving water', (t) => {
  const { rooms, a, b, ta, tb, pour, context } = setup(t, { startingWater: 30, glassCapacity: 20 });
  rooms.start(ta);
  assert.ok(pour(ta, a, 10));
  assert.equal(a.state.pour, 10);
  assert.ok(rooms.submit(ta, context(a)).error);
  assert.deepEqual(pour(ta, a, 5), { amount: 5 });
  assert.deepEqual(rooms.submit(ta, context(a)), {});
  assert.deepEqual(pour(tb, b, 20), { amount: 20 });
  assert.ok(rooms.pourStart(tb, context(b)).error);
  rooms.submit(tb, context(b));
  assert.equal(a.state.phase, 'round-result');
  assert.deepEqual(a.state.last.pours, [15, 20]);
  assert.deepEqual([a.state.water, b.state.water], [15, 10]);

});

test('an almost empty bottle may be poured completely and submitted', (t) => {
  const { rooms, a, ta, pour, context } = setup(t, { startingWater: 10, glassCapacity: 20 });
  rooms.start(ta);
  assert.deepEqual(pour(ta, a, 10), { amount: 10 });
  assert.deepEqual(rooms.submit(ta, context(a)), {});
  assert.equal(a.state.water, 0);
});

test('simultaneous submissions resolve once and preserve both totals', async (t) => {
  const { rooms, a, b, ta, tb, pour, context } = setup(t, { startingWater: 600 });
  rooms.start(ta);
  pour(ta, a, 75);
  pour(tb, b, 75);
  const results = await Promise.all([
    Promise.resolve().then(() => rooms.submit(ta, context(a))),
    Promise.resolve().then(() => rooms.submit(tb, context(b))),
  ]);
  assert.deepEqual(results, [{}, {}]);
  assert.equal(a.state.phase, 'round-result');
  assert.deepEqual(a.state.last.pours, [75, 75]);
  assert.deepEqual(a.state.scores, [0, 0]);
  assert.deepEqual([a.state.water, b.state.water], [525, 525]);
});

test('invalid and stale actions, result-phase reconnect, readiness, finish and rematch', (t) => {
  const { rooms, a, b, ta, tb, pour, context, advance } = setup(t, { startingWater: 500, targetScore: 1 });
  assert.ok(rooms.pourStart(ta, null).error);
  assert.ok(rooms.pourStart(ta, { game: 1, round: 1.5 }).error);
  assert.ok(rooms.pourStart(ta, { game: 1, round: 1, amount: 350 }).error);
  rooms.start(ta);
  assert.ok(rooms.pourStart(ta, { game: 0, round: 1 }).error);
  assert.deepEqual(pour(ta, a, 100), { amount: 100 });
  assert.deepEqual(pour(tb, b, 50), { amount: 50 });
  rooms.submit(ta, context(a));
  rooms.submit(tb, context(b));
  assert.equal(a.state.phase, 'match-finished');
  assert.deepEqual(a.state.last.pours, [100, 50]);

  rooms.drop(tb, b.send);
  assert.deepEqual(rooms.nextRound(ta, context(a)).error, 'That round is not awaiting confirmation.');
  const resumed = rooms.resume(tb, b.send);
  assert.equal(resumed.token, tb);
  assert.equal(b.state.phase, 'match-finished');
  assert.ok(rooms.rematch(ta));
  assert.deepEqual(rooms.rematch(tb), {});
  assert.equal(a.state.phase, 'playing');
  assert.deepEqual(a.state.scores, [0, 0]);
  assert.deepEqual([a.state.water, b.state.water], [500, 500]);
  advance(1000);
});

test('readiness survives reconnection during a non-final result', (t) => {
  const { rooms, a, b, ta, tb, pour, context } = setup(t, { targetScore: 5 });
  rooms.start(ta);
  pour(ta, a, 50);
  pour(tb, b, 25);
  rooms.submit(ta, context(a));
  rooms.submit(tb, context(b));
  assert.equal(a.state.phase, 'round-result');

  rooms.drop(tb, b.send);
  rooms.nextRound(ta, context(a));
  rooms.resume(tb, b.send);
  assert.equal(b.state.phase, 'round-result');
  assert.deepEqual(b.state.ready, [false, true]);
  rooms.nextRound(tb, context(b));
  assert.equal(a.state.phase, 'playing');
  assert.equal(a.state.round, 2);
});

test('disconnect settles the active pour and expires the room cleanly', (t) => {
  const { rooms, a, b, ta, tb, context, advance } = setup(t);
  rooms.start(ta);
  rooms.pourStart(tb, context(b));
  advance(25);
  rooms.drop(tb, b.send);
  assert.equal(rooms.size(), 1);
  rooms.resume(tb, b.send);
  assert.equal(b.state.pour, 25);
  rooms.drop(tb, b.send);
  advance(30000);
  assert.equal(rooms.size(), 0);
  assert.equal(a.log.at(-1)[0], 'closed');
  assert.ok(rooms.resume(ta, a.send).error);
});

test('intentional lobby leave is idempotent and cancels that player’s recovery timer', (t) => {
  const { rooms, a, b, ta, tb, advance } = setup(t);
  rooms.drop(tb, b.send);
  rooms.leave(tb);
  rooms.leave(tb);

  assert.equal(rooms.size(), 1);
  assert.equal(a.state.players.length, 1);
  assert.ok(rooms.resume(tb, b.send).error);
  advance(30000);
  assert.equal(rooms.size(), 1);

  rooms.leave(ta);
  assert.equal(rooms.size(), 0);
  assert.ok(rooms.resume(ta, a.send).error);
});

test('a solo host leave immediately deletes its empty room and session', () => {
  const rooms = createRooms();
  const solo = rooms.create('Solo', () => {});

  rooms.leave(solo.token);
  rooms.leave(solo.token);

  assert.equal(rooms.size(), 0);
  assert.ok(rooms.resume(solo.token, () => {}).error);
});

test('leaving a match closes the room and notifies the remaining player', (t) => {
  const { rooms, a, ta, tb } = setup(t);
  rooms.start(ta);
  rooms.leave(tb);
  rooms.leave(tb);

  assert.equal(rooms.size(), 0);
  assert.deepEqual(a.log.at(-1), ['closed', 'Your opponent left the room.']);
  assert.ok(rooms.resume(ta, a.send).error);
});

test('a replaced socket cannot act or leave with a still-valid session token', (t) => {
  const { rooms, b, ta, tb, context } = setup(t);
  rooms.start(ta);
  const replacementSend = () => {};
  const replacedSend = b.send;
  rooms.resume(tb, replacementSend);
  assert.ok(b.log.some(([event]) => event === 'replaced'));
  assert.ok(rooms.pourStart(tb, context(b), replacedSend).error);
  assert.deepEqual(rooms.leave(tb, replacedSend), {});
  assert.equal(rooms.size(), 1);
  assert.deepEqual(rooms.pourStart(tb, context(b), replacementSend), {});
  assert.deepEqual(rooms.leave(tb, replacementSend), {});
  assert.equal(rooms.size(), 0);
});

test('active room limits and explicit shutdown clean up sessions and timers', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const rooms = createRooms({ maxRooms: 1 });
  const messages = [];
  const send = (event, data) => messages.push([event, data]);
  const first = rooms.create('Ann', send);
  assert.equal(rooms.size(), 1);
  assert.ok(rooms.create('Bo', () => {}).error);

  rooms.closeAll();
  assert.equal(rooms.size(), 0);
  assert.deepEqual(messages.at(-1), ['closed', 'The server restarted. Please create a new room.']);
  assert.ok(rooms.resume(first.token, send).error);
});

test('voice signaling validates shape and only relays within the room', (t) => {
  const { rooms, a, b, ta } = setup(t);
  assert.deepEqual(rooms.signal(ta, { hello: true }), {});
  assert.deepEqual(b.log.at(-1), ['signal', { hello: true }]);
  const candidate = { id: 'peer-id', candidate: { candidate: 'candidate:123', sdpMid: null, sdpMLineIndex: null, usernameFragment: null } };
  assert.deepEqual(rooms.signal(ta, candidate), {});
  assert.deepEqual(b.log.at(-1), ['signal', candidate]);
  assert.ok(rooms.signal(ta, { hello: 'yes' }).error);
  assert.ok(rooms.signal(ta, { description: { type: 'offer', sdp: 'x'.repeat(13000) } }).error);
  assert.ok(rooms.signal(ta, { other: true }).error);
});
