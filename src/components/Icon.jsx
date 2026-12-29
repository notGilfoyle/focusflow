const paths = {
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  focus: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  stopwatch: <><circle cx="12" cy="13" r="7.5" /><path d="M12 5.5V3m-3 0h6m-3 6v4l2.5 1.5M18 7l1.5-1.5" /></>,
  countdown: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l-3 2M9 2h6" /></>,
  stats: <><path d="M4 19V5m0 14h16" /><path d="M8 16v-4m4 4V7m4 9V9m4 7v-6" /></>,
  settings: <><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1 1.1.9-1.5 2.6-1.3-.5a7.8 7.8 0 0 1-1.5.9l-.2 1.4h-3l-.3-1.4a7.8 7.8 0 0 1-1.5-.9l-1.3.5-1.5-2.6 1.1-.9a7.5 7.5 0 0 1 0-1.8l-1.1-.9 1.5-2.6 1.3.5a7.8 7.8 0 0 1 1.5-.9l.3-1.4h3l.2 1.4a7.8 7.8 0 0 1 1.5.9l1.3-.5 1.5 2.6-1.1.9a7.5 7.5 0 0 1-.1 1.7Z" /></>,
  fullscreen: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" /></>,
  play: <path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none" />,
  pause: <><path d="M8 5v14M16 5v14" strokeWidth="2.4" /></>,
  reset: <><path d="M4 11a8 8 0 1 1 2.3 5.7M4 5v6h6" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
};

export default function Icon({ name, size = 18, ...props }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>{paths[name]}</svg>;
}
