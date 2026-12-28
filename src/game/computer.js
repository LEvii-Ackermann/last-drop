import { pourLimits } from './engine.js';

const STYLES = [[0, 0.5], [0.7, 1.2], [1.4, 2.3]]; // conservative, balanced, aggressive

export function chooseAmount({ config, water, score, opponentScore }, random = Math.random) {
  const { min, max } = pourLimits(config, water);
  const need = config.targetScore - score;
  const theirNeed = config.targetScore - opponentScore;
  if (need === 1 && theirNeed === 1) return max;
  const share = water / Math.max(1, need + theirNeed - 1);
  const r = random() + (theirNeed < need ? 0.2 : 0);
  const [lo, hi] = STYLES[r < 0.35 ? 0 : r < 0.75 ? 1 : 2];
  const amount = Math.round(share * (lo + random() * (hi - lo)));
  return Math.max(min, Math.min(max, amount));
}
