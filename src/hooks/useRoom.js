import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const KEY = 'lastdrop-token';
export default function useRoom() {
  const socket = useRef(null);
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(false);
  const [epoch, setEpoch] = useState(0); // bumps to reset the pour stage after resync

  const request = (event, data) => {
    if (!socket.current?.connected) return setError('Not connected. Retrying…');
    setError('');
    socket.current.timeout(8000).emit(event, data ?? {}, (timeout, res) => {
      if (timeout || !res || res.error) { setError(res?.error || 'No response from server.'); setEpoch((e) => e + 1); }
      if (res?.token) sessionStorage.setItem(KEY, res.token);
    });
  };
  useEffect(() => {
    const url = import.meta.env.DEV ? import.meta.env.VITE_SERVER_URL || undefined : undefined;
    const s = (socket.current = io(url, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelayMax: 5000,
    }));
    const forget = (reason) => { sessionStorage.removeItem(KEY); setState(null); setError(reason); };
    s.on('connect', () => {
      setOnline(true);
      setError('');
      const token = sessionStorage.getItem(KEY);
      if (token) s.emit('resume', { token }, (res) => (res.error ? forget(res.error) : setEpoch((e) => e + 1)));
    });
    s.on('disconnect', () => setOnline(false));
    s.on('connect_error', () => setError('Cannot reach the game server.'));
    s.on('state', setState);
    s.on('closed', forget);
    return () => s.disconnect();
  }, []);
  const leave = () => { request('leave'); sessionStorage.removeItem(KEY); setState(null); };
  return { socket, state, error, online, epoch, request, leave };
}
