import { useState } from 'react';
import { ArrowRight, Lock, RotateCcw } from 'lucide-react';
import PourStage from './PourStage.jsx';
import RevealStage from './RevealStage.jsx';
import Scoreboard from './Scoreboard.jsx';

export default function OnlineMatch({ state, epoch, paused, request, sound }) {
  const [showResults, setShowResults] = useState(false);
  const { config, players, seat, scores, last, phase, game, round } = state;
  const me = players[seat]?.name || 'You';
  const them = players[1 - seat]?.name || 'Friend';

  if (phase === 'match-finished') {
    const finalRoundMessage = last
      ? ['You won the final round', `${them} won the final round`, 'Final round tied'][last.winner ?? 2]
      : '';

    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 py-1">
        <Scoreboard
          leftName={me}
          leftScore={scores[0]}
          rightName={them}
          rightScore={scores[1]}
          target={config.targetScore}
        />

        {last && (
          <RevealStage
            leftName={me}
            rightName={them}
            leftFill={last.pours[0] / config.glassCapacity}
            rightFill={last.pours[1] / config.glassCapacity}
            winner={last.winner}
          />
        )}

        <div className="flex shrink-0 flex-col items-center gap-3 pb-2 text-center">
          {showResults ? (
            <>
              <h1 className="text-3xl font-light tracking-[0.2em] text-ink uppercase sm:text-4xl">
                {state.result}
              </h1>
              <p role="status" className="text-[0.76rem] font-medium tracking-[0.18em] text-mist uppercase">
                Final Score · {scores[0]} – {scores[1]}
              </p>
              <button
                type="button"
                className="btn btn-main w-full max-w-[19rem]"
                disabled={state.rematch[0] || paused}
                onClick={() => request('rematch')}
              >
                <RotateCcw size={16} />
                <span>
                  {state.rematch[0]
                    ? 'Waiting for Rematch'
                    : state.rematch[1]
                      ? `Accept ${them}'s Rematch`
                      : 'Rematch'}
                </span>
              </button>
              <button
                type="button"
                className="text-[0.72rem] font-medium tracking-[0.14em] text-mist/80 uppercase underline-offset-4 transition-colors hover:text-ink hover:underline"
                onClick={() => setShowResults(false)}
              >
                View final round
              </button>
            </>
          ) : (
            <>
              <p className="text-[0.8rem] font-medium tracking-[0.16em] text-ink uppercase">{finalRoundMessage}</p>
              <button
                type="button"
                className="btn btn-main w-full max-w-[19rem]"
                onClick={() => setShowResults(true)}
              >
                <span>View Results</span>
                <ArrowRight size={16} />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'round-result') {
    const waiting = state.ready[0] ? `Waiting for ${them}` : state.ready[1] ? `${them} is ready` : '';
    const message = ['You win the round', `${them} wins the round`, 'Tied round'][last?.winner ?? 2];

    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 py-1">
        <Scoreboard
          leftName={me}
          leftScore={scores[0]}
          rightName={them}
          rightScore={scores[1]}
          target={config.targetScore}
          round={round}
        />

        {last && (
          <RevealStage
            leftName={me}
            rightName={them}
            leftFill={last.pours[0] / config.glassCapacity}
            rightFill={last.pours[1] / config.glassCapacity}
            winner={last.winner}
          />
        )}

        <div className="flex shrink-0 flex-col items-center gap-3 pb-2">
          <p role="status" className="text-center text-[0.78rem] font-medium tracking-[0.16em] text-ink uppercase">
            {paused ? 'Paused while reconnecting' : waiting || message}
          </p>
          <button
            type="button"
            className="btn btn-main w-full max-w-[19rem]"
            disabled={paused || state.ready[0]}
            onClick={() => request('nextRound', { game, round })}
          >
            <span>{state.ready[0] ? 'Waiting for Friend' : 'Next Round'}</span>
            {!state.ready[0] && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    );
  }

  const amount = state.pour ?? 0;
  const baseWater = state.water + amount;
  const enough = amount >= Math.min(config.minPour, baseWater);
  const statusText = paused
    ? 'Paused while reconnecting'
    : state.submitted
      ? `Waiting for ${them}…`
      : state.pouring
        ? 'Pouring'
        : '';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Scoreboard
        leftName={me}
        leftScore={scores[0]}
        rightName={them}
        rightScore={scores[1]}
        target={config.targetScore}
        round={round}
      />

      {/* Compact hidden opponent status chip (never reveals opponent's water level) */}
      <div className="mt-2 flex shrink-0 justify-center lg:absolute lg:right-8 lg:top-32 lg:mt-0">
        <div
          className="inline-flex items-center gap-1.5 rounded-full border border-[#A7C4D9]/16 bg-[#101820]/75 px-3 py-1 text-[0.65rem] font-medium tracking-[0.14em] text-mist uppercase"
          aria-label="Opponent's glass hidden until submission"
        >
          <Lock size={11} strokeWidth={2} className={state.submitted ? 'text-[#4FA8FF]' : 'text-mist/70'} />
          <span>{state.submitted ? `Waiting for ${them}` : `${them} hidden`}</span>
        </div>
      </div>

      <div className={`flex min-h-0 flex-1 flex-col pt-1 transition-opacity ${paused ? 'pointer-events-none opacity-45' : ''}`}>
        <PourStage
          key={`${game}-${round}-${epoch}`}
          config={config}
          water={state.water}
          initial={amount}
          locked={paused || state.submitted}
          sound={sound}
          onDone={() => {}}
          onStart={() => request('pourStart', { game, round })}
          onStop={() => request('pourStop', { game, round })}
          onSubmit={() => request('submit', { game, round })}
          canSubmit={enough && !state.pouring}
          submitted={state.submitted}
          statusText={statusText}
        />
      </div>
    </div>
  );
}
