import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

export default function SettingsPanel({ settings, onChange, onClose }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);
  const setDuration = (key, value) => onChange({ ...settings, durations: { ...settings.durations, [key]: Math.min(180, Math.max(1, Number(value) || 1)) } });
  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    closeButtonRef.current?.focus();
    const trapFocus = (event) => {
      if (event.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') ?? [];
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', trapFocus);
    return () => {
      document.removeEventListener('keydown', trapFocus);
      if (previousFocusRef.current instanceof HTMLElement && previousFocusRef.current.isConnected) previousFocusRef.current.focus();
    };
  }, [onClose]);

  return <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="settings-panel" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="settings-title"><div className="settings-head"><div><span className="eyebrow">MAKE IT YOURS</span><h2 id="settings-title">Settings</h2></div><button ref={closeButtonRef} className="icon-button" onClick={onClose} aria-label="Close settings"><Icon name="close" /></button></div><div className="settings-group"><h3>Clock</h3><div className="setting-row"><div><strong>24-hour time</strong><span>Use a 24-hour clock display</span></div><button className={`toggle ${settings.is24Hour ? 'on' : ''}`} role="switch" aria-label="24-hour time" aria-checked={settings.is24Hour} onClick={() => onChange({ ...settings, is24Hour: !settings.is24Hour })}><span /></button></div></div><div className="settings-group"><h3>Appearance</h3><div className="setting-row"><div><strong>Theme</strong><span>Choose your workspace tone</span></div><select value={settings.theme} onChange={(event) => onChange({ ...settings, theme: event.target.value })} aria-label="Theme"><option value="midnight">Midnight</option><option value="forest">Forest</option><option value="plum">Plum</option></select></div></div><div className="settings-group"><h3>Focus timer</h3>{[['focus', 'Focus session'], ['short', 'Short break'], ['long', 'Long break']].map(([key, label]) => <label className="duration-setting" key={key}><span>{label}</span><span className="input-wrap"><input type="number" min="1" max="180" value={settings.durations[key]} onChange={(event) => setDuration(key, event.target.value)} /><span>min</span></span></label>)}</div><div className="settings-group"><h3>Sound</h3><div className="setting-row"><div><strong>Session alerts</strong><span>Play a soft tone when a timer ends</span></div><button className={`toggle ${settings.sound ? 'on' : ''}`} role="switch" aria-label="Session alerts" aria-checked={settings.sound} onClick={() => onChange({ ...settings, sound: !settings.sound })}><span /></button></div></div></section></div>;
}
