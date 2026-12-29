import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';

export default function VoiceControls({ voice, compact = false }) {
  return (
    <div className={`flex shrink-0 flex-wrap items-center justify-center gap-2 ${compact ? '' : 'pt-1'}`}>
      <button
        type="button"
        className={compact ? 'icon-btn !size-9' : 'icon-btn'}
        data-active={voice.mic ? 'true' : undefined}
        aria-label={voice.mic ? 'Mute microphone' : 'Turn on microphone'}
        title={voice.mic ? 'Mute microphone' : 'Turn on microphone'}
        onClick={voice.toggleMic}
      >
        {voice.mic ? <Mic size={16} strokeWidth={1.8} /> : <MicOff size={16} strokeWidth={1.8} />}
      </button>
      <button
        type="button"
        className={compact ? 'icon-btn !size-9' : 'icon-btn'}
        data-active={!voice.deaf ? 'true' : undefined}
        aria-label={voice.deaf ? 'Unmute opponent' : 'Mute opponent'}
        title={voice.deaf ? 'Unmute opponent' : 'Mute opponent'}
        onClick={voice.toggleDeaf}
      >
        {voice.deaf ? <VolumeX size={16} strokeWidth={1.8} /> : <Volume2 size={16} strokeWidth={1.8} />}
      </button>
      {(voice.error || voice.status) && !compact && (
        <span role="status" className="text-[0.7rem] tracking-[0.06em] text-mist/85">
          {voice.error || voice.status}
        </span>
      )}
      {voice.blocked && !compact && (
        <button type="button" className="btn btn-subtle !min-h-0 !px-3 !py-1 !text-[0.65rem]" onClick={voice.play}>
          Tap to hear
        </button>
      )}
      <audio ref={voice.audio} autoPlay playsInline muted={voice.deaf} />
    </div>
  );
}
