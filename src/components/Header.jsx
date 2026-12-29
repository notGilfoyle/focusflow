import Icon from './Icon.jsx';

const items = [
  ['clock', 'Clock'], ['focus', 'Focus'], ['stopwatch', 'Stopwatch'], ['countdown', 'Countdown'], ['stats', 'Stats'],
];

export default function Header({ active, onNavigate, onSettings, onFullscreen }) {
  return (
    <header className="topbar">
      <a className="brand" href="#home" aria-label="FocusFlow home" onClick={(event) => { event.preventDefault(); onNavigate('clock'); }}>
        <span className="brand-mark" aria-hidden="true"><span /></span>
        <span>focus<span className="brand-light">flow</span></span>
      </a>
      <nav className="main-nav" aria-label="Main navigation">
        {items.map(([icon, label]) => {
          const key = label.toLowerCase();
          return <button key={key} className={`nav-link ${active === key ? 'active' : ''}`} onClick={() => onNavigate(key)} aria-current={active === key ? 'page' : undefined}><Icon name={icon} size={16} /><span>{label}</span></button>;
        })}
      </nav>
      <div className="top-actions">
        <button className="icon-button" aria-label="Open settings" title="Settings" onClick={onSettings}><Icon name="settings" /></button>
        <span className="action-divider" />
        <button className="icon-button" aria-label="Toggle full screen" title="Full screen" onClick={onFullscreen}><Icon name="fullscreen" /></button>
      </div>
    </header>
  );
}
