import { useState } from 'react';
import { Copy, Share2, LogOut } from 'lucide-react';
import useRoom from '../hooks/useRoom.js';
import useVoice from '../hooks/useVoice.js';
import usePourSound from '../hooks/usePourSound.js';
import VoiceControls from '../components/VoiceControls.jsx';
import OnlineMatch from '../components/OnlineMatch.jsx';

export default function Online({ onHome }) {
  const room = useRoom();
  const { state, request } = room;
  const sound = usePourSound();
  const voice = useVoice(room.socket, { peer: state?.players.length === 2 && room.online, host: state?.seat === 0, iceServers: state?.iceServers });
  const [name, setName] = useState('');
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('room') || '');
  const [copied, setCopied] = useState('');
  const exit = () => { room.leave(); history.replaceState(null, '', location.pathname); onHome(); };
  const link = `${location.origin}${location.pathname}?room=${state?.code}`;
  const copy = (text) => navigator.clipboard?.writeText(text).then(() => setCopied('Copied'), () => setCopied(text)) ?? setCopied(text);
  const share = () => (navigator.share ? navigator.share({ title: 'Last Drop', url: link }).catch(() => {}) : copy(link));
  const playing = state && state.phase !== 'lobby';

  return (
    <div className={playing ? 'game' : 'space-y-5 text-center'}>
      {!state ? (
        <>
          <h1 className="text-4xl font-extrabold">Play with a friend</h1>
          <input className="field" placeholder="Nickname" aria-label="Nickname" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn btn-main w-full" disabled={!name.trim()} onClick={() => request('create', { name })}>Create Room</button>
          <input className="field uppercase" placeholder="Room code" aria-label="Room code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.trim())} />
          <button className="btn w-full" disabled={!name.trim() || code.length !== 6} onClick={() => request('join', { name, code })}>Join Room</button>
        </>
      ) : !playing ? (
        <>
          <p className="text-5xl font-extrabold tracking-widest">{state.code}</p>
          <div className="flex justify-center gap-2">
            <button className="btn" onClick={() => copy(state.code)}><Copy size={18} />Copy Code</button>
            <button className="btn" onClick={share}><Share2 size={18} />Share Invitation Link</button>
          </div>
          <p className="break-all text-mist">{copied}</p>
          {state.players.map((p, i) => <p key={i} className="text-xl">{p.name}{i === 0 && ' (host)'}{!p.connected && ', reconnecting'}</p>)}
          {state.players.length < 2 && <p className="animate-pulse text-mist">Waiting for your friend</p>}
          {state.seat === 0 && <button className="btn btn-main w-full" disabled={state.players.length < 2 || state.paused} onClick={() => request('start')}>Start Game</button>}
        </>
      ) : (
        <>
          <div className="flex justify-end">
            <button aria-label={sound.muted ? 'Unmute sound effects' : 'Mute sound effects'} className="text-xs text-mist underline" onClick={sound.toggleMuted}>
              {sound.muted ? 'Sound effects off' : 'Sound effects on'}
            </button>
          </div>
          <OnlineMatch key={state.game} state={state} epoch={room.epoch} paused={state.paused || !room.online} request={request} sound={sound} />
        </>
      )}
      <VoiceControls voice={voice} />
      {room.error && <p role="alert" className="text-center text-coral">{room.error}</p>}
      <button className="mx-auto flex shrink-0 items-center gap-2 text-sm text-mist" onClick={exit}><LogOut size={16} />{state ? 'Leave Room' : 'Back'}</button>
    </div>
  );
}
