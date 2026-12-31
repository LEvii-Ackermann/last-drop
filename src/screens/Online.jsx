import { useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowLeft, Copy, LogOut, Settings, Share2, Users, Volume2, VolumeX, WifiOff } from 'lucide-react';
import useRoom from '../hooks/useRoom.js';
import useVoice from '../hooks/useVoice.js';
import usePourSound from '../hooks/usePourSound.js';
import VoiceControls from '../components/VoiceControls.jsx';
import OnlineMatch from '../components/OnlineMatch.jsx';

export default function Online({ onHome }) {
  const room = useRoom();
  const { state, request } = room;
  const sound = usePourSound();
  const voice = useVoice(room.socket, {
    peer: state?.players.length === 2 && room.online && !room.resuming,
    host: state?.seat === 0,
    iceServers: state?.iceServers,
  });
  const [name, setName] = useState('');
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('room') || '');
  const [copied, setCopied] = useState('');
  const [menu, setMenu] = useState(false);
  const [calm, setCalm] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const exitStarted = useRef(false);

  const exit = async () => {
    if (exitStarted.current) return;
    exitStarted.current = true;
    await room.leave();
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    onHome();
  };
  const requestExit = () => {
    if (state?.players.length > 1) setConfirmLeave(true);
    else void exit();
  };
  const link = `${location.origin}${location.pathname}?room=${state?.code}`;
  const copy = (text) =>
    navigator.clipboard?.writeText(text).then(
      () => setCopied('Copied to clipboard'),
      () => setCopied(text)
    ) ?? setCopied(text);
  const share = () =>
    navigator.share ? navigator.share({ title: 'Last Drop', url: link }).catch(() => {}) : copy(link);
  const playing = state && state.phase !== 'lobby';
  const voiceIssue = voice.status === 'Voice failed' || voice.status === 'Voice unsupported' ? voice.status : '';
  const showNotice = Boolean(room.error || !room.online || room.resuming || voice.error || voice.blocked || voiceIssue);

  const view = playing ? (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <div className={`game ${calm ? 'calm' : ''}`}>
        <div className="game-shell">
          {/* Minimal studio header matching VS Computer */}
          <header className="relative mb-2.5 flex shrink-0 items-center justify-between gap-2 sm:mb-3">
            <button type="button" aria-label="Leave room" title="Leave room" className="icon-btn shrink-0" onClick={requestExit}>
              <ArrowLeft size={17} strokeWidth={1.8} />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-[0.7rem] font-medium tracking-[0.18em] text-ink/90 uppercase">
              <Users size={14} strokeWidth={1.8} className="shrink-0 text-mist" />
              <span className="truncate">VS Friend</span>
              <span className="hidden rounded-full border border-[#A7C4D9]/18 bg-[#101820]/80 px-2 py-0.5 text-[0.62rem] tracking-[0.16em] text-mist sm:inline">
                {state.code}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <VoiceControls voice={voice} compact includeAudio />
              <button
                type="button"
                aria-label={sound.muted ? 'Unmute sound effects' : 'Mute sound effects'}
                title={sound.muted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="icon-btn !size-9"
                onClick={sound.toggleMuted}
              >
                {sound.muted ? <VolumeX size={15} strokeWidth={1.8} /> : <Volume2 size={15} strokeWidth={1.8} />}
              </button>
              <button
                type="button"
                aria-label="Settings"
                aria-expanded={menu}
                className="icon-btn !size-9"
                data-active={menu ? 'true' : undefined}
                onClick={() => setMenu((v) => !v)}
              >
                <Settings size={15} strokeWidth={1.8} />
              </button>
            </div>

            <AnimatePresence>
              {menu && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="panel absolute right-0 top-12 z-30 min-w-[14rem] space-y-3 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between gap-4 text-[0.74rem] text-mist">
                    <span>Voice</span>
                    <span className="text-ink">{voice.error || voice.status}</span>
                  </div>
                  <div className="h-px bg-[#A7C4D9]/12" />
                  <label className="flex cursor-pointer items-center justify-between gap-4 text-[0.8rem] text-ink">
                    <span>Calm motion</span>
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={calm}
                      onChange={(e) => setCalm(e.target.checked)}
                    />
                  </label>
                  <div className="h-px bg-[#A7C4D9]/12" />
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 text-left text-[0.76rem] tracking-[0.08em] text-mist transition-colors hover:text-ink"
                    onClick={requestExit}
                  >
                    <LogOut size={14} />
                    <span>Leave Room</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </header>

          {/* Reconnection, error, or audio unlock notice */}
          {showNotice && (
            <div
              role="alert"
              className="mx-auto mb-1.5 inline-flex shrink-0 items-center gap-2 rounded-full border border-[#A7C4D9]/25 bg-[#101820]/90 px-3.5 py-1 text-[0.68rem] tracking-[0.08em] text-mist"
            >
              {!room.online && <WifiOff size={12} />}
              <span>{room.error || voice.error || voiceIssue || (room.resuming ? 'Restoring session…' : !room.online ? 'Reconnecting…' : 'Audio blocked')}</span>
              {voice.blocked && (
                <button
                  type="button"
                  className="ml-1 font-semibold text-[#8AC9FF] underline underline-offset-2"
                  onClick={voice.play}
                >
                  Tap to hear
                </button>
              )}
            </div>
          )}

          <OnlineMatch
            key={state.game}
            state={state}
            epoch={room.epoch}
            paused={state.paused || !room.online || room.resuming}
            request={request}
            sound={sound}
          />
        </div>
      </div>
    </MotionConfig>
  ) : (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <button type="button" aria-label={state ? 'Leave room' : 'Back to home'} className="icon-btn" onClick={requestExit}>
          <ArrowLeft size={17} strokeWidth={1.8} />
        </button>
        <span className="text-[0.72rem] font-medium tracking-[0.2em] text-mist uppercase">
          {state ? 'Waiting Lobby' : 'Play with Friend'}
        </span>
        <span className="size-10" aria-hidden="true" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="panel rounded-3xl p-6 text-center sm:p-8"
      >
        {!state ? (
          <div className="space-y-4">
            <div className="space-y-1.5 pb-1">
              <h1 className="text-2xl font-light tracking-[0.18em] text-ink uppercase">Private Match</h1>
              <p className="text-[0.84rem] text-mist/80">Enter a nickname to create or join a room.</p>
            </div>

            <input
              className="field"
              placeholder="Nickname"
              aria-label="Nickname"
              maxLength={16}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            {room.resuming && <p className="text-[0.72rem] tracking-[0.08em] text-mist/75">Restoring your saved room…</p>}
            <button
              type="button"
              className="btn btn-main w-full"
              disabled={!name.trim() || room.resuming || !room.online}
              onClick={() => request('create', { name })}
            >
              Create Room
            </button>

            <div className="flex items-center gap-3 py-1">
              <span className="h-px flex-1 bg-[#A7C4D9]/15" aria-hidden="true" />
              <span className="text-[0.65rem] font-medium tracking-[0.18em] text-mist/60 uppercase">or join</span>
              <span className="h-px flex-1 bg-[#A7C4D9]/15" aria-hidden="true" />
            </div>

            <input
              className="field uppercase tracking-[0.26em]"
              placeholder="Room code"
              aria-label="Room code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.trim())}
            />

            <button
              type="button"
              className="btn w-full"
              disabled={!name.trim() || code.length !== 6 || room.resuming || !room.online}
              onClick={() => request('join', { name, code })}
            >
              Join Room
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-[0.68rem] font-medium tracking-[0.22em] text-mist/80 uppercase">Room Code</p>
              <p className="text-4xl font-light tracking-[0.3em] text-ink sm:text-5xl">{state.code}</p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button type="button" className="btn flex-1 !min-h-[2.75rem] !text-[0.72rem]" onClick={() => copy(state.code)}>
                <Copy size={15} />
                <span>Copy Code</span>
              </button>
              <button type="button" className="btn flex-1 !min-h-[2.75rem] !text-[0.72rem]" onClick={share}>
                <Share2 size={15} />
                <span>Share Link</span>
              </button>
            </div>

            {copied && <p className="break-all text-[0.76rem] tracking-[0.06em] text-[#8AC9FF]">{copied}</p>}

            <div className="space-y-2 pt-1 text-left">
              {state.players.map((p, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-2xl border border-[#A7C4D9]/14 bg-[#06090D]/60 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`size-2.5 rounded-full ${
                        !p.connected
                          ? 'bg-[#607385]'
                          : i === state.seat
                            ? 'bg-[#258CEB] shadow-[0_0_8px_rgba(37,140,235,0.75)]'
                            : 'bg-[#A7C4D9]'
                      }`}
                    />
                    <span className="text-[0.88rem] font-medium text-ink">{p.name}</span>
                  </div>
                  <span className="text-[0.64rem] font-medium tracking-[0.16em] text-mist/75 uppercase">
                    {!p.connected ? 'Reconnecting' : i === 0 ? 'Host' : 'Ready'}
                  </span>
                </div>
              ))}

              {state.players.length < 2 && (
                <div className="flex items-center justify-between rounded-2xl border border-dashed border-[#A7C4D9]/18 bg-[#06090D]/30 px-4 py-3">
                  <span className="text-[0.84rem] text-mist/60 animate-pulse">Waiting for your friend…</span>
                </div>
              )}
            </div>

            {state.seat === 0 && (
              <button
                type="button"
                className="btn btn-main w-full"
                disabled={state.players.length < 2 || state.paused}
                onClick={() => request('start')}
              >
                Start Game
              </button>
            )}

            <div className="flex flex-col items-center gap-2 border-t border-[#A7C4D9]/12 pt-4">
              <span className="text-[0.62rem] font-medium tracking-[0.18em] text-mist/65 uppercase">Voice Chat</span>
              <VoiceControls voice={voice} includeAudio />
            </div>
          </div>
        )}

        {room.error && (
          <p role="alert" className="mt-4 text-[0.78rem] text-[#CBD8E4]">
            {room.error}
          </p>
        )}

        {!room.online && (
          <p className="mt-4 inline-flex items-center gap-1.5 text-[0.72rem] tracking-[0.1em] text-mist/75 uppercase">
            <WifiOff size={13} />
            <span>Connecting to server…</span>
          </p>
        )}
      </motion.div>

      <button
        type="button"
        className="mx-auto mt-6 inline-flex items-center gap-2 text-[0.72rem] font-medium tracking-[0.16em] text-mist/75 uppercase transition-colors hover:text-ink"
        onClick={requestExit}
      >
        <LogOut size={14} />
        <span>{state ? 'Leave Room' : 'Back'}</span>
      </button>
    </div>
  );

  return (
    <>
      {view}
      {confirmLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-room-title"
            className="panel w-full max-w-sm space-y-4 rounded-2xl p-5"
          >
            <div className="space-y-1">
              <h2 id="leave-room-title" className="text-sm font-medium tracking-[0.12em] text-ink uppercase">
                Leave this room?
              </h2>
              <p className="text-[0.8rem] leading-relaxed text-mist">
                {state?.phase !== 'lobby' || state?.seat === 0
                  ? 'Your opponent will be notified and the room will close.'
                  : 'Your opponent will be notified and can keep waiting in the room.'}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn !min-h-10 !px-4 !text-[0.68rem]" onClick={() => setConfirmLeave(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-main !min-h-10 !px-4 !text-[0.68rem]"
                onClick={() => { setConfirmLeave(false); void exit(); }}
              >
                Leave Room
              </button>
            </div>
          </section>
        </div>
      )}
      {/* Keep a single audio element mounted across lobby, game, and rematch transitions */}
      <audio ref={voice.audio} autoPlay playsInline muted={voice.deaf} />
    </>
  );
}
