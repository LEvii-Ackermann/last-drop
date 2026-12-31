// Room and match state. Transport-free: each player has a send(event, data) sink.
import { randomInt, randomUUID } from 'node:crypto';
import { createMatch, resolveRound, nextRound, matchWinner, isMatchOver } from '../src/game/engine.js';
import { pouredAt } from '../src/game/pour.js';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const fail = (error) => ({ error });
const cleanName = (n) => (typeof n === 'string' && n.trim().length >= 1 && n.trim().length <= 16 ? n.trim() : null);
const validAction = (data, game, round) => data && !Array.isArray(data) && Object.keys(data).length === 2
  && Number.isSafeInteger(data.game) && data.game === game
  && Number.isSafeInteger(data.round) && data.round === round;

export function createRooms({ rules = {}, graceMs = 30000, iceServers = [], getIceServers, maxRooms = 500 } = {}) {
  const rooms = new Map(), sessions = new Map();

  const view = (room, seat) => {
    const m = room.match, other = 1 - seat;
    const resultPhase = m?.status === 'revealed' || m?.status === 'over';
    const pours = resultPhase ? m.last?.pours : null;
    const winner = resultPhase ? m.last?.winner : null;
    const score = (index) => m?.players[index].score;
    const phase = !m ? 'lobby' : m.status === 'choosing' ? 'playing' : m.status === 'revealed' ? 'round-result' : 'match-finished';
    return {
      code: room.code, seat, game: room.game, config: room.config,
      iceServers: getIceServers ? getIceServers() : iceServers,
      players: room.players.map((p) => ({ name: p.name, connected: p.connected })),
      phase, paused: room.players.some((p) => !p.connected),
      round: m?.round,
      water: m ? m.players[seat].water - (m.status === 'choosing' ? room.pours[seat] : 0) : undefined,
      pour: m?.status === 'choosing' ? room.pours[seat] : null,
      pouring: m?.status === 'choosing' && room.activePour[seat] !== null,
      submitted: m?.status === 'choosing' ? room.submitted[seat] : false,
      scores: m && [score(seat), score(other)],
      last: pours && { pours: [pours[seat], pours[other]], winner: winner === null ? null : winner === seat ? 0 : 1 },
      result: phase === 'match-finished' ? (matchWinner(m) === null ? 'Draw' : matchWinner(m) === seat ? 'You win' : 'You lose') : null,
      ready: [room.ready.has(seat), room.ready.has(other)],
      rematch: [room.rematch.has(seat), room.rematch.has(other)],
    };
  };
  const sync = (room) => room.players.forEach((p, i) => p.send('state', view(room, i)));
  const paused = (room) => room.players.some((p) => !p.connected);
  const matchingRound = (f, data) => validAction(data, f.room.game, f.room.match?.round);

  function beginRound(room) {
    room.pours = [0, 0];
    room.submitted = [false, false];
    room.activePour = [null, null];
    room.ready.clear();
  }
  function stopActivePour(room, seat) {
    const started = room.activePour[seat];
    if (started === null || room.match?.status !== 'choosing') return 0;
    room.activePour[seat] = null;
    const remainingWater = room.match.players[seat].water - room.pours[seat];
    const remainingGlass = room.config.glassCapacity - room.pours[seat];
    const amount = pouredAt(Math.max(0, Date.now() - started), { ...room.config, glassCapacity: remainingGlass }, remainingWater);
    return amount;
  }
  function close(room, reason, except) {
    rooms.delete(room.code);
    room.players.forEach((p) => {
      clearTimeout(p.grace);
      sessions.delete(p.token);
      if (p !== except) p.send('closed', reason);
    });
  }
  function seatPlayer(room, name, send) {
    const p = { token: randomUUID(), name, send, connected: true };
    room.players.push(p);
    sessions.set(p.token, room);
    sync(room);
    return { token: p.token, code: room.code };
  }
  const find = (token, sender) => {
    if (typeof token !== 'string') return null;
    const room = sessions.get(token);
    const seat = room?.players.findIndex((p) => p.token === token);
    if (!room || seat < 0) return null;
    const player = room.players[seat];
    if (sender && (!player.connected || player.send !== sender)) return null;
    return { room, seat, player };
  };
  function leave(token, senderOrReason, reason) {
    const sender = typeof senderOrReason === 'function' ? senderOrReason : undefined;
    const leaveReason = typeof senderOrReason === 'string'
      ? senderOrReason
      : reason || 'Your opponent left the room.';
    const f = find(token, sender);
    if (!f) return {};
    const { room, seat, player } = f;
    if (room.match || seat === 0) close(room, leaveReason, player);
    else {
      clearTimeout(player.grace);
      sessions.delete(token);
      room.players.pop();
      sync(room);
    }
    return {};
  }
  function resolveIfReady(room) {
    if (!room.match || room.match.status !== 'choosing' || !room.submitted.every(Boolean)) return;
    room.match = resolveRound(room.match, room.pours[0], room.pours[1]);
    if (isMatchOver(room.match)) room.match = nextRound(room.match);
    sync(room);
  }
  function actionPlayer(token, data, sender) {
    const f = find(token, sender);
    if (!f || !f.room.match || f.room.match.status !== 'choosing' || !matchingRound(f, data)) return null;
    return f;
  }

  return {
    size: () => rooms.size,
    create(name, send) {
      if (!cleanName(name)) return fail('Use a nickname of 1 to 16 characters.');
      if (rooms.size >= maxRooms) return fail('Server is busy. Try again soon.');
      let code;
      do code = Array.from({ length: 6 }, () => CHARS[randomInt(CHARS.length)]).join(''); while (rooms.has(code));
      const room = { code, players: [], config: createMatch(rules).config, match: null, pours: [0, 0], submitted: [false, false], activePour: [null, null], ready: new Set(), rematch: new Set(), game: 0 };
      rooms.set(code, room);
      return seatPlayer(room, cleanName(name), send);
    },
    join(code, name, send) {
      if (!cleanName(name)) return fail('Use a nickname of 1 to 16 characters.');
      if (typeof code !== 'string' || code.length !== 6) return fail('Enter a valid room code.');
      const room = rooms.get(code.toUpperCase());
      if (!room) return fail('No room with that code.');
      if (room.match) return fail('That match has already started.');
      if (room.players.length >= 2) return fail('That room is full.');
      return seatPlayer(room, cleanName(name), send);
    },
    resume(token, send) {
      const f = find(token);
      if (!f) return fail('That room has ended.');
      if (f.player.connected && f.player.send !== send) f.player.send('replaced');
      clearTimeout(f.player.grace);
      Object.assign(f.player, { send, connected: true });
      sync(f.room);
      return { token, code: f.room.code };
    },
    drop(token, send) {
      const f = find(token);
      if (!f || f.player.send !== send) return;
      const poured = stopActivePour(f.room, f.seat);
      const available = f.room.match?.players[f.seat].water - f.room.pours[f.seat];
      if (Number.isFinite(poured) && poured >= 0 && poured <= available) f.room.pours[f.seat] += poured;
      f.player.connected = false;
      f.player.send = () => {};
      f.player.grace = setTimeout(() => leave(token, 'Your opponent did not reconnect.'), graceMs);
      sync(f.room);
    },
    start(token, sender) {
      const f = find(token, sender);
      if (!f || f.seat !== 0) return fail('Only the host can start.');
      if (f.room.match || f.room.players.length < 2 || paused(f.room)) return fail('Both players must be connected.');
      f.room.match = createMatch(f.room.config);
      f.room.game++;
      beginRound(f.room);
      sync(f.room);
      return {};
    },
    pourStart(token, data, sender) {
      const f = actionPlayer(token, data, sender);
      if (!f) return fail('That round is over.');
      const { room, seat } = f;
      if (room.submitted[seat]) return fail('You already submitted.');
      const available = room.match.players[seat].water - room.pours[seat];
      const glassSpace = room.config.glassCapacity - room.pours[seat];
      if (available <= 0 || glassSpace <= 0) return fail('The bottle is empty or the glass is full.');
      if (room.activePour[seat] !== null) return fail('A pour is already in progress.');
      room.activePour[seat] = Date.now();
      f.player.send('state', view(room, seat));
      return {};
    },
    pourStop(token, data, sender) {
      const f = actionPlayer(token, data, sender);
      if (!f) return fail('That round is over.');
      const { room, seat } = f;
      const started = room.activePour[seat];
      if (started === null) return fail('No pour is in progress.');
      const before = room.pours[seat];
      const amount = stopActivePour(room, seat);
      const remainingWater = room.match.players[seat].water - before;
      const remainingGlass = room.config.glassCapacity - before;
      if (!Number.isFinite(amount) || amount < 0 || amount > remainingWater || amount > remainingGlass) return fail('Invalid pour.');
      room.pours[seat] += amount;
      f.player.send('state', view(room, seat));
      return { amount };
    },
    submit(token, data, sender) {
      const f = actionPlayer(token, data, sender);
      if (!f) return fail('That round is over.');
      const { room, seat } = f;
      if (room.activePour[seat] !== null) return fail('Stop pouring before you submit.');
      if (room.submitted[seat]) return fail('You already submitted.');
      const amount = room.pours[seat];
      const water = room.match.players[seat].water;
      const minimum = Math.min(room.config.minPour, water);
      if (amount > Math.min(water, room.config.glassCapacity) || (water > 0 && water - amount > 0 && amount < minimum)) return fail('Pour at least the minimum amount before submitting.');
      room.submitted[seat] = true;
      sync(room);
      resolveIfReady(room);
      return {};
    },
    nextRound(token, data, sender) {
      const f = find(token, sender);
      if (!f || !f.room.match || f.room.match.status !== 'revealed' || !matchingRound(f, data)) return fail('That round is not awaiting confirmation.');
      const { room, seat } = f;
      room.ready.add(seat);
      if (room.ready.size === 2) {
        room.match = nextRound(room.match);
        if (room.match.status === 'choosing') beginRound(room);
        else room.ready.clear();
      }
      sync(room);
      return {};
    },
    rematch(token, sender) {
      const f = find(token, sender);
      if (f?.room.match?.status !== 'over') return fail('The match is not over.');
      const { room } = f;
      room.rematch.add(f.seat);
      if (room.rematch.size === 2) {
        room.rematch.clear();
        room.match = createMatch(room.config);
        room.game++;
        beginRound(room);
      }
      sync(room);
      return {};
    },
    signal(token, data, sender) {
      const f = find(token, sender);
      if (!f || !f.player.connected || !data || typeof data !== 'object' || Array.isArray(data)) return fail('Invalid voice signal.');
      let size;
      try { size = JSON.stringify(data).length; } catch { return fail('Invalid voice signal.'); }
      if (size > 24000 || Object.keys(data).some((key) => !['id', 'hello', 'reply', 'candidate', 'description'].includes(key))) return fail('Invalid voice signal.');
      if (data.id !== undefined && (typeof data.id !== 'string' || data.id.length > 80)) return fail('Invalid voice signal.');
      if (data.hello !== undefined && typeof data.hello !== 'boolean') return fail('Invalid voice signal.');
      if (data.reply !== undefined && typeof data.reply !== 'boolean') return fail('Invalid voice signal.');
      const candidate = data.candidate;
      if (candidate !== undefined && (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)
        || typeof candidate.candidate !== 'string' || candidate.candidate.length > 2048
        || (candidate.sdpMid != null && (typeof candidate.sdpMid !== 'string' || candidate.sdpMid.length > 256))
        || (candidate.sdpMLineIndex != null && (!Number.isInteger(candidate.sdpMLineIndex) || candidate.sdpMLineIndex < 0 || candidate.sdpMLineIndex > 100))
        || (candidate.usernameFragment != null && (typeof candidate.usernameFragment !== 'string' || candidate.usernameFragment.length > 256))
        || Object.keys(candidate).some((key) => !['candidate', 'sdpMid', 'sdpMLineIndex', 'usernameFragment'].includes(key)))) return fail('Invalid voice signal.');
      const description = data.description;
      if (description !== undefined && (!description || typeof description !== 'object' || Array.isArray(description)
        || !['offer', 'answer', 'pranswer', 'rollback'].includes(description.type)
        || typeof description.sdp !== 'string' || description.sdp.length > 12000
        || Object.keys(description).some((key) => !['type', 'sdp'].includes(key)))) return fail('Invalid voice signal.');
      if (data.hello === undefined && candidate === undefined && description === undefined) return fail('Invalid voice signal.');
      if (data.hello !== undefined && data.hello !== true) return fail('Invalid voice signal.');
      if (data.reply !== undefined && data.hello !== true) return fail('Invalid voice signal.');
      if ((candidate !== undefined || description !== undefined) && typeof data.id !== 'string') return fail('Invalid voice signal.');
      if (data.hello !== undefined && (candidate !== undefined || description !== undefined || data.id !== undefined)) return fail('Invalid voice signal.');
      f.room.players[1 - f.seat]?.send('signal', data);
      return {};
    },
    leave,
    closeAll(reason = 'The server restarted. Please create a new room.') {
      for (const room of rooms.values()) close(room, reason);
      sessions.clear();
    },
  };
}
