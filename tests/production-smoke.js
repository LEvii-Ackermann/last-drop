import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { io } from 'socket.io-client';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function unusedPort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

function startServer(port) {
  const child = spawn(process.execPath, ['--env-file-if-exists=.env', 'server/index.js'], {
    cwd: root,
    env: { ...process.env, NODE_ENV: 'production', PORT: String(port), ALLOWED_ORIGINS: '', TURN_URLS: '', TURN_SHARED_SECRET: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (data) => { output += data; });
  child.stderr.on('data', (data) => { output += data; });
  child.outputText = () => output;
  return child;
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (child.exitCode === null) child.kill('SIGKILL');
    }, 5000);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
    child.kill('SIGTERM');
  });
}

async function waitFor(check, description, child, timeout = 10000) {
  const end = Date.now() + timeout;
  let lastError;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error(`Server exited early: ${child.outputText()}`);
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await delay(50);
  }
  throw new Error(`${description}${lastError ? `: ${lastError.message}` : ''}`);
}

async function connect(baseUrl, origin = baseUrl) {
  const socket = io(baseUrl, {
    transports: ['websocket'],
    extraHeaders: { Origin: origin },
    reconnection: false,
    timeout: 5000,
  });
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  return socket;
}

function watch(socket) {
  let latest = null;
  socket.on('state', (state) => { latest = state; });
  return {
    get latest() { return latest; },
    wait(predicate, description) {
      return waitFor(() => predicate(latest) && latest, description, { exitCode: null, outputText: () => '' });
    },
  };
}

function request(socket, event, data = {}) {
  return new Promise((resolve, reject) => {
    socket.timeout(5000).emit(event, data, (timeout, result) => {
      if (timeout) return reject(new Error(`${event} acknowledgement timed out.`));
      if (result?.error) return reject(new Error(`${event} failed: ${result.error}`));
      resolve(result);
    });
  });
}

async function run() {
  const port = await unusedPort();
  const baseUrl = `http://127.0.0.1:${port}`;
  let server = startServer(port);
  let host, guest, replacement;
  try {
    await waitFor(async () => {
      const response = await fetch(`${baseUrl}/healthz`);
      return response.status === 200;
    }, 'Health endpoint did not become ready', server);
    const health = await fetch(`${baseUrl}/healthz`);
    assert.deepEqual(await health.json(), { status: 'ok' });
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.ok(health.headers.get('content-security-policy'));
    const home = await fetch(baseUrl);
    assert.equal(home.status, 200);
    assert.match(await home.text(), /id="root"/);
    const invitation = await fetch(`${baseUrl}/?room=ABC234`);
    assert.equal(invitation.status, 200);
    assert.match(await invitation.text(), /id="root"/);
    await assert.rejects(connect(baseUrl, 'https://untrusted.example'), /websocket error|xhr poll error|websocket/i);

    host = await connect(baseUrl);
    guest = await connect(baseUrl);
    const hostState = watch(host);
    let guestState = watch(guest);
    const created = await request(host, 'create', { name: 'Host' });
    const joined = await request(guest, 'join', { name: 'Guest', code: created.code });
    await Promise.all([
      hostState.wait((state) => state?.players.length === 2, 'Host did not receive the joined room state'),
      guestState.wait((state) => state?.players.length === 2, 'Guest did not receive the joined room state'),
    ]);

    const signalReceived = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Voice signalling was not relayed.')), 5000);
      guest.once('signal', (data) => { clearTimeout(timer); resolve(data); });
    });
    await request(host, 'signal', { hello: true });
    assert.deepEqual(await signalReceived, { hello: true });

    await request(host, 'start');
    await hostState.wait((state) => state?.phase === 'playing', 'Host did not start the game');
    guest.disconnect();
    await hostState.wait((state) => state?.paused, 'Room did not pause after disconnect');

    replacement = await connect(baseUrl);
    guest = replacement;
    guestState = watch(guest);
    await request(guest, 'resume', { token: joined.token });
    await Promise.all([
      hostState.wait((state) => state?.paused === false, 'Host did not receive the reconnect state'),
      guestState.wait((state) => state?.paused === false, 'Guest did not resume the room'),
    ]);

    for (let round = 1; round <= 5; round++) {
      const hostContext = { game: hostState.latest.game, round: hostState.latest.round };
      const guestContext = { game: guestState.latest.game, round: guestState.latest.round };
      const pour = async (socket, context, holdMs) => {
        await request(socket, 'pourStart', context);
        await delay(holdMs);
        await request(socket, 'pourStop', context);
      };
      await Promise.all([
        pour(host, hostContext, 520),
        pour(guest, guestContext, 420),
      ]);
      await Promise.all([
        request(host, 'submit', hostContext),
        request(guest, 'submit', guestContext),
      ]);
      const phase = round === 5 ? 'match-finished' : 'round-result';
      await Promise.all([
        hostState.wait((state) => state?.phase === phase, `Host did not resolve round ${round}`),
        guestState.wait((state) => state?.phase === phase, `Guest did not resolve round ${round}`),
      ]);
      if (round < 5) {
        await request(host, 'nextRound', hostContext);
        await request(guest, 'nextRound', guestContext);
        await Promise.all([
          hostState.wait((state) => state?.phase === 'playing' && state.round === round + 1, 'Host did not advance to the next round'),
          guestState.wait((state) => state?.phase === 'playing' && state.round === round + 1, 'Guest did not advance to the next round'),
        ]);
      }
    }
    assert.equal(hostState.latest.scores[0], 5);
    await Promise.all([request(host, 'rematch'), request(guest, 'rematch')]);
    await Promise.all([
      hostState.wait((state) => state?.phase === 'playing' && state.game === 2, 'Host rematch did not start'),
      guestState.wait((state) => state?.phase === 'playing' && state.game === 2, 'Guest rematch did not start'),
    ]);

    host.disconnect();
    guest.disconnect();
    await stopServer(server);
    server = null;
    server = startServer(port);
    await waitFor(async () => (await fetch(`${baseUrl}/healthz`)).status === 200, 'Restarted server did not become ready', server);
    replacement = await connect(baseUrl);
    const lostRoom = await request(replacement, 'resume', { token: created.token }).catch((error) => error);
    assert.match(lostRoom.message, /That room has ended/);
    console.log('Production smoke passed: health, SPA invitations, multiplayer, reconnect, voice signalling, results, rematch, and lost-room recovery.');
  } finally {
    host?.disconnect();
    guest?.disconnect();
    replacement?.disconnect();
    if (server) await stopServer(server);
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
