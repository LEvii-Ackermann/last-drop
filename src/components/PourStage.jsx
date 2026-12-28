import { useEffect, useRef, useState } from 'react';
import { animate } from 'motion/react';
import usePour from '../hooks/usePour.js';
import Bottle from './Bottle.jsx';
import Glass, { Shine, glassSurface } from './Glass.jsx';
import WaterStream from './WaterStream.jsx';

export default function PourStage({ config, water, winner, onDone, initial = 0, locked, onStart, onStop, onSubmit, canSubmit, submitted, sound }) {
  const startWater = water + initial;
  const pour = usePour(config, startWater, onDone, initial, onStart, onStop);
  const [tilt, setTilt] = useState(0);
  const tiltRef = useRef(0);
  const pointer = useRef(null);
  const up = pour.phase === 'holding';
  useEffect(() => {
    sound?.setFlowing(pour.flowing);
    return () => sound?.setFlowing(false);
  }, [pour.flowing, sound?.setFlowing]);
  useEffect(() => {
    const anim = animate(tiltRef.current, up ? 1 : 0, {
      duration: up ? config.pourDelay / 1000 : 0.55, ease: 'easeInOut',
      onUpdate: (v) => { tiltRef.current = v; setTilt(v); },
    });
    return () => anim.stop();
  }, [up]);

  const fill = config.startingWater ? (startWater - pour.amount) / config.startingWater : 0;
  const glassFill = pour.amount / config.glassCapacity;
  const mouth = { x: 90 + 147 * tilt, y: 100 + 45 * tilt };
  const angle = tilt * (82 + 30 * (1 - fill));

  const hold = {
    onPointerDown: (e) => {
      if (e.button !== 0 || pointer.current !== null) return;
      e.preventDefault();
      e.stopPropagation();
      pointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!locked && !submitted) {
        sound?.unlock();
        pour.start();
      }
    },
    ...Object.fromEntries(['onPointerUp', 'onPointerCancel', 'onLostPointerCapture'].map((n) => [n, (e) => {
      if (e.pointerId !== pointer.current) return;
      pointer.current = null;
      pour.stop();
    }])),
    onKeyDown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !locked && !submitted) { sound?.unlock(); pour.start(); } } },
    onKeyUp: (e) => { if (e.key === ' ' || e.key === 'Enter') pour.stop(); },
    onBlur: () => pour.stop(),
    onContextMenu: (e) => e.preventDefault(),
  };

  return (
    <>
      <div {...hold} className="hold min-h-0 flex-1" aria-label="Your bottle. Hold to pour" role="button" tabIndex={0}>
        <svg viewBox="0 0 340 340" className="h-full w-full">
          <defs><Shine /></defs>
          <g transform="translate(255 200) scale(1.08)"><Glass fill={glassFill} winner={winner} /></g>
          <Bottle {...mouth} angle={angle} fill={fill} />
          <WaterStream active={pour.flowing} from={mouth} to={{ x: 255, y: 200 + glassSurface(glassFill) * 1.08 }} />
        </svg>
      </div>
      <button {...hold} className="hold btn btn-main mx-auto w-full max-w-xs shrink-0 !py-3" disabled={locked || submitted || water === 0 || pour.amount >= config.glassCapacity}>
        Hold to pour
      </button>
      {onSubmit && <button className="btn mx-auto w-full max-w-xs shrink-0 !py-2" disabled={locked || submitted || pour.phase === 'holding' || !canSubmit} onClick={onSubmit}>
        {submitted ? 'Submitted' : 'Submit'}
      </button>}
    </>
  );
}
