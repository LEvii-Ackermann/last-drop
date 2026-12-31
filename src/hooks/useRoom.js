import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const KEY = 'lastdrop-token';
export default function useRoom() {
  const socket = useRef(null);
  const leaving = useRef(false);
  const replaced = useRef(false);
  const leavePromise = useRef(null);
  const activeToken = useRef(localStorage.getItem(KEY) || '');
  const requestEpoch = useRef(0);
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(false);
  const [resuming, setResuming] = useState(() => Boolean(localStorage.getItem(KEY)));
  const [epoch, setEpoch] = useState(0); // bumps to reset the pour stage after resync

  const request = (event, data) => {
    if (leaving.current || replaced.current) return;
    if (!socket.current?.connected) return setError('Not connected. Retrying…');
    setError('');
    const requestId = ['create', 'join'].includes(event) ? ++requestEpoch.current : requestEpoch.current;
    socket.current.timeout(8000).emit(event, data ?? {}, (timeout, res) => {
      if (leaving.current || replaced.current) return;
      if (timeout || !res || res.error) { setError(res?.error || 'No response from server.'); setEpoch((e) => e + 1); }
      if (res?.token && requestId === requestEpoch.current) {
        activeToken.current = res.token;
        localStorage.setItem(KEY, res.token);
      }
    });
  };
  useEffect(() => {
    const url = import.meta.env.DEV ? import.meta.env.VITE_SERVER_URL || undefined : undefined;
    const s = (socket.current = io(url, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelayMax: 5000,
    }));
    const forget = (reason, token = activeToken.current) => {
      if (token && localStorage.getItem(KEY) !== token) return;
      if (!token || activeToken.current === token) activeToken.current = '';
      localStorage.removeItem(KEY);
      setState(null);
      setResuming(false);
      setError(reason);
    };
    s.on('connect', () => {
      setOnline(true);
      setError('');
      if (leaving.current || replaced.current) return;
      const token = localStorage.getItem(KEY);
      if (!token) {
        setResuming(false);
        activeToken.current = '';
        return;
      }
      const resumeId = ++requestEpoch.current;
      activeToken.current = token;
      setResuming(true);
      s.timeout(8000).emit('resume', { token }, (timeout, res) => {
        if (leaving.current || replaced.current || resumeId !== requestEpoch.current
          || localStorage.getItem(KEY) !== token) return;
        setResuming(false);
        if (timeout) {
          setError('Could not confirm your saved room. It will retry after reconnect.');
          return;
        }
        if (!res || res.error) {
          forget(res?.error || 'The room session could not be restored.', token);
          return;
        }
        setEpoch((e) => e + 1);
      });
    });
    s.on('disconnect', () => {
      setOnline(false);
      setResuming(Boolean(localStorage.getItem(KEY)));
    });
    s.on('connect_error', () => { if (!leaving.current) setError('Cannot reach the game server.'); });
    s.on('state', (nextState) => {
      if (!leaving.current && !replaced.current) setState(nextState);
    });
    s.on('closed', (reason) => {
      if (!leaving.current && !replaced.current) forget(reason);
    });
    s.on('replaced', () => {
      replaced.current = true;
      setOnline(false);
      setResuming(false);
      setError('This room session is active in another tab.');
    });
    const onStorage = (event) => {
      if (event.key !== KEY || !activeToken.current || event.newValue === activeToken.current) return;
      replaced.current = true;
      setState(null);
      setOnline(false);
      setResuming(false);
      setError('This room session changed in another tab.');
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      s.disconnect();
    };
  }, []);
  const leave = () => {
    if (leavePromise.current) return leavePromise.current;
    if (replaced.current) return Promise.resolve();
    leaving.current = true;
    const hasRoom = Boolean(localStorage.getItem(KEY) || state);
    localStorage.removeItem(KEY);
    activeToken.current = '';
    requestEpoch.current += 1;
    const s = socket.current;
    if (!s || (!hasRoom && !s.connected)) return Promise.resolve();
    leavePromise.current = new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(fallback);
        resolve();
      };
      const fallback = setTimeout(finish, 1000);
      s.timeout(1000).emit('leave', {}, finish);
    });
    return leavePromise.current;
  };
  return { socket, state, error, online, resuming, epoch, request, leave };
}
