import { Bot, Users, Globe } from 'lucide-react';
import Glass, { Shine } from '../components/Glass.jsx';
import { DEFAULT_CONFIG as c } from '../game/config.js';

export default function Home({ onPlay, onFriend }) {
  return (
    <div className="text-center">
      <div className="mx-auto w-28"><svg viewBox="-60 -10 120 145" aria-hidden="true"><defs><Shine /></defs><Glass fill={0.4} /></svg></div>
      <h1 className="mt-4 text-6xl font-extrabold tracking-tight sm:text-8xl">Last Drop</h1>
      <p className="mx-auto mt-3 max-w-md text-mist">Pour more than your rival to take the round. Every drop you spend is gone.</p>
      <div className="mx-auto mt-8 grid max-w-xs gap-3">
        <button className="btn btn-main" onClick={onPlay}><Bot size={20} />Play vs Computer</button>
        <button className="btn" onClick={onFriend}><Users size={20} />Play with Friend</button>
        <button className="btn" disabled><Globe size={20} />Play Online (Coming Soon)</button>
      </div>
      <details className="mx-auto mt-8 max-w-md text-left">
        <summary className="cursor-pointer text-center font-semibold">How to Play</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-mist">
          <li>Press and hold your bottle, or the button, to pour. Let go to commit. You get one pour per round.</li>
          <li>Even a quick tap spills a little. The pour also stops if your glass is full.</li>
          <li>Glasses are revealed together. The fuller one scores. Equal pours score nothing.</li>
          <li>First to {c.targetScore} rounds wins. Your bottle never refills. If both run dry, the higher score wins.</li>
        </ol>
      </details>
    </div>
  );
}
