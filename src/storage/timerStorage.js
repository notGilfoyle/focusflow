export const TIMER_STORAGE_KEYS = Object.freeze({
  pomodoro: 'focusflow.timer.pomodoro',
  countdown: 'focusflow.timer.countdown',
  stopwatch: 'focusflow.timer.stopwatch',
});

const sessionTypes = new Set(['focus', 'short', 'long']);
const isFiniteNonNegative = (value) => Number.isFinite(value) && value >= 0;

function storageFor(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

function safeRead(storage, key) {
  try {
    const raw = storageFor(storage)?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function createCompletionId(now = Date.now()) {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  } catch { /* Fall through to a timestamp-based local identifier. */ }
  return `focus-${now}-${Math.random().toString(36).slice(2, 12)}`;
}

function normalizeState(type, value, defaults, now) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1 || value.type !== type) return defaults;

  if (type === 'stopwatch') {
    if (!isFiniteNonNegative(value.elapsedMs) || typeof value.running !== 'boolean') return defaults;
    if (value.running && (!Number.isFinite(value.startedAt) || value.startedAt > now)) return defaults;
    return {
      type,
      elapsedMs: Math.min(value.elapsedMs, Number.MAX_SAFE_INTEGER),
      running: value.running,
      startedAt: value.running ? value.startedAt : null,
    };
  }

  if (!isFiniteNonNegative(value.durationMs) || value.durationMs <= 0 || typeof value.running !== 'boolean') return defaults;
  const maxDurationMs = type === 'pomodoro' ? 180 * 60_000 : 999 * 60_000 + 59_000;
  if (value.durationMs > maxDurationMs) return defaults;
  const durationMs = value.durationMs;
  let remainingMs;
  let deadline = null;
  if (value.running) {
    if (!Number.isFinite(value.deadline) || value.deadline < 0) return defaults;
    deadline = value.deadline;
    remainingMs = Math.min(durationMs, Math.max(0, deadline - now));
  } else {
    if (!isFiniteNonNegative(value.remainingMs)) return defaults;
    remainingMs = Math.min(value.remainingMs, durationMs);
  }

  if (type === 'pomodoro') {
    const sessionType = sessionTypes.has(value.sessionType) ? value.sessionType : defaults.sessionType;
    const cycle = Number.isInteger(value.cycle) && value.cycle >= 0 && value.cycle <= 3 ? value.cycle : defaults.cycle;
    const completionId = typeof value.completionId === 'string' && value.completionId.length > 0 && value.completionId.length <= 128
      ? value.completionId
      : (value.running && sessionType === 'focus' ? `focus-deadline-${deadline}` : null);
    return { type, durationMs, remainingMs, running: value.running, deadline, sessionType, cycle, completionId };
  }
  return { type, durationMs, remainingMs, running: value.running, deadline };
}

export function loadTimerState(type, defaults, { now = Date.now(), storage } = {}) {
  if (!Object.hasOwn(TIMER_STORAGE_KEYS, type)) return defaults;
  return normalizeState(type, safeRead(storage, TIMER_STORAGE_KEYS[type]), defaults, now);
}

export function saveTimerState(type, state, storage) {
  if (!Object.hasOwn(TIMER_STORAGE_KEYS, type)) return false;
  try {
    const target = storageFor(storage);
    if (!target) return false;
    target.setItem(TIMER_STORAGE_KEYS[type], JSON.stringify({ version: 1, ...state, type }));
    return true;
  } catch { return false; }
}

export function clearTimerState(type, storage) {
  if (!Object.hasOwn(TIMER_STORAGE_KEYS, type)) return false;
  try {
    const target = storageFor(storage);
    if (!target) return false;
    target.removeItem(TIMER_STORAGE_KEYS[type]);
    return true;
  } catch { return false; }
}
