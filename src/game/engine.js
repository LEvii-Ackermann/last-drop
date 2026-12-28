// Pure rules: no React, no DOM, so a server can run the same code.
import { DEFAULT_CONFIG } from './config.js';

export function createMatch(overrides) {
  const config = { ...DEFAULT_CONFIG, ...overrides };
  const player = () => ({ water: config.startingWater, score: 0 });
  return { config, round: 1, status: 'choosing', players: [player(), player()], last: null };
}

export function pourLimits(config, water) {
  return { min: Math.min(config.minPour, water), max: Math.min(config.glassCapacity, water) };
}

export function resolveRound(state, a, b) {
  if (state.status !== 'choosing') return state; // duplicate submission
  const pours = [a, b];
  const legal = pours.every((p, i) => {
    const { min, max } = pourLimits(state.config, state.players[i].water);
    return Number.isInteger(p) && p >= min && p <= max;
  });
  if (!legal) throw new RangeError('Invalid pour');
  const winner = a === b ? null : a > b ? 0 : 1;
  return {
    ...state,
    status: 'revealed',
    players: state.players.map((p, i) => ({ water: p.water - pours[i], score: p.score + (winner === i ? 1 : 0) })),
    last: { pours, winner },
  };
}

export const isMatchOver = ({ config, players }) =>
  players.some((p) => p.score >= config.targetScore) || players.every((p) => p.water === 0);

export function nextRound(state) {
  if (state.status !== 'revealed') return state;
  return isMatchOver(state) ? { ...state, status: 'over' } : { ...state, round: state.round + 1, status: 'choosing', last: null };
}

export function matchWinner({ players: [a, b] }) {
  return a.score === b.score ? null : a.score > b.score ? 0 : 1;
}

// What one seat may know: nothing about the other side's water or current pour.
export function viewFor(state, seat) {
  return {
    config: state.config,
    water: state.players[seat].water,
    score: state.players[seat].score,
    opponentScore: state.players[1 - seat].score,
  };
}
