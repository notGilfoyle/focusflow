export function toMilliseconds(seconds) {
  const value = Number(seconds);
  return Math.max(0, Number.isFinite(value) ? value : 0) * 1000;
}

export class TimestampTimer {
  constructor(initialSeconds, mode = 'countdown') {
    this.mode = mode === 'stopwatch' ? 'stopwatch' : 'countdown';
    this.accumulatedMs = toMilliseconds(initialSeconds);
    this.startedAt = null;
    this.completed = false;
  }

  get running() {
    return this.startedAt !== null;
  }

  read(now) {
    if (!this.running) return this.accumulatedMs;
    const delta = Math.max(0, now - this.startedAt);
    return this.mode === 'stopwatch'
      ? this.accumulatedMs + delta
      : Math.max(0, this.accumulatedMs - delta);
  }

  start(now) {
    if (this.running || (this.mode !== 'stopwatch' && this.accumulatedMs <= 0)) return false;
    this.completed = false;
    this.startedAt = now;
    return true;
  }

  pause(now) {
    if (!this.running) return { milliseconds: this.accumulatedMs, completed: false };
    this.accumulatedMs = this.read(now);
    this.startedAt = null;
    const completed = this.mode !== 'stopwatch' && this.accumulatedMs <= 0;
    if (completed) {
      this.accumulatedMs = 0;
      this.completed = true;
    }
    return { milliseconds: this.accumulatedMs, completed };
  }

  reset(seconds) {
    this.accumulatedMs = toMilliseconds(seconds);
    this.startedAt = null;
    this.completed = false;
    return this.accumulatedMs;
  }

  finishIfElapsed(now) {
    if (this.mode === 'stopwatch' || !this.running || this.read(now) > 0) return false;
    this.accumulatedMs = 0;
    this.startedAt = null;
    this.completed = true;
    return true;
  }
}

export function parseCountdownDuration(minutes, seconds) {
  if (!/^\d+$/.test(String(minutes)) || !/^\d+$/.test(String(seconds))) return null;
  const minuteValue = Number(minutes);
  const secondValue = Number(seconds);
  if (!Number.isInteger(minuteValue) || minuteValue < 0 || minuteValue > 999) return null;
  if (!Number.isInteger(secondValue) || secondValue < 0 || secondValue > 59) return null;
  const total = minuteValue * 60 + secondValue;
  return total > 0 ? total : null;
}

export function getNextPomodoroMode(mode, completedFocusSessions) {
  if (mode !== 'focus') return { mode: 'focus', completedFocusSessions };
  const completed = Math.max(0, Math.trunc(Number(completedFocusSessions) || 0)) + 1;
  return { mode: completed % 4 === 0 ? 'long' : 'short', completedFocusSessions: completed };
}

export function getClockParts(date, { is24Hour = false, locale, timeZone } = {}) {
  const parts = new Intl.DateTimeFormat(locale, {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: !is24Hour,
    ...(timeZone ? { timeZone } : {}),
  }).formatToParts(date);
  return {
    hour: parts.find((part) => part.type === 'hour')?.value ?? '00',
    minute: parts.find((part) => part.type === 'minute')?.value ?? '00',
    second: parts.find((part) => part.type === 'second')?.value ?? '00',
    dayPeriod: parts.find((part) => part.type === 'dayPeriod')?.value ?? '',
  };
}
