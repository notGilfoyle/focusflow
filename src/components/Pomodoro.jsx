import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer.js';
import { getNextPomodoroMode } from '../lib/timerEngine.js';
import { loadTimerState } from '../storage/timerStorage.js';
import Icon from './Icon.jsx';
import TimerControls from './TimerControls.jsx';

const modes = [{ id: 'focus', label: 'Focus' }, { id: 'short', label: 'Short break' }, { id: 'long', label: 'Long break' }];
const format = (value) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

export default function Pomodoro({ durations, completedSessions, onFocusComplete, onComplete, onRegisterActions }) {
  const [restoredState] = useState(() => loadTimerState('pomodoro', {
    type: 'pomodoro', durationMs: durations.focus * 60_000, remainingMs: durations.focus * 60_000,
    running: false, deadline: null, sessionType: 'focus', cycle: completedSessions % 4, completionId: null,
  }));
  const [mode, setMode] = useState(restoredState.sessionType);
  const [length, setLength] = useState(restoredState.durationMs / 1000);
  const [cycleProgress, setCycleProgress] = useState(restoredState.cycle);
  const [announcement, setAnnouncement] = useState('');
  const transitionRef = useRef(null);
  const timerRef = useRef(null);

  const complete = useCallback(({ completionId } = {}) => {
    if (mode === 'focus') {
      const { mode: nextMode } = getNextPomodoroMode(mode, completedSessions);
      onFocusComplete?.({ type: 'focus', duration: Math.round(length / 60), completedAt: new Date().toISOString(), id: completionId });
      const nextCycle = (cycleProgress + 1) % 4;
      setCycleProgress(nextCycle);
      const nextLabel = nextMode === 'long' ? 'Long break' : 'Short break';
      const message = `Focus session complete. ${nextLabel} starting.`;
      onComplete?.(message);
      setMode(nextMode);
      const nextLength = durations[nextMode] * 60;
      setLength(nextLength);
      setAnnouncement(message);
      timerRef.current?.setMetadata({ sessionType: nextMode, cycle: nextCycle, completionId: null });
      timerRef.current?.reset(nextLength);
      transitionRef.current = window.setTimeout(() => {
        timerRef.current?.start();
        setAnnouncement(`${nextLabel} is underway.`);
      }, 900);
      return;
    }

    const message = `${mode === 'short' ? 'Short' : 'Long'} break complete. Focus session starting.`;
    onComplete?.(message);
    setMode('focus');
    const nextLength = durations.focus * 60;
    setLength(nextLength);
    setAnnouncement(message);
    timerRef.current?.setMetadata({ sessionType: 'focus', completionId: null });
    timerRef.current?.reset(nextLength);
    transitionRef.current = window.setTimeout(() => {
      timerRef.current?.start();
      setAnnouncement('Focus session is underway.');
    }, 900);
  }, [mode, completedSessions, cycleProgress, length, onFocusComplete, onComplete, durations]);

  const timer = useTimer(length, 'countdown', complete, {
    storageType: 'pomodoro', restoredState,
    metadata: { sessionType: mode, cycle: cycleProgress },
  });
  timerRef.current = timer;
  const progress = useMemo(() => length ? ((length - timer.seconds) / length) * 100 : 0, [length, timer.seconds]);
  const cancelTransition = () => {
    if (transitionRef.current !== null) window.clearTimeout(transitionRef.current);
    transitionRef.current = null;
  };
  const chooseMode = (next) => {
    cancelTransition();
    setAnnouncement('');
    setMode(next);
    const nextLength = durations[next] * 60;
    setLength(nextLength);
    timer.setMetadata({ sessionType: next, completionId: null });
    timer.reset(nextLength);
  };
  const reset = () => {
    cancelTransition();
    setAnnouncement('');
    const nextLength = durations[mode] * 60;
    setLength(nextLength);
    timer.reset(nextLength);
  };

  useEffect(() => () => cancelTransition(), []);

  const currentSession = cycleProgress + 1;
  const modeLabel = modes.find((item) => item.id === mode)?.label;

  return <section className="tool-panel focus-panel" aria-labelledby="focus-heading">
    <div className="panel-heading"><div><span className="eyebrow">MAKE SPACE FOR WHAT MATTERS</span><h2 id="focus-heading">Stay in the moment.</h2></div><span className="session-tag"><span className="live-dot" /> SESSION {String(currentSession).padStart(2, '0')}</span></div>
    <div className="mode-switch" role="group" aria-label="Timer mode">{modes.map((item) => <button key={item.id} aria-pressed={mode === item.id} className={mode === item.id ? 'selected' : ''} onClick={() => chooseMode(item.id)}>{item.label}</button>)}</div>
    <div className="pomodoro-clock"><div className="progress-ring" style={{ '--progress': `${progress}%` }}><div className="progress-inner"><div className="timer-value" aria-live="off">{format(timer.seconds)}</div><span className="timer-caption">{mode === 'focus' ? 'FOCUS TIME' : 'TAKE A BREATH'}</span></div></div></div>
    <TimerControls running={timer.running} onToggle={() => timer.running ? timer.pause() : timer.start()} onReset={reset} onRegisterActions={onRegisterActions} />
    <div className="session-foot"><div className="session-dots" aria-label={`${cycleProgress} of 4 focus sessions completed in this cycle`}>{[0, 1, 2, 3].map((index) => <i key={index} className={index < cycleProgress ? 'filled' : ''} />)}</div><span>{announcement || `${completedSessions} focus ${completedSessions === 1 ? 'session' : 'sessions'} completed`}</span><Icon name="focus" size={15} /></div>
    <span className="sr-only" role="status" aria-live="polite">{announcement ? `${modeLabel}: ${announcement}` : ''}</span>
  </section>;
}
