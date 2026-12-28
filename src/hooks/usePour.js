import { useEffect, useRef, useState } from 'react';
import { holdBounds, pouredAt } from '../game/pour.js';

export default function usePour(config, water, onDone, initial = 0, onStart, onStop) {
  const [pour, setPour] = useState({ phase: 'idle', amount: initial, flowing: false });
  const ref = useRef({ phase: 'idle', amount: initial });

  function finish(r, elapsed) {
    if (ref.current !== r || r.phase !== 'holding') return;
    cancelAnimationFrame(r.frame);
    const remaining = Math.max(0, water - r.amount);
    const glassRemaining = Math.max(0, config.glassCapacity - r.amount);
    const actionConfig = { ...config, glassCapacity: glassRemaining };
    const amount = r.amount + pouredAt(elapsed, actionConfig, remaining);
    ref.current = { phase: 'idle', amount };
    setPour({ phase: 'idle', amount, flowing: false });
    onDone(amount);
    onStop?.();
  }

  function start() {
    const current = ref.current;
    const remaining = Math.max(0, water - current.amount);
    const glassRemaining = Math.max(0, config.glassCapacity - current.amount);
    if (current.phase !== 'idle' || remaining === 0 || glassRemaining === 0) return;
    const actionConfig = { ...config, glassCapacity: glassRemaining };
    const { longest } = holdBounds(actionConfig, remaining);
    const began = performance.now();
    const r = (ref.current = { phase: 'holding', amount: current.amount, began, end: began + longest });
    onStart?.();
    const tick = () => {
      if (ref.current !== r || r.phase !== 'holding') return;
      const elapsed = Math.min(performance.now() - began, longest);
      const amount = current.amount + pouredAt(elapsed, actionConfig, remaining);
      const maximum = current.amount + Math.min(remaining, glassRemaining);
      const flowing = elapsed >= config.pourDelay && amount > current.amount && amount < maximum;
      setPour({ phase: 'holding', amount, flowing });
      if (elapsed >= longest) finish(r, longest);
      else r.frame = requestAnimationFrame(tick);
    };
    tick();
  }

  function stop() {
    const r = ref.current;
    if (r.phase === 'holding') finish(r, Math.max(0, performance.now() - r.began));
  }

  useEffect(() => {
    if (ref.current.phase !== 'holding' && ref.current.amount !== initial) {
      ref.current = { phase: 'idle', amount: initial };
      setPour({ phase: 'idle', amount: initial, flowing: false });
    }
  }, [initial]);

  useEffect(() => {
    const hidden = () => document.hidden && stop();
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', hidden);
      cancelAnimationFrame(ref.current.frame);
    };
  }, []);

  return { ...pour, start, stop };
}
