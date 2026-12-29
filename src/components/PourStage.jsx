import { useEffect, useRef, useState } from 'react';
import { animate } from 'motion/react';
import { Check, Droplet } from 'lucide-react';
import usePour from '../hooks/usePour.js';
import Bottle from './Bottle.jsx';
import Glass, { glassSurface } from './Glass.jsx';
import StudioSurface from './StudioSurface.jsx';
import WaterStream from './WaterStream.jsx';

const GROUND_Y = 300;
const BOTTLE_REST = { x: 140, y: GROUND_Y - 212 }; // 88 -> base sits flush on y=300
const GLASS_POS = { x: 278, y: GROUND_Y - 122 }; // 178 -> base sits flush on y=300

export default function PourStage({
  config,
  water,
  winner,
  onDone,
  initial = 0,
  locked,
  onStart,
  onStop,
  onSubmit,
  canSubmit,
  submitted,
  sound,
  statusText,
}) {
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
      duration: up ? config.pourDelay / 1000 : 0.55,
      ease: 'easeInOut',
      onUpdate: (v) => {
        tiltRef.current = v;
        setTilt(v);
      },
    });
    return () => anim.stop();
  }, [up, config.pourDelay]);

  const fill = config.startingWater ? Math.max(0, (startWater - pour.amount) / config.startingWater) : 0;
  const glassFill = config.glassCapacity ? Math.max(0, Math.min(1, pour.amount / config.glassCapacity)) : 0;

  // Bottle smoothly lifts and translates rightward over the tumbler while tilting
  const mouth = {
    x: BOTTLE_REST.x + 120 * tilt,
    y: BOTTLE_REST.y + 58 * tilt,
  };
  const angle = tilt * (82 + 30 * (1 - fill));
  const rad = (angle * Math.PI) / 180;
  // Exact lower rim edge of the open bottle neck during tilt
  const streamFrom = {
    x: mouth.x + 8.5 * Math.cos(rad),
    y: mouth.y + 8.5 * Math.sin(rad),
  };
  const streamTo = {
    x: GLASS_POS.x,
    y: GLASS_POS.y + glassSurface(glassFill),
  };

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
    ...Object.fromEntries(
      ['onPointerUp', 'onPointerCancel', 'onLostPointerCapture'].map((n) => [
        n,
        (e) => {
          if (e.pointerId !== pointer.current) return;
          pointer.current = null;
          pour.stop();
        },
      ])
    ),
    onKeyDown: (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat && !locked && !submitted) {
          sound?.unlock();
          pour.start();
        }
      }
    },
    onKeyUp: (e) => {
      if (e.key === ' ' || e.key === 'Enter') pour.stop();
    },
    onBlur: () => pour.stop(),
    onContextMenu: (e) => e.preventDefault(),
  };

  const isEmpty = water === 0;
  const isFull = pour.amount >= config.glassCapacity;
  const pourDisabled = locked || submitted || isEmpty || isFull;
  const submitDisabled = locked || submitted || up || !canSubmit;

  return (
    <div className="game-body">
      <div className="game-stage-col">
        <div
          {...hold}
          className={`hold relative flex min-h-0 flex-1 items-center justify-center ${
            pourDisabled ? 'cursor-default' : up ? 'cursor-grabbing' : 'cursor-pointer'
          }`}
          aria-label="Your bottle. Hold to pour"
          role="button"
          tabIndex={pourDisabled ? -1 : 0}
        >
          <svg
            viewBox="24 12 370 330"
            className="h-full max-h-[min(56dvh,470px)] w-full max-w-[520px] select-none lg:max-h-[min(60dvh,520px)]"
            preserveAspectRatio="xMidYMid meet"
          >
            <StudioSurface
              groundY={GROUND_Y}
              bottleX={BOTTLE_REST.x}
              glassX={GLASS_POS.x}
              bottleFill={fill}
              glassFill={glassFill}
              glassVariant="blue"
              x0={24}
              width={370}
            />
            <g transform={`translate(${GLASS_POS.x} ${GLASS_POS.y})`}>
              <Glass fill={glassFill} variant="blue" winner={winner} active={pour.flowing} />
            </g>
            <WaterStream active={pour.flowing} from={streamFrom} to={streamTo} />
            <Bottle {...mouth} angle={angle} fill={fill} active={pour.flowing} />
          </svg>
        </div>
      </div>

      <div className="game-controls-col">
        <p className="min-h-[1.15rem] text-center text-[0.72rem] font-medium tracking-[0.12em] text-mist uppercase" role="status">
          {statusText || (submitted ? 'Submitted' : pour.flowing ? 'Pouring' : isFull ? 'Glass full' : isEmpty ? 'Bottle empty' : '')}
        </p>

        <button
          {...hold}
          type="button"
          data-active={up ? 'true' : undefined}
          className="hold btn btn-main w-full max-w-[20.5rem] !min-h-[3.35rem] !text-[0.84rem] !font-semibold !tracking-[0.15em]"
          disabled={pourDisabled}
        >
          <Droplet size={18} strokeWidth={2} className="shrink-0" />
          <span>{up ? 'Pouring…' : isFull ? 'Glass Full' : isEmpty ? 'Empty' : 'Hold to Pour'}</span>
        </button>

        {onSubmit && (
          <button
            type="button"
            className="btn w-full max-w-[17rem] !min-h-[2.85rem] !text-[0.76rem] !tracking-[0.16em]"
            disabled={submitDisabled}
            onClick={onSubmit}
          >
            <Check size={16} strokeWidth={2} className="shrink-0" />
            <span>{submitted ? 'Submitted' : 'Submit'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
