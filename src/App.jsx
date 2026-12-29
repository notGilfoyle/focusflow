import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import ClockDisplay from './components/ClockDisplay.jsx';
import Pomodoro from './components/Pomodoro.jsx';
import Stopwatch from './components/Stopwatch.jsx';
import Countdown from './components/Countdown.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import StatisticsDashboard from './components/StatisticsDashboard.jsx';
import { appendSession, createSessionRecord, loadFocusData, loadSettings, saveFocusData, saveSettings } from './storage/focusFlowStorage.js';

export default function App() {
  const [active, setActive] = useState('focus');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(loadSettings);
  const [focusData, setFocusData] = useState(loadFocusData);
  const [notice, setNotice] = useState('');
  const timerActionsRef = useRef(null);
  const registerTimerActions = useCallback((actions) => { timerActionsRef.current = actions; }, []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveFocusData(focusData);
  }, [focusData]);

  const completeFocusSession = useCallback((session) => {
    const record = createSessionRecord(session);
    if (!record) return;
    const next = appendSession(loadFocusData(), record);
    saveFocusData(next);
    setFocusData(next);
  }, []);

  const toggleFullscreen = async () => {
    try {
      const fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      const request = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (fullscreenElement) {
        if (exit) await exit.call(document);
        else setNotice('Fullscreen exit is not available in this browser.');
      } else if (request) await request.call(document.documentElement);
      else setNotice('Fullscreen is not available in this browser.');
    } catch { setNotice('Fullscreen could not be changed.'); }
  };
  const handleComplete = useCallback((label = 'Timer complete.') => {
    setNotice(label);
    if (!settings.sound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const playTone = () => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = 660;
        gain.gain.setValueAtTime(0.08, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.35);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.35);
        oscillator.onended = () => context.close();
      };
      if (context.state === 'suspended') context.resume().then(playTone).catch(() => context.close());
      else playTone();
    } catch { /* Audio is optional and can be blocked by the browser. */ }
  }, [settings.sound]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = window.setTimeout(() => setNotice(''), 4500);
    return () => window.clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        const fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement;
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (fullscreenElement && exit) {
          event.preventDefault();
          Promise.resolve(exit.call(document)).catch(() => setNotice('Fullscreen could not be exited.'));
        }
        return;
      }
      if (settingsOpen || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea, select, button, a, [contenteditable="true"]')) return;
      if (event.code === 'Space') {
        event.preventDefault();
        timerActionsRef.current?.toggle();
      } else if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        timerActionsRef.current?.reset();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen]);

  return <div className={`app-shell theme-${settings.theme}`}>
    <Header active={active} onNavigate={setActive} onSettings={() => setSettingsOpen(true)} onFullscreen={toggleFullscreen} />
    <main className="dashboard">
      <section className="welcome-row"><div><span className="eyebrow">YOUR SPACE TO THINK</span><h1>A little more <em>present.</em></h1></div><div className="welcome-note"><span className="sun-glyph">✳</span><span>Take a breath.<br />You’re right where you need to be.</span></div></section>
      <div className="workspace-grid">
        <aside className="time-column"><ClockDisplay is24Hour={settings.is24Hour} /><div className="time-note"><span className="note-line" />A moment, just for you.</div><div className="ambient-card"><span className="ambient-orb" /><div><span className="eyebrow">A GENTLE REMINDER</span><p>Small steps still<br />move you forward.</p></div><span className="ambient-spark">✧</span></div></aside>
        <div className="active-workspace">{active === 'focus' && <Pomodoro durations={settings.durations} completedSessions={focusData.legacyTotal + focusData.sessions.filter((session) => session.type === 'focus').length} onFocusComplete={completeFocusSession} onComplete={handleComplete} onRegisterActions={registerTimerActions} />}{active === 'stopwatch' && <Stopwatch onRegisterActions={registerTimerActions} />}{active === 'countdown' && <Countdown onComplete={() => handleComplete('Countdown complete.')} onRegisterActions={registerTimerActions} />}{active === 'stats' && <StatisticsDashboard focusData={focusData} />}{active === 'clock' && <section className="tool-panel clock-tool"><span className="eyebrow">A QUIET PLACE TO LAND</span><h2>Let the day<br /><em>unfold.</em></h2><p>Choose a tool when you’re ready to begin.</p><button className="primary-button" onClick={() => setActive('focus')}>Begin a focus session <span aria-hidden="true">↗</span></button></section>}</div>
      </div>
      <footer className="dashboard-footer"><span>FOCUS FLOW · FIND YOUR OWN PACE</span><span>Built with focus. Powered by FocusFlow. <span className="footer-star">✳</span></span></footer>
    </main>
    <div className="app-notice" role="status" aria-live="polite">{notice}</div>
    {settingsOpen && <SettingsPanel settings={settings} onChange={setSettings} onClose={closeSettings} />}
  </div>;
}
