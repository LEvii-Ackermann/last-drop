import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHandlers } from '../server/handlers.js';

function socketHarness(overrides = {}) {
  const listeners = new Map(), sent = [];
  const socket = {
    on: (event, fn) => listeners.set(event, fn),
    once: (event, fn) => listeners.set(event, fn),
    emit: (event, data) => sent.push([event, data]),
    trigger: (event, data, ack = () => {}) => listeners.get(event)?.(data, ack),
    sent,
  };
  let connect;
  const rooms = {
    create: () => ({ token: 'test-token', code: 'ABC234' }),
    join: () => ({}), resume: () => ({}), start: () => ({}),
    pourStart: () => ({}), pourStop: () => ({}), submit: () => ({}),
    nextRound: () => ({}), rematch: () => ({}), leave: () => ({}),
    signal: () => ({}), drop: () => {},
    ...overrides,
  };
  registerHandlers({ on: (event, fn) => { if (event === 'connection') connect = fn; } }, rooms);
  connect(socket);
  return { ...socket, socket, rooms };
}

test('socket payloads are validated and acknowledgements contain errors', () => {
  const { socket } = socketHarness();
  let response;
  socket.trigger('create', ['not', 'an', 'object'], (result) => { response = result; });
  assert.equal(response.error, 'Invalid request.');
  socket.trigger('create', { name: 'Ann', extra: true }, (result) => { response = result; });
  assert.equal(response.error, 'Invalid request.');
  socket.trigger('create', { name: 'Ann' }, (result) => { response = result; });
  assert.equal(response.token, 'test-token');
  socket.trigger('start', { unexpected: true }, (result) => { response = result; });
  assert.equal(response.error, 'Invalid request.');
  socket.trigger('pourStart', { game: 1, round: 1 }, (result) => { response = result; });
  assert.deepEqual(response, {});
});

test('frequently triggered socket actions are rate limited', () => {
  const { socket } = socketHarness();
  let response;
  for (let i = 0; i < 13; i++) socket.trigger('start', {}, (result) => { response = result; });
  assert.equal(response.error, 'Too many requests. Please wait a moment.');
});

test('intentional leave passes its active socket so replaced connections cannot remove the session', () => {
  let leaveArgs;
  let createSend;
  const { socket } = socketHarness({
    create: (_name, send) => { createSend = send; return { token: 'test-token', code: 'ABC234' }; },
    leave: (...args) => { leaveArgs = args; return {}; },
  });
  socket.trigger('create', { name: 'Ann' });
  socket.trigger('leave', {});

  assert.equal(leaveArgs[0], 'test-token');
  assert.equal(leaveArgs[1], createSend);
});
