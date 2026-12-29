import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { getFocusStatistics } from '../storage/focusFlowStorage.js';

function formatFocusTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return `${hours}h ${rest}m`;
  if (hours) return `${hours}h`;
  return `${rest} min`;
}

function formatTimestamp(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

export default function StatisticsDashboard({ focusData }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const interval = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const statistics = getFocusStatistics(focusData, now);
  const maximum = Math.max(1, ...statistics.weeklyActivity.map((day) => day.count));
  return <section className="tool-panel stats-panel" aria-labelledby="stats-heading">
    <div className="panel-heading"><div><span className="eyebrow">A LITTLE PROGRESS, EVERY DAY</span><h2 id="stats-heading">Your focus, in view.</h2></div><span className="stats-date">{new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(now)}</span></div>
    <div className="stats-metrics">
      <div className="stat-metric"><span className="stat-label">TOTAL SESSIONS</span><strong>{statistics.totalCompletedSessions}</strong><span className="stat-subtitle">focus sessions completed</span></div>
      <div className="stat-metric"><span className="stat-label">FOCUS TIME</span><strong>{formatFocusTime(statistics.totalFocusMinutes)}</strong><span className="stat-subtitle">accumulated focus time</span></div>
      <div className="stat-metric"><span className="stat-label">TODAY</span><strong>{statistics.dailySessionCount}</strong><span className="stat-subtitle">sessions completed today</span></div>
    </div>
    <div className="stats-lower">
      <section className="activity-section" aria-labelledby="activity-heading">
        <div className="stats-section-head"><h3 id="activity-heading">Daily activity</h3><span>LAST 7 DAYS</span></div>
        <div className="activity-chart" role="img" aria-label={`Focus sessions over the last seven days: ${statistics.weeklyActivity.map((day) => `${day.label} ${day.count}`).join(', ')}`}>
          {statistics.weeklyActivity.map((day) => <div className={`activity-day ${day.isToday ? 'today' : ''}`} key={day.key} title={`${day.label}: ${day.count} ${day.count === 1 ? 'session' : 'sessions'}`}><span className="activity-count">{day.count || ''}</span><div className="activity-track"><span style={{ height: `${day.count ? Math.max(9, (day.count / maximum) * 100) : 0}%` }} /></div><span className="activity-label">{day.label}</span></div>)}
        </div>
      </section>
      <section className="history-section" aria-labelledby="history-heading">
        <div className="stats-section-head"><h3 id="history-heading">Recent sessions</h3><span>{statistics.recentSessions.length ? `${statistics.recentSessions.length} MOST RECENT` : 'LOCAL HISTORY'}</span></div>
        {statistics.recentSessions.length ? <ol className="session-history">{statistics.recentSessions.map((session) => <li key={session.id}><span className="history-mark"><Icon name="focus" size={15} /></span><div className="history-detail"><strong>{session.type === 'focus' ? 'Focus session' : `${session.type[0].toUpperCase()}${session.type.slice(1)} break`}</strong><span>{formatTimestamp(session.completedAt)}</span></div><span className="history-duration">{session.duration} min</span></li>)}</ol> : <div className="history-empty"><span className="empty-spark">✳</span><p>Your completed focus sessions<br />will find a home here.</p></div>}
      </section>
    </div>
  </section>;
}
