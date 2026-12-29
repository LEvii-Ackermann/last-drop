import { Monitor, User } from 'lucide-react';

function ScoreDots({ name, score, target, variant }) {
  const isBlue = variant === 'blue';
  return (
    <span className="flex items-center gap-1.5 sm:gap-2" role="img" aria-label={`${name}: ${score} of ${target}`}>
      {Array.from({ length: target }, (_, i) => {
        const filled = i < score;
        return (
          <i
            key={i}
            className="block size-2.5 shrink-0 rounded-full border transition-all duration-300 sm:size-3"
            style={
              filled
                ? isBlue
                  ? {
                      background: 'radial-gradient(circle at 35% 28%, #9BD6FF 0%, #258CEB 62%, #0F52A3 100%)',
                      borderColor: '#7CC6FF',
                      boxShadow: '0 0 10px rgba(37, 140, 235, 0.72)',
                    }
                  : {
                      background: 'radial-gradient(circle at 35% 28%, #E1ECF4 0%, #9FB4C6 65%, #5C7082 100%)',
                      borderColor: '#C9DAE8',
                      boxShadow: '0 0 8px rgba(167, 196, 217, 0.42)',
                    }
                : {
                    borderColor: isBlue ? 'rgba(167, 196, 217, 0.42)' : 'rgba(167, 196, 217, 0.28)',
                    background: 'transparent',
                  }
            }
          />
        );
      })}
    </span>
  );
}

export default function Scoreboard({
  leftName = 'You',
  leftScore = 0,
  rightName = 'CPU',
  rightScore = 0,
  target = 5,
  round,
  isCpu = false,
}) {
  return (
    <div className="flex w-full shrink-0 flex-col items-center gap-2">
      <div className="scoreboard-pill px-2 py-2 sm:px-3 sm:py-2.5">
        {/* Left player (User — Blue) */}
        <div className="flex min-w-0 flex-1 items-center gap-2 pr-2 sm:gap-2.5 sm:pr-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#4EA8FF]/55 bg-[#123250]/85 text-[#D8EEFF] shadow-[0_0_14px_rgba(37,140,235,0.3)] sm:size-9">
            <User size={16} strokeWidth={1.9} />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-[0.68rem] font-semibold tracking-[0.14em] text-ink uppercase sm:text-[0.74rem]">
              {leftName}
            </span>
            <ScoreDots name={leftName} score={leftScore} target={target} variant="blue" />
          </div>
        </div>

        {/* Center divider */}
        <div className="h-8 w-px shrink-0 bg-gradient-to-b from-transparent via-[#A7C4D9]/25 to-transparent" aria-hidden="true" />

        {/* Right player (Opponent — Silver-Grey) */}
        <div className="flex min-w-0 flex-1 items-center gap-2 pl-2 sm:gap-2.5 sm:pl-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#A7C4D9]/26 bg-[#141E28]/80 text-[#A7C4D9] sm:size-9">
            {isCpu ? <Monitor size={15} strokeWidth={1.8} /> : <User size={15} strokeWidth={1.8} />}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-[0.68rem] font-medium tracking-[0.14em] text-mist uppercase sm:text-[0.74rem]">
              {rightName}
            </span>
            <ScoreDots name={rightName} score={rightScore} target={target} variant="silver" />
          </div>
        </div>
      </div>

      {round != null && (
        <div className="flex w-full max-w-[20rem] items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#A7C4D9]/25" aria-hidden="true" />
          <span className="round-pill">Round {round}</span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#A7C4D9]/25" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
