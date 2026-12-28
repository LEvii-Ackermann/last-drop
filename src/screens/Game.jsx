import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { LogOut, Settings } from 'lucide-react';
import { createMatch, resolveRound, nextRound, viewFor, isMatchOver } from '../game/engine.js';
import { chooseAmount } from '../game/computer.js';
import usePourSound from '../hooks/usePourSound.js';
import PourStage from '../components/PourStage.jsx';
import Glass, { Shine } from '../components/Glass.jsx';
import Score from '../components/Score.jsx';

export default function Game({ onExit, onFinish }) {
  const [match, setMatch] = useState(() => createMatch());
  const [poured, setPoured] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [menu, setMenu] = useState(false);
  const [calm, setCalm] = useState(false);
  const sound = usePourSound();
  const { config, status, last, round, players: [you, cpu] } = match;

  useEffect(() => {
    if (status !== 'choosing' || !submitted) return;
    const id = setTimeout(() => {
      const cpuPour = chooseAmount(viewFor(match, 1));
      const result = resolveRound(match, poured, cpuPour);
      setMatch(isMatchOver(result) ? nextRound(result) : result);
    }, 750);
    return () => clearTimeout(id);
  }, [match, poured, status, submitted]);

  const submit = () => {
    if (submitted || poured < Math.min(config.minPour, you.water)) return;
    setSubmitted(true);
  };
  const continueMatch = () => {
    if (status === 'over') return onFinish(match);
    setMatch(nextRound(match));
    setPoured(0);
    setSubmitted(false);
  };

  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <div className={`game ${calm ? 'calm' : ''}`}>
        <header className="relative flex shrink-0 items-center justify-between">
          <button aria-label="Exit game" className="icon" onClick={onExit}><LogOut /></button>
          <div className="flex gap-8">
            <Score name="You" score={you.score} target={config.targetScore} color="#3ee6e0" />
            <Score name="Computer" score={cpu.score} target={config.targetScore} color="#4d7cff" />
          </div>
          <div className="flex items-center">
            <button aria-label={sound.muted ? 'Unmute sound effects' : 'Mute sound effects'} className="icon text-xs" onClick={sound.toggleMuted}>{sound.muted ? 'SFX off' : 'SFX on'}</button>
            <button aria-label="Settings" aria-expanded={menu} className="icon" onClick={() => setMenu(!menu)}><Settings /></button>
          </div>
          {menu && (
            <label className="absolute right-0 top-12 z-10 flex gap-2 rounded-xl bg-[#0d2b45] p-4">
              <input type="checkbox" checked={calm} onChange={(e) => setCalm(e.target.checked)} />Calm motion
            </label>
          )}
        </header>
        <section className="relative h-[27%] shrink-0" aria-label={last ? 'Round results' : "Computer's side"}>
          <AnimatePresence mode="wait">
            {last ? (
              <motion.div key="open" className="flex h-full w-full justify-center gap-3" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                {[0, 1].map((seat) => <svg key={seat} viewBox="-65 -12 130 155" className="h-full min-w-0 flex-1">
                  <defs><Shine /></defs>
                  <Glass fill={last.pours[seat] / config.glassCapacity} color={seat ? '#4d7cff' : '#3ee6e0'} winner={last.winner === seat} />
                </svg>)}
              </motion.div>
            ) : (
              <motion.div key="shut" className="mx-auto h-full w-44 rounded-3xl border border-white/10 bg-white/5" aria-label="Hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            )}
          </AnimatePresence>
        </section>
        <p className="h-5 shrink-0 text-center text-sm" role="status">
          {(status === 'revealed' || status === 'over') && [
            status === 'over' ? 'You win the final round' : 'You win the round',
            status === 'over' ? 'Computer wins the final round' : 'Computer wins the round',
            status === 'over' ? 'The final round was tied' : 'Tied round',
          ][last.winner ?? 2]}
          {submitted && status === 'choosing' && 'Waiting for the computer'}
        </p>
        {status === 'choosing' ? (
          <PourStage key={round} config={config} water={you.water - poured} onDone={setPoured} initial={poured} locked={submitted}
            onSubmit={submit} canSubmit={poured >= Math.min(config.minPour, you.water)} submitted={submitted} sound={sound} />
        ) : (
          <>
            <div className="min-h-0 flex-1" />
            <button className="btn btn-main mx-auto w-full max-w-xs shrink-0" onClick={continueMatch}>
              {status === 'over' ? 'View Results' : 'Next Round'}
            </button>
          </>
        )}
      </div>
    </MotionConfig>
  );
}
