import { useEffect, useState } from 'react';
import { getClockParts } from '../lib/timerEngine.js';

export default function ClockDisplay({ is24Hour }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const id = window.setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const { hour, minute, second, dayPeriod } = getClockParts(now, { is24Hour });
  const date = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now);

  return <section className="clock-display" aria-label={`Current time ${hour}:${minute}:${second}`}>
    <div className="clock-time"><span>{hour}</span><span className="time-colon">:</span><span>{minute}</span><span className="time-seconds">:{second}</span>{dayPeriod && <span className="day-period">{dayPeriod}</span>}</div>
    <p className="clock-date">{date}</p>
  </section>;
}
