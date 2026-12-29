import { useState } from 'react';
import { useTimer } from '../hooks/useTimer.js';
import { parseCountdownDuration } from '../lib/timerEngine.js';
import { loadTimerState } from '../storage/timerStorage.js';
import TimerControls from './TimerControls.jsx';

const format = (value) => {
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const seconds = value % 60;
  return hours ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}` : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export default function Countdown({ onComplete, onRegisterActions }) {
  const [restoredState] = useState(() => loadTimerState('countdown', {
    type: 'countdown', durationMs: 10 * 60_000, remainingMs: 10 * 60_000, running: false, deadline: null,
  }));
  const [minutes, setMinutes] = useState(() => String(Math.floor(restoredState.durationMs / 60_000)));
  const [seconds, setSeconds] = useState(() => String(Math.floor((restoredState.durationMs % 60_000) / 1000)));
  const [error, setError] = useState('');
  const parsedDuration = parseCountdownDuration(minutes, seconds);
  const timer = useTimer(parsedDuration ?? 0, 'countdown', onComplete, { storageType: 'countdown', restoredState });

  const updateDuration = (field) => (event) => {
    const value = event.target.value;
    if (field === 'minutes') setMinutes(value);
    else setSeconds(value);
    setError('');
    const nextMinutes = field === 'minutes' ? value : minutes;
    const nextSeconds = field === 'seconds' ? value : seconds;
    timer.reset(parseCountdownDuration(nextMinutes, nextSeconds) ?? 0);
  };

  const reset = () => {
    setError('');
    timer.reset(parsedDuration ?? 0);
  };
  const toggle = () => {
    if (timer.running) {
      timer.pause();
      return;
    }
    if (!parsedDuration) {
      setError('Enter a duration greater than zero. Seconds must be between 0 and 59.');
      return;
    }
    setError('');
    timer.start();
  };

  return <section className="tool-panel compact-tool" aria-labelledby="countdown-heading">
    <div className="panel-heading"><div><span className="eyebrow">GIVE AN IDEA A WINDOW</span><h2 id="countdown-heading">Make this moment count.</h2></div></div>
    <div className="simple-timer-value" aria-live="off">{format(timer.seconds)}<span className="timer-caption">TIME REMAINING</span></div>
    <div className="duration-fields" aria-label="Countdown duration">
      <label className="duration-field"><span>Minutes</span><span className="input-wrap"><input type="number" min="0" max="999" step="1" inputMode="numeric" value={minutes} onChange={updateDuration('minutes')} aria-label="Countdown minutes" aria-invalid={Boolean(error)} /><span>min</span></span></label>
      <label className="duration-field"><span>Seconds</span><span className="input-wrap"><input type="number" min="0" max="59" step="1" inputMode="numeric" value={seconds} onChange={updateDuration('seconds')} aria-label="Countdown seconds" aria-invalid={Boolean(error)} /><span>sec</span></span></label>
    </div>
    <p className={`timer-error ${error ? 'visible' : ''}`} role="status">{error}</p>
    <TimerControls running={timer.running} onToggle={toggle} onReset={reset} onRegisterActions={onRegisterActions} startLabel="Start timer" />
  </section>;
}
