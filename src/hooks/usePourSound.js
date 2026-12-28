import { useCallback, useEffect, useRef, useState } from 'react';

export default function usePourSound() {
  const audio = useRef(null);
  const [muted, setMuted] = useState(false);

  const unlock = useCallback(() => {
    if (!audio.current) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        const context = new Context();
        const length = context.sampleRate * 2;
        const buffer = context.createBuffer(1, length, context.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * 0.24;
        samples[length - 1] = samples[0];

        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 720;
        const gain = context.createGain();
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(context.destination);
        source.start();
        audio.current = { context, gain };
      } catch (error) {
        console.warn('Pouring sound could not be initialized.', error);
        return;
      }
    }
    audio.current.context.resume().catch((error) => console.warn('Pouring sound could not be resumed.', error));
  }, []);

  const setFlowing = useCallback((flowing) => {
    const current = audio.current;
    if (!current) return;
    const now = current.context.currentTime;
    current.gain.gain.cancelScheduledValues(now);
    current.gain.gain.setTargetAtTime(flowing && !muted ? 0.035 : 0, now, 0.045);
  }, [muted]);

  useEffect(() => {
    if (muted) setFlowing(false);
  }, [muted, setFlowing]);

  useEffect(() => () => {
    const current = audio.current;
    if (!current) return;
    current.gain.gain.setTargetAtTime(0, current.context.currentTime, 0.02);
    current.context.close();
    audio.current = null;
  }, []);

  return { muted, setMuted, toggleMuted: () => setMuted((value) => !value), unlock, setFlowing };
}
