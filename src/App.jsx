import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import Home from './screens/Home.jsx';
import Game from './screens/Game.jsx';
import Online from './screens/Online.jsx';
import Result from './screens/Result.jsx';

export default function App() {
  const [screen, setScreen] = useState(() => ({
    name: location.search.includes('room=') || sessionStorage.getItem('lastdrop-token') ? 'online' : 'home',
  }));
  const [matchId, setMatchId] = useState(0);
  const play = () => {
    setMatchId((n) => n + 1);
    setScreen({ name: 'game' });
  };
  const home = () => setScreen({ name: 'home' });

  const isGame = screen.name === 'game';

  return (
    <MotionConfig reducedMotion="user">
      <main className={isGame ? 'studio-backdrop min-h-dvh w-full' : 'studio-backdrop flex min-h-dvh w-full flex-col'}>
        {screen.name === 'home' && <Home onPlay={play} onFriend={() => setScreen({ name: 'online' })} />}
        {screen.name === 'online' && <Online onHome={home} />}
        {screen.name === 'game' && (
          <Game key={matchId} onExit={home} onFinish={(match) => setScreen({ name: 'result', match })} />
        )}
        {screen.name === 'result' && <Result match={screen.match} onAgain={play} onHome={home} />}
      </main>
    </MotionConfig>
  );
}
