import { pourLimits } from './engine.js';

// Amount poured after holding for `ms`; depends on elapsed time, never frames.
export function pouredAt(ms, config, water) {
  const flowing = Math.max(0, ms - config.pourDelay);
  return Math.min(pourLimits(config, water).max, Math.round((flowing * config.pourRate) / 1000));
}
// How long a hold must be counted: at least the minimum pour, at most a full glass.
export function holdBounds(config, water) {
  const { min, max } = pourLimits(config, water);
  const time = (ml) => config.pourDelay + (ml * 1000) / config.pourRate;
  return { shortest: time(min), longest: time(max) };
}
