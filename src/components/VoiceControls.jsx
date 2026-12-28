import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';

export default function VoiceControls({ voice }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 text-xs text-mist">
      <button className="icon" aria-label={voice.mic ? 'Mute microphone' : 'Turn on microphone'} onClick={voice.toggleMic}>{voice.mic ? <Mic /> : <MicOff />}</button>
      <button className="icon" aria-label={voice.deaf ? 'Unmute opponent' : 'Mute opponent'} onClick={voice.toggleDeaf}>{voice.deaf ? <VolumeX /> : <Volume2 />}</button>
      <span role="status">{voice.error || voice.status}</span>
      {voice.blocked && <button className="underline" onClick={voice.play}>Tap to hear</button>}
      <audio ref={voice.audio} autoPlay playsInline muted={voice.deaf} />
    </div>
  );
}
