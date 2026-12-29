export const SETTINGS_KEY = 'focusflow.settings';
export const SESSION_HISTORY_KEY = 'focusflow.session-history';
export const LEGACY_SESSION_COUNT_KEY = 'focusflow.completed-focus-sessions';

export const DEFAULT_SETTINGS = Object.freeze({
  is24Hour: false,
  theme: 'midnight',
  sound: true,
  durations: Object.freeze({ focus: 25, short: 5, long: 15 }),
});

const validThemes = new Set(['midnight', 'forest', 'plum']);
const validSessionTypes = new Set(['focus', 'short', 'long']);
const maxStoredSessions = 1000;

function getStorage(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

function readJson(storage, key) {
  try {
    const value = getStorage(storage)?.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch { return null; }
}

function validDuration(value, fallback) {
  return Number.isInteger(value) && value >= 1 && value <= 180 ? value : fallback;
}

export function normalizeSettings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_SETTINGS, durations: { ...DEFAULT_SETTINGS.durations } };
  const durations = value.durations && typeof value.durations === 'object' ? value.durations : {};
  return {
    is24Hour: typeof value.is24Hour === 'boolean' ? value.is24Hour : DEFAULT_SETTINGS.is24Hour,
    theme: validThemes.has(value.theme) ? value.theme : DEFAULT_SETTINGS.theme,
    sound: typeof value.sound === 'boolean' ? value.sound : DEFAULT_SETTINGS.sound,
    durations: {
      focus: validDuration(durations.focus, DEFAULT_SETTINGS.durations.focus),
      short: validDuration(durations.short, DEFAULT_SETTINGS.durations.short),
      long: validDuration(durations.long, DEFAULT_SETTINGS.durations.long),
    },
  };
}

export function loadSettings(storage) {
  return normalizeSettings(readJson(storage, SETTINGS_KEY));
}

export function saveSettings(settings, storage) {
  try {
    const target = getStorage(storage);
    if (!target) return false;
    target.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(settings)));
    return true;
  } catch { return false; }
}

function normalizeSession(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (typeof value.id !== 'string' || value.id.length < 1 || value.id.length > 128) return null;
  if (!validSessionTypes.has(value.type)) return null;
  if (!Number.isInteger(value.duration) || value.duration < 1 || value.duration > 180) return null;
  const completedAt = typeof value.completedAt === 'string' ? Date.parse(value.completedAt) : NaN;
  if (!Number.isFinite(completedAt)) return null;
  return { id: value.id, type: value.type, duration: value.duration, completedAt: new Date(completedAt).toISOString() };
}

function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function legacyCount(storage) {
  try {
    const raw = getStorage(storage)?.getItem(LEGACY_SESSION_COUNT_KEY);
    if (raw === null || raw === undefined || !/^\d+$/.test(raw)) return 0;
    return validCount(Number(raw));
  } catch { return 0; }
}

export function normalizeFocusData(value, fallbackLegacyTotal = 0) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const unique = new Map();
  if (Array.isArray(source.sessions)) {
    source.sessions.forEach((candidate) => {
      const session = normalizeSession(candidate);
      if (session) unique.set(session.id, session);
    });
  }
  const ordered = [...unique.values()].sort((first, second) => Date.parse(first.completedAt) - Date.parse(second.completedAt));
  const archived = ordered.slice(0, Math.max(0, ordered.length - maxStoredSessions));
  const sessions = ordered.slice(-maxStoredSessions);
  return {
    legacyTotal: validCount(source.legacyTotal ?? fallbackLegacyTotal) + archived.filter((session) => session.type === 'focus').length,
    legacyFocusMinutes: validCount(source.legacyFocusMinutes) + archived.filter((session) => session.type === 'focus').reduce((total, session) => total + session.duration, 0),
    sessions,
  };
}

export function loadFocusData(storage) {
  const saved = readJson(storage, SESSION_HISTORY_KEY);
  if (saved && typeof saved === 'object' && !Array.isArray(saved) && saved.version === 1) {
    return normalizeFocusData(saved);
  }
  if (Array.isArray(saved)) return normalizeFocusData({ sessions: saved }, legacyCount(storage));
  return normalizeFocusData({}, legacyCount(storage));
}

export function saveFocusData(data, storage) {
  try {
    const target = getStorage(storage);
    if (!target) return false;
    const normalized = normalizeFocusData(data);
    const total = normalized.legacyTotal + normalized.sessions.filter((session) => session.type === 'focus').length;
    target.setItem(SESSION_HISTORY_KEY, JSON.stringify({ version: 1, ...normalized }));
    target.setItem(LEGACY_SESSION_COUNT_KEY, String(total));
    return true;
  } catch { return false; }
}

function makeId() {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  } catch { /* Use the local fallback below when crypto is unavailable. */ }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function createSessionRecord({ type = 'focus', duration, completedAt = new Date().toISOString(), id = makeId() }) {
  return normalizeSession({ id, type, duration, completedAt });
}

export function appendSession(data, session) {
  const normalized = normalizeFocusData(data);
  const record = normalizeSession(session);
  if (!record || normalized.sessions.some((existing) => existing.id === record.id)) return normalized;
  return normalizeFocusData({ ...normalized, sessions: [...normalized.sessions, record] });
}

function localDayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getFocusStatistics(data, now = new Date()) {
  const normalized = normalizeFocusData(data);
  const sessions = normalized.sessions.filter((session) => session.type === 'focus');
  const today = localDayKey(now);
  const dailySessionCount = sessions.filter((session) => localDayKey(new Date(session.completedAt)) === today).length;
  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
    const key = localDayKey(day);
    return {
      key,
      label: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day),
      count: sessions.filter((session) => localDayKey(new Date(session.completedAt)) === key).length,
      isToday: key === today,
    };
  });
  return {
    totalCompletedSessions: normalized.legacyTotal + sessions.length,
    totalFocusMinutes: normalized.legacyFocusMinutes + sessions.reduce((total, session) => total + session.duration, 0),
    dailySessionCount,
    weeklyActivity,
    recentSessions: [...sessions].sort((first, second) => Date.parse(second.completedAt) - Date.parse(first.completedAt)).slice(0, 8),
  };
}
