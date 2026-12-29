import Icon from './Icon.jsx';
import { useEffect } from 'react';

export default function TimerControls({ running, onToggle, onReset, onRegisterActions, startLabel = 'Start focus' }) {
  useEffect(() => {
    onRegisterActions?.({ toggle: onToggle, reset: onReset });
    return () => onRegisterActions?.(null);
  }, [onRegisterActions, onToggle, onReset]);

  return <div className="timer-controls">
    <button className="primary-button" onClick={onToggle}><Icon name={running ? 'pause' : 'play'} size={17} />{running ? 'Pause' : startLabel}</button>
    <button className="secondary-button" onClick={onReset}><Icon name="reset" size={17} />Reset</button>
  </div>;
}
