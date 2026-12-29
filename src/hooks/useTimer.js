import { useCallback, useEffect, useRef, useState } from 'react';
import { TimestampTimer } from '../lib/timerEngine.js';
import { createCompletionId, loadTimerState, saveTimerState } from '../storage/timerStorage.js';

const timestamp = () => Date.now();

/**
 * A timestamp based timer. The interval only refreshes the display; persisted epoch
 * timestamps let timers catch up after tab throttling, refreshes, and browser restarts.
 */
export function useTimer(initialSeconds, mode = 'countdown', onComplete, options = {}) {
  const { storageType = mode, restoredState, metadata = {} } = options;
  const defaultsRef = useRef(null);
  if (defaultsRef.current === null) {
    const durationMs = Number.isFinite(Number(initialSeconds)) ? Math.max(0, Number(initialSeconds)) * 1000 : 0;
    const initial = storageType === 'stopwatch'
      ? { type: 'stopwatch', elapsedMs: 0, running: false, startedAt: null }
      : { type: storageType, durationMs: Math.max(durationMs, 1), remainingMs: durationMs, running: false, deadline: null,
        ...(storageType === 'pomodoro' ? { sessionType: 'focus', cycle: 0, completionId: null } : {}) };
    defaultsRef.current = restoredState ?? loadTimerState(storageType, initial);
  }
  const initialState = defaultsRef.current;
  const timerRef = useRef(null);
  if (timerRef.current === null) {
    const startingMs = storageType === 'stopwatch' ? initialState.elapsedMs : initialState.remainingMs;
    timerRef.current = new TimestampTimer((startingMs ?? 0) / 1000, mode);
    if (initialState.running) {
      timerRef.current.startedAt = storageType === 'stopwatch' ? initialState.startedAt : Date.now();
    }
  }
  const [milliseconds, setMilliseconds] = useState(() => storageType === 'stopwatch' ? initialState.elapsedMs : initialState.remainingMs);
  const [running, setRunning] = useState(initialState.running);
  const onCompleteRef = useRef(onComplete);
  const initialSecondsRef = useRef(initialSeconds);
  const durationMsRef = useRef(initialState.durationMs ?? Math.max(0, Number(initialSeconds) || 0) * 1000);
  const metadataRef = useRef({
    ...(storageType === 'pomodoro' ? { sessionType: initialState.sessionType, cycle: initialState.cycle, completionId: initialState.completionId } : {}),
    ...metadata,
  });

  onCompleteRef.current = onComplete;

  const persist = useCallback((now = timestamp()) => {
    const timer = timerRef.current;
    if (storageType === 'stopwatch') {
      return saveTimerState(storageType, {
        elapsedMs: timer.running ? timer.accumulatedMs : timer.read(now),
        running: timer.running,
        startedAt: timer.running ? timer.startedAt : null,
      });
    }
    const remainingMs = timer.read(now);
    return saveTimerState(storageType, {
      durationMs: durationMsRef.current,
      remainingMs,
      running: timer.running,
      deadline: timer.running ? now + remainingMs : null,
      ...metadataRef.current,
    });
  }, [storageType]);

  const setMetadata = useCallback((nextMetadata) => {
    metadataRef.current = { ...metadataRef.current, ...nextMetadata };
    persist();
  }, [persist]);

  const start = useCallback(() => {
    const now = timestamp();
    if (!timerRef.current.start(now)) return false;
    if (storageType === 'pomodoro' && metadataRef.current.sessionType === 'focus' && !metadataRef.current.completionId) {
      metadataRef.current = { ...metadataRef.current, completionId: createCompletionId(now) };
    }
    setRunning(true);
    persist(now);
    return true;
  }, [persist, storageType]);

  const pause = useCallback(() => {
    const now = timestamp();
    const result = timerRef.current.pause(now);
    setRunning(false);
    setMilliseconds(result.milliseconds);
    persist(now);
    if (result.completed) onCompleteRef.current?.(metadataRef.current);
  }, [persist]);

  const reset = useCallback((nextSeconds = initialSeconds) => {
    const next = timerRef.current.reset(nextSeconds);
    durationMsRef.current = Math.max(0, Number(nextSeconds) || 0) * 1000;
    if (storageType === 'pomodoro') metadataRef.current = { ...metadataRef.current, completionId: null };
    setRunning(false);
    setMilliseconds(next);
    persist();
  }, [initialSeconds, persist, storageType]);

  useEffect(() => {
    if (initialSecondsRef.current !== initialSeconds) {
      initialSecondsRef.current = initialSeconds;
      const next = timerRef.current.reset(initialSeconds);
      durationMsRef.current = Math.max(0, Number(initialSeconds) || 0) * 1000;
      setRunning(false);
      setMilliseconds(next);
      persist();
    }
  }, [initialSeconds, persist]);

  const refresh = useCallback(() => {
    const now = timestamp();
    if (!timerRef.current.running) return;
    const remaining = timerRef.current.read(now);
    setMilliseconds(remaining);
    if (timerRef.current.finishIfElapsed(now)) {
      setRunning(false);
      setMilliseconds(0);
      persist(now);
      onCompleteRef.current?.(metadataRef.current);
    }
  }, [persist]);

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

  return { milliseconds, seconds, running, start, pause, reset, setMetadata };
}
