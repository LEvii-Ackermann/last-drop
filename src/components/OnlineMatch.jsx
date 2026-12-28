import { useState } from 'react';
import PourStage from './PourStage.jsx';
import Glass, { Shine } from './Glass.jsx';
import Score from './Score.jsx';

function ResultGlass({ fill, color, winner }) {
  return <svg viewBox="-65 -12 130 155" className="h-full min-w-0 flex-1">
    <defs><Shine /></defs>
    <Glass fill={fill} color={color} winner={winner} />
  </svg>;
}

export default function OnlineMatch({ state, epoch, paused, request, sound }) {
  const [showResults, setShowResults] = useState(false);
  const { config, players, seat, scores, last, phase, game, round } = state;
  const them = players[1 - seat]?.name;
  const score = <div className="flex justify-center gap-8">
    <Score name={players[seat].name} score={scores[0]} target={config.targetScore} color="#3ee6e0" />
    <Score name={them} score={scores[1]} target={config.targetScore} color="#4d7cff" />
  </div>;
  const resultGlasses = last && <div className="flex h-[25%] min-h-28 w-full justify-center gap-3">
    <ResultGlass fill={last.pours[0] / config.glassCapacity} color="#3ee6e0" winner={last.winner === 0} />
    <ResultGlass fill={last.pours[1] / config.glassCapacity} color="#4d7cff" winner={last.winner === 1} />
  </div>;

  if (phase === 'match-finished') return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
      {showResults ? <h1 className="text-4xl font-extrabold">{state.result}</h1> : <p className="text-xl font-bold">
        {last ? ['You won the final round', `${them} won the final round`, 'The final round was tied'][last.winner ?? 2] : ''}
      </p>}
      {score}
      {resultGlasses}
      {showResults ? (
        <>
          <p role="status" className="text-center text-mist">Final score · {scores[0]}–{scores[1]}</p>
          <button className="btn" disabled={state.rematch[0] || paused} onClick={() => request('rematch')}>
            {state.rematch[0] ? 'Waiting for rematch' : state.rematch[1] ? `Accept ${them}'s rematch` : 'Rematch'}
          </button>
          <button className="text-sm text-mist underline" onClick={() => setShowResults(false)}>View final round</button>
        </>
      ) : <button className="btn btn-main" onClick={() => setShowResults(true)}>View Results</button>}
    </div>
  );

  if (phase === 'round-result') {
    const waiting = state.ready[0] ? `Waiting for ${them}` : state.ready[1] ? `${them} is ready` : '';
    const message = ['You win the round', `${them} wins the round`, 'Tied round'][last?.winner ?? 2];
    return (
      <>
        {score}
        {resultGlasses}
        <p role="status" className="h-5 shrink-0 text-center text-sm">{paused ? 'Paused while reconnecting' : waiting || message}</p>
        <div className="min-h-0 flex-1" />
        <button className="btn btn-main mx-auto w-full max-w-xs shrink-0" disabled={paused || state.ready[0]}
          onClick={() => request('nextRound', { game, round })}>
          {state.ready[0] ? 'Waiting for your friend' : 'Next Round'}
        </button>
      </>
    );
  }

  const amount = state.pour ?? 0;
  const baseWater = state.water + amount;
  const enough = amount >= Math.min(config.minPour, baseWater);
  return (
    <>
      {score}
      <div className="relative flex h-[20%] shrink-0 items-center justify-center">
        <div className="h-full w-44 rounded-3xl border border-white/10 bg-white/5" aria-label="Opponent's glass hidden until submission" />
      </div>
      <p role="status" className="h-5 shrink-0 text-center text-sm">
        {paused ? 'Paused while reconnecting' : state.submitted ? `Waiting for ${them}` : state.pouring ? 'Pouring' : ''}
      </p>
      <div className={`flex min-h-0 flex-1 flex-col ${paused ? 'pointer-events-none opacity-40' : ''}`}>
        <PourStage key={`${game}-${round}-${epoch}`} config={config} water={state.water} initial={amount} locked={paused || state.submitted}
          sound={sound} onDone={() => {}} onStart={() => request('pourStart', { game, round })}
          onStop={() => request('pourStop', { game, round })} onSubmit={() => request('submit', { game, round })}
          canSubmit={enough && !state.pouring} submitted={state.submitted} />
      </div>
    </>
  );
}
