export function registerHandlers(io, rooms) {
  io.on('connection', (socket) => {
    const send = (event, data) => socket.emit(event, data);
    const token = { value: null };
    const windows = new Map();
    const limits = {
      create: 5, join: 8, resume: 8, signal: 80,
      pourStart: 24, pourStop: 24, submit: 6, nextRound: 6,
      start: 4, rematch: 4, leave: 8,
    };
    const fail = (error) => ({ error });

    function allow(event) {
      const now = Date.now();
      const window = windows.get(event);
      if (!window || now - window.start >= 10000) {
        windows.set(event, { start: now, count: 1 });
        return true;
      }
      if (window.count >= (limits[event] || 12)) return false;
      window.count++;
      return true;
    }

    function validPayload(event, data) {
      const keys = Object.keys(data);
      const exactKeys = (...expected) => keys.length === expected.length && expected.every((key) => keys.includes(key));
      const validRound = () => exactKeys('game', 'round')
        && Number.isSafeInteger(data.game) && data.game >= 1
        && Number.isSafeInteger(data.round) && data.round >= 1;
      switch (event) {
        case 'create':
          return exactKeys('name') && typeof data.name === 'string' && data.name.trim().length >= 1 && data.name.trim().length <= 16;
        case 'join':
          return exactKeys('name', 'code') && typeof data.name === 'string'
            && data.name.trim().length >= 1 && data.name.trim().length <= 16
            && typeof data.code === 'string' && /^[A-Za-z0-9]{6}$/.test(data.code);
        case 'resume':
          return exactKeys('token') && typeof data.token === 'string' && data.token.length === 36;
        case 'pourStart':
        case 'pourStop':
        case 'submit':
        case 'nextRound':
          return validRound();
        case 'start':
        case 'rematch':
        case 'leave':
          return keys.length === 0;
        case 'signal':
          return true;
        default:
          return false;
      }
    }

    const on = (event, fn) => socket.on(event, (data, ack) => {
      let result;
      try {
        if (!allow(event)) result = fail('Too many requests. Please wait a moment.');
        else if (data !== undefined && (!data || typeof data !== 'object' || Array.isArray(data))) result = fail('Invalid request.');
        else if (!validPayload(event, data || {})) result = fail('Invalid request.');
        else {
          result = fn(data || {});
          if (!result || typeof result !== 'object') result = fail('Request could not be completed.');
          if (result.token) {
            const previous = token.value;
            token.value = result.token;
            if (previous && previous !== token.value) rooms.leave(previous, send);
          }
        }
      } catch (error) {
        console.error(`Socket action failed: ${event}`, error instanceof Error ? error.message : 'Unknown error');
        result = fail('The request could not be completed. Please try again.');
      }
      if (typeof ack === 'function') ack(result);
    });

    on('create', (d) => rooms.create(d.name, send));
    on('join', (d) => rooms.join(d.code, d.name, send));
    on('resume', (d) => rooms.resume(d.token, send));
    on('start', () => rooms.start(token.value, send));
    on('pourStart', (d) => rooms.pourStart(token.value, d, send));
    on('pourStop', (d) => rooms.pourStop(token.value, d, send));
    on('submit', (d) => rooms.submit(token.value, d, send));
    on('nextRound', (d) => rooms.nextRound(token.value, d, send));
    on('rematch', () => rooms.rematch(token.value, send));
    on('leave', () => {
      if (token.value) rooms.leave(token.value, send);
      token.value = null;
      return {};
    });
    on('signal', (d) => rooms.signal(token.value, d, send));
    socket.once('disconnect', () => {
      if (token.value) rooms.drop(token.value, send);
    });
  });
}
