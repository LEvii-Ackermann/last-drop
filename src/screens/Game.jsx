import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowLeft, ArrowRight, Lock, Monitor, Settings, Volume2, VolumeX } from 'lucide-react';
import { createMatch, resolveRound, nextRound, viewFor, isMatchOver } from '../game/engine.js';
import { chooseAmount } from '../game/computer.js';
import usePourSound from '../hooks/usePourSound.js';
import PourStage from '../components/PourStage.jsx';
import RevealStage from '../components/RevealStage.jsx';
import Scoreboard from '../components/Scoreboard.jsx';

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

  const revealMessage =
    (status === 'revealed' || status === 'over') &&
    [
      status === 'over' ? 'You win the final round' : 'You win the round',
      status === 'over' ? 'Computer wins the final round' : 'Computer wins the round',
      status === 'over' ? 'Final round tied' : 'Tied round',
    ][last.winner ?? 2];

  const statusText = submitted && status === 'choosing' ? 'Waiting for computer…' : '';

  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <div className={`game ${calm ? 'calm' : ''}`}>
        <div className="game-shell">
          {/* Minimal studio header */}
          <header className="relative mb-2.5 flex shrink-0 items-center justify-between gap-2 sm:mb-3">
            <button type="button" aria-label="Exit game" className="icon-btn shrink-0" onClick={onExit}>
              <ArrowLeft size={17} strokeWidth={1.8} />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-[0.72rem] font-medium tracking-[0.2em] text-ink/90 uppercase">
              <Monitor size={14} strokeWidth={1.8} className="shrink-0 text-mist" />
              <span className="truncate">VS Computer</span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label={sound.muted ? 'Unmute sound effects' : 'Mute sound effects'}
                title={sound.muted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="icon-btn"
                onClick={sound.toggleMuted}
              >
                {sound.muted ? <VolumeX size={16} strokeWidth={1.8} /> : <Volume2 size={16} strokeWidth={1.8} />}
              </button>
              <button
                type="button"
                aria-label="Settings"
                aria-expanded={menu}
                className="icon-btn"
                data-active={menu ? 'true' : undefined}
                onClick={() => setMenu((v) => !v)}
              >
                <Settings size={16} strokeWidth={1.8} />
              </button>
            </div>

            <AnimatePresence>
              {menu && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="panel absolute right-0 top-12 z-30 min-w-[13rem] rounded-2xl p-4"
                >
                  <label className="flex cursor-pointer items-center justify-between gap-4 text-[0.8rem] text-ink">
                    <span>Calm motion</span>
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={calm}
                      onChange={(e) => setCalm(e.target.checked)}
                    />
                  </label>
                </motion.div>
              )}
            </AnimatePresence>
          </header>

          {/* Compact Scoreboard pill + Round pill */}
          <Scoreboard
            leftName="You"
            leftScore={you.score}
            rightName="CPU"
            rightScore={cpu.score}
            target={config.targetScore}
            round={round}
            isCpu
          />

          {/* Compact hidden opponent status chip (never reveals water level) */}
          {status === 'choosing' && (
            <div className="mt-2 flex shrink-0 justify-center lg:absolute lg:right-8 lg:top-32 lg:mt-0">
              <div
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A7C4D9]/16 bg-[#101820]/75 px-3 py-1 text-[0.65rem] font-medium tracking-[0.14em] text-mist uppercase"
                aria-label="Computer's glass hidden until reveal"
              >
                <Lock size={11} strokeWidth={2} className={submitted ? 'text-[#4FA8FF]' : 'text-mist/70'} />
                <span>{submitted ? 'CPU choosing…' : 'CPU hidden'}</span>
              </div>
            </div>
          )}

          {/* Main Stage: active pouring OR revealed round glasses */}
          <div className="flex min-h-0 flex-1 flex-col pt-1">
            {status === 'choosing' ? (
              <PourStage
                key={round}
                config={config}
                water={you.water - poured}
                onDone={setPoured}
                initial={poured}
                locked={submitted}
                onSubmit={submit}
                canSubmit={poured >= Math.min(config.minPour, you.water)}
                submitted={submitted}
                sound={sound}
                statusText={statusText}
              />
            ) : (
              <div className="flex min-h-0 flex-1 flex-col justify-between gap-3 py-2">
                <RevealStage
                  leftName="You"
                  rightName="CPU"
                  leftFill={last.pours[0] / config.glassCapacity}
                  rightFill={last.pours[1] / config.glassCapacity}
                  winner={last.winner}
                />
                <div className="flex shrink-0 flex-col items-center gap-3 pb-1">
                  <p className="text-center text-[0.8rem] font-medium tracking-[0.16em] text-ink uppercase" role="status">
                    {revealMessage}
                  </p>
                  <button
                    type="button"
                    className="btn btn-main w-full max-w-[19rem]"
                    onClick={continueMatch}
                  >
                    <span>{status === 'over' ? 'View Results' : 'Next Round'}</span>
                    <ArrowRight size={16} strokeWidth={2} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
