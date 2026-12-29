import { motion } from 'motion/react';
import Glass from '../components/Glass.jsx';
import StudioSurface from '../components/StudioSurface.jsx';

const GROUND_Y = 238;
const LEFT_X = 128;
const RIGHT_X = 272;

export default function RevealStage({
  leftName = 'You',
  rightName = 'CPU',
  leftFill = 0,
  rightFill = 0,
  winner = null,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="flex min-h-0 flex-1 flex-col items-center justify-center"
    >
      <div className="relative flex w-full max-w-[30rem] items-center justify-center">
        <svg viewBox="20 82 360 198" className="h-full max-h-[min(48dvh,320px)] w-full select-none">
          <StudioSurface
            groundY={GROUND_Y}
            bottleX={LEFT_X}
            glassX={RIGHT_X}
            bottleFill={leftFill}
            glassFill={rightFill}
            glassVariant="silver"
            showDroplets={false}
            x0={20}
            width={360}
          />
          <g transform={`translate(${LEFT_X} ${GROUND_Y - 122})`}>
            <Glass fill={leftFill} variant="blue" winner={winner === 0} />
          </g>
          <g transform={`translate(${RIGHT_X} ${GROUND_Y - 122})`}>
            <Glass fill={rightFill} variant="silver" winner={winner === 1} />
          </g>
        </svg>
      </div>

      <div className="mt-2 grid w-full max-w-[23rem] grid-cols-2 gap-4 text-center">
        <div className="flex flex-col items-center gap-1">
          <span className="truncate text-[0.72rem] font-semibold tracking-[0.16em] text-ink uppercase">
            {leftName}
          </span>
          {winner === 0 && (
            <span className="rounded-full border border-[#258CEB]/55 bg-[#258CEB]/15 px-2.5 py-0.5 text-[0.62rem] font-medium tracking-[0.16em] text-[#9BD4FF] uppercase">
              Round Winner
            </span>
          )}
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="truncate text-[0.72rem] font-medium tracking-[0.16em] text-mist uppercase">
            {rightName}
          </span>
          {winner === 1 && (
            <span className="rounded-full border border-[#A7C4D9]/45 bg-[#A7C4D9]/12 px-2.5 py-0.5 text-[0.62rem] font-medium tracking-[0.16em] text-ink/90 uppercase">
              Round Winner
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
