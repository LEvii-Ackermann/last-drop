import { Home, RotateCcw } from 'lucide-react';
import { matchWinner } from '../game/engine.js';
import Score from '../components/Score.jsx';

export default function Result({ match, onAgain, onHome }) {
  const [you, cpu] = match.players;
  const winner = matchWinner(match);
  const target = match.config.targetScore;
  return (
    <div className="space-y-10 text-center">
      <h1 className="text-5xl font-extrabold">{winner === null ? 'Draw' : winner === 0 ? 'You win' : 'Computer wins'}</h1>
      <div className="flex justify-center gap-10">
        <Score name="You" score={you.score} target={target} color="#3ee6e0" />
        <Score name="Computer" score={cpu.score} target={target} color="#4d7cff" />
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button className="btn btn-main" onClick={onAgain}><RotateCcw size={18} />Play Again</button>
        <button className="btn" onClick={onHome}><Home size={18} />Return to Home</button>
      </div>
    </div>
  );
}
