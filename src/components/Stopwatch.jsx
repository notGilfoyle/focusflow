import { useTimer } from '../hooks/useTimer.js';
import TimerControls from './TimerControls.jsx';

const format = (milliseconds) => {
  const centiseconds = Math.floor(milliseconds / 10);
  const hours = Math.floor(centiseconds / 360000);
  const minutes = Math.floor((centiseconds % 360000) / 6000);
  const seconds = Math.floor((centiseconds % 6000) / 100);
  const fraction = centiseconds % 100;
  return hours
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(fraction).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(fraction).padStart(2, '0')}`;
};

export default function Stopwatch({ onRegisterActions }) {
  const timer = useTimer(0, 'stopwatch', undefined, { storageType: 'stopwatch' });
  return <section className="tool-panel compact-tool" aria-labelledby="stopwatch-heading">
    <div className="panel-heading"><div><span className="eyebrow">NO RUSH, JUST RHYTHM</span><h2 id="stopwatch-heading">Find your flow.</h2></div></div>
    <div className="simple-timer-value" aria-live="off">{format(timer.milliseconds)}<span className="timer-caption">ELAPSED TIME</span></div>
    <TimerControls running={timer.running} onToggle={() => timer.running ? timer.pause() : timer.start()} onReset={() => timer.reset(0)} onRegisterActions={onRegisterActions} startLabel="Start" />
  </section>;
}
