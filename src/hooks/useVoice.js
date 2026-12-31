import { useEffect, useRef, useState } from 'react';

// Host is the only offerer, so offers can never collide.
export default function useVoice(socket, { peer, host, iceServers }) {
  const audio = useRef(null), pc = useRef(null), track = useRef(null), stream = useRef(null), alive = useRef(true), asking = useRef(false);
  const iceServersRef = useRef(iceServers);
  const [mic, setMic] = useState(false);
  const [deaf, setDeaf] = useState(false);
  const [status, setStatus] = useState('Voice waiting');
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const play = () => {
    const element = audio.current;
    if (element) element.play().then(() => setBlocked(false), () => setBlocked(true));
  };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stream.current?.getTracks().forEach((item) => item.stop());
      stream.current = null;
      track.current?.stop();
      track.current = null;
      pc.current?.close();
      pc.current = null;
    };
  }, []);

  useEffect(() => {
    if (peer) return;
    stream.current?.getTracks().forEach((item) => item.stop());
    stream.current = null;
    track.current?.stop();
    track.current = null;
    setMic(false);
  }, [peer]);

  useEffect(() => { iceServersRef.current = iceServers; }, [iceServers]);

  useEffect(() => {
    const s = socket.current;
    if (!peer || !s) return;
    if (!window.RTCPeerConnection) return setStatus('Voice unsupported');
    let id = null, queue = [], chain = Promise.resolve(), lastOfferAt = 0;
    const signal = (data) => {
      if (!s.connected) return;
      s.timeout(5000).emit('signal', data, (timeout, result) => {
        if (timeout || result?.error) {
          setStatus('Voice reconnecting');
          setError('Voice signalling unavailable. You can still play.');
        }
      });
    };
    const make = (newId) => {
      pc.current?.close();
      id = newId;
      const c = (pc.current = new RTCPeerConnection({ iceServers: iceServersRef.current }));
      c.onicecandidate = (e) => e.candidate && signal({ id: newId, candidate: e.candidate });
      c.ontrack = (e) => {
        if (!audio.current) return;
        audio.current.srcObject = new MediaStream([e.track]);
        play();
      };
      c.onconnectionstatechange = () => {
        setStatus({ connected: 'Voice connected', failed: 'Voice failed', disconnected: 'Voice reconnecting' }[c.connectionState] || 'Voice connecting');
        if (c.connectionState === 'failed') {
          if (host) c.restartIce();
          else signal({ hello: true });
        }
      };
      return c;
    };
    const describe = async (c) => { await c.setLocalDescription(); signal({ id, description: c.localDescription }); };
    async function handle(msg) {
      if (msg.hello) {
        if (!host) return msg.reply ? null : signal({ hello: true, reply: true });
        if (Date.now() - lastOfferAt < 1000) return;
        lastOfferAt = Date.now();
        const c = make(crypto.randomUUID());
        c.onnegotiationneeded = () => describe(c).catch(() => setStatus('Voice failed'));
        const { sender } = c.addTransceiver('audio', { direction: 'sendrecv' });
        await sender.replaceTrack(track.current);
      } else if (msg.description) {
        if (!host && msg.id !== id) { make(msg.id); queue = queue.filter((q) => q.id === msg.id); }
        const c = pc.current;
        if (!c || msg.id !== id) return;
        await c.setRemoteDescription(msg.description);
        if (msg.description.type === 'offer') {
          const t = c.getTransceivers()[0];
          t.direction = 'sendrecv';
          await t.sender.replaceTrack(track.current);
          await describe(c);
        }
        for (const q of queue.splice(0)) if (q.id === id) await c.addIceCandidate(q.candidate);
      } else if (msg.candidate) {
        if (msg.id === id && pc.current?.remoteDescription) await pc.current.addIceCandidate(msg.candidate);
        else if (queue.length < 64) queue.push(msg);
      }
    }
    const receive = (msg) => { chain = chain.then(() => handle(msg)).catch(() => setStatus('Voice failed')); };
    const connected = () => signal({ hello: true });
    const disconnected = () => setStatus('Voice reconnecting');
    s.on('signal', receive);
    s.on('connect', connected);
    s.on('disconnect', disconnected);
    if (s.connected) connected();
    return () => {
      s.off('signal', receive);
      s.off('connect', connected);
      s.off('disconnect', disconnected);
      pc.current?.close();
      pc.current = null;
      setStatus('Voice waiting');
    };
  }, [peer, host]);

  async function toggleMic() {
    play();
    if (track.current) { track.current.enabled = !mic; return setMic(!mic); }
    if (asking.current) return;
    asking.current = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access is unsupported.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const t = stream.getAudioTracks()[0];
      if (!alive.current) return t.stop();
      stream.current = stream;
      track.current = t;
      await pc.current?.getTransceivers()[0]?.sender.replaceTrack(t);
      setMic(true);
      setError('');
    } catch {
      setError(window.isSecureContext ? 'Microphone unavailable. You can still play.' : 'Microphone needs HTTPS or localhost.');
    } finally { asking.current = false; }
  }
  return { audio, mic, deaf, status, error, blocked, play, toggleMic, toggleDeaf: () => setDeaf(!deaf) };
}
