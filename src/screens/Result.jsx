import { motion } from 'motion/react';
import { Home, RotateCcw } from 'lucide-react';
import { matchWinner } from '../game/engine.js';
import Scoreboard from '../components/Scoreboard.jsx';

export default function Result({ match, onAgain, onHome }) {
  const [you, cpu] = match.players;
  const winner = matchWinner(match);
  const target = match.config.targetScore;
  const title = winner === null ? 'Draw' : winner === 0 ? 'You Win' : 'Computer Wins';
  const subtitle =
    winner === null
      ? 'Both players finished level.'
      : winner === 0
        ? 'Every drop counted.'
        : 'A narrow margin decides the glass.';

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="panel flex w-full flex-col items-center gap-7 rounded-3xl px-6 py-10 text-center sm:px-8"
      >
        <div className="space-y-2">
          <span className="text-[0.68rem] font-medium tracking-[0.22em] text-mist/80 uppercase">
            Match Result
          </span>
          <h1
            className={`text-4xl font-light tracking-[0.2em] uppercase sm:text-[2.65rem] ${
              winner === 0 ? 'text-ink drop-shadow-[0_0_24px_rgba(37,140,235,0.35)]' : 'text-ink'
            }`}
          >
            {title}
          </h1>
          <p className="text-[0.86rem] text-mist/80">{subtitle}</p>
        </div>

        <Scoreboard
          leftName="You"
          leftScore={you.score}
          rightName="CPU"
          rightScore={cpu.score}
          target={target}
          isCpu
        />

        <p className="text-[0.74rem] font-medium tracking-[0.18em] text-mist uppercase">
          Final Score · {you.score} – {cpu.score}
        </p>

        <div className="flex w-full flex-col gap-3 pt-1">
          <button type="button" className="btn btn-main w-full" onClick={onAgain}>
            <RotateCcw size={16} />
            <span>Play Again</span>
          </button>
          <button type="button" className="btn w-full" onClick={onHome}>
            <Home size={16} />
            <span>Return to Home</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
