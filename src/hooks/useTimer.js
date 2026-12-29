import { useCallback, useEffect, useRef, useState } from 'react';
import { TimestampTimer } from '../lib/timerEngine.js';

const timestamp = () => globalThis.performance?.now?.() ?? Date.now();

/**
 * A single timestamp based timer. The interval only refreshes the display;
 * elapsed time is always calculated from monotonic timestamps, so throttled tabs catch up.
 */
export function useTimer(initialSeconds, mode = 'countdown', onComplete) {
  const [milliseconds, setMilliseconds] = useState(() => Number.isFinite(Number(initialSeconds)) ? Math.max(0, Number(initialSeconds)) * 1000 : 0);
  const [running, setRunning] = useState(false);
  const timerRef = useRef(null);
  if (timerRef.current === null) timerRef.current = new TimestampTimer(initialSeconds, mode);
  const onCompleteRef = useRef(onComplete);
  const initialSecondsRef = useRef(initialSeconds);

  onCompleteRef.current = onComplete;

  const start = useCallback(() => {
    if (!timerRef.current.start(timestamp())) return false;
    setRunning(true);
    return true;
  }, []);

  const pause = useCallback(() => {
    const result = timerRef.current.pause(timestamp());
    setRunning(false);
    setMilliseconds(result.milliseconds);
    if (result.completed) onCompleteRef.current?.();
  }, []);

  const reset = useCallback((nextSeconds = initialSeconds) => {
    const next = timerRef.current.reset(nextSeconds);
    setRunning(false);
    setMilliseconds(next);
  }, [initialSeconds]);

  useEffect(() => {
    if (initialSecondsRef.current !== initialSeconds) {
      initialSecondsRef.current = initialSeconds;
      const next = timerRef.current.reset(initialSeconds);
      setRunning(false);
      setMilliseconds(next);
    }
  }, [initialSeconds]);

  const refresh = useCallback(() => {
    const now = timestamp();
    if (!timerRef.current.running) return;
    const remaining = timerRef.current.read(now);
    setMilliseconds(remaining);
    if (timerRef.current.finishIfElapsed(now)) {
      setRunning(false);
      setMilliseconds(0);
      onCompleteRef.current?.();
    }
  }, []);

  useEffect(() => {
    if (!running) return undefined;
    const intervalId = window.setInterval(refresh, mode === 'stopwatch' ? 35 : 100);
    const handleVisibility = () => refresh();
    document.addEventListener('visibilitychange', handleVisibility);
    refresh();
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [running, mode, refresh]);

  const seconds = mode === 'stopwatch'
    ? Math.floor(milliseconds / 1000)
    : Math.ceil(milliseconds / 1000);

  return { milliseconds, seconds, running, start, pause, reset };
}
