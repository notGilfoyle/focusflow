import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer.js';
import { getNextPomodoroMode } from '../lib/timerEngine.js';
import Icon from './Icon.jsx';
import TimerControls from './TimerControls.jsx';

const modes = [{ id: 'focus', label: 'Focus' }, { id: 'short', label: 'Short break' }, { id: 'long', label: 'Long break' }];
const format = (value) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

export default function Pomodoro({ durations, completedSessions, onFocusComplete, onComplete, onRegisterActions }) {
  const [mode, setMode] = useState('focus');
  const [announcement, setAnnouncement] = useState('');
  const transitionRef = useRef(null);
  const timerRef = useRef(null);
  const length = durations[mode] * 60;

  const complete = useCallback(() => {
    if (mode === 'focus') {
      const { mode: nextMode } = getNextPomodoroMode(mode, completedSessions);
      onFocusComplete?.({ type: 'focus', duration: durations.focus, completedAt: new Date().toISOString() });
      const nextLabel = nextMode === 'long' ? 'Long break' : 'Short break';
      const message = `Focus session complete. ${nextLabel} starting.`;
      onComplete?.(message);
      setMode(nextMode);
      setAnnouncement(message);
      timerRef.current?.reset(durations[nextMode] * 60);
      transitionRef.current = window.setTimeout(() => {
        timerRef.current?.start();
        setAnnouncement(`${nextLabel} is underway.`);
      }, 900);
      return;
    }

    const message = `${mode === 'short' ? 'Short' : 'Long'} break complete. Focus session starting.`;
    onComplete?.(message);
    setMode('focus');
    setAnnouncement(message);
    timerRef.current?.reset(durations.focus * 60);
    transitionRef.current = window.setTimeout(() => {
      timerRef.current?.start();
      setAnnouncement('Focus session is underway.');
    }, 900);
  }, [mode, completedSessions, onFocusComplete, onComplete, durations]);

  const timer = useTimer(length, 'countdown', complete);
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
    timer.reset(durations[next] * 60);
  };
  const reset = () => {
    cancelTransition();
    setAnnouncement('');
    timer.reset(length);
  };

  useEffect(() => () => cancelTransition(), []);

  const cycleProgress = completedSessions % 4;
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
