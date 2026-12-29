import test from 'node:test';
import assert from 'node:assert/strict';
import { TimestampTimer } from '../src/lib/timerEngine.js';
import { appendSession, createSessionRecord } from '../src/storage/focusFlowStorage.js';
import { TIMER_STORAGE_KEYS, loadTimerState, saveTimerState } from '../src/storage/timerStorage.js';

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    values,
  };
}

const defaultPomodoro = {
  type: 'pomodoro', durationMs: 25 * 60_000, remainingMs: 25 * 60_000,
  running: false, deadline: null, sessionType: 'focus', cycle: 1, completionId: null,
};

test('running Pomodoro restores from its absolute deadline after refresh', () => {
  const storage = createStorage();
  const now = 1_800_000_000_000;
  const completionId = 'focus-run-1';
  saveTimerState('pomodoro', {
    ...defaultPomodoro, durationMs: 150_000, remainingMs: 150_000, running: true,
    deadline: now + 150_000, sessionType: 'focus', completionId,
  }, storage);

  const restored = loadTimerState('pomodoro', defaultPomodoro, { storage, now: now + 35_000 });
  assert.equal(restored.running, true);
  assert.equal(restored.remainingMs, 115_000);
  assert.equal(restored.durationMs, 150_000);
  assert.equal(restored.sessionType, 'focus');
  assert.equal(restored.completionId, completionId);
});

test('paused Pomodoro restores its saved remaining time without running', () => {
  const storage = createStorage();
  saveTimerState('pomodoro', {
    ...defaultPomodoro, durationMs: 150_000, remainingMs: 82_500,
    running: false, deadline: null, sessionType: 'short', cycle: 3,
  }, storage);

  const restored = loadTimerState('pomodoro', defaultPomodoro, { storage, now: 10_000 });
  assert.equal(restored.running, false);
  assert.equal(restored.remainingMs, 82_500);
  assert.equal(restored.sessionType, 'short');
  assert.equal(restored.cycle, 3);
});

test('Pomodoro expiration while closed resolves once with its persisted completion id', () => {
  const storage = createStorage();
  const now = 1_800_000_000_000;
  const completionId = 'focus-expired-1';
  saveTimerState('pomodoro', {
    ...defaultPomodoro, durationMs: 60_000, remainingMs: 60_000, running: true,
    deadline: now - 5_000, completionId,
  }, storage);
  const restored = loadTimerState('pomodoro', defaultPomodoro, { storage, now });
  assert.equal(restored.running, true);
  assert.equal(restored.remainingMs, 0);

  const timer = new TimestampTimer(0, 'countdown');
  timer.startedAt = now;
  assert.equal(timer.finishIfElapsed(now), true);
  saveTimerState('pomodoro', { ...restored, running: false, deadline: null, remainingMs: 0 }, storage);
  assert.equal(timer.finishIfElapsed(now), false);
  assert.equal(loadTimerState('pomodoro', defaultPomodoro, { storage, now }).running, false);
  assert.equal(loadTimerState('pomodoro', defaultPomodoro, { storage, now }).completionId, completionId);
});

test('countdown restores configured duration and remaining time from its deadline', () => {
  const storage = createStorage();
  const now = 5_000_000;
  const defaults = { type: 'countdown', durationMs: 600_000, remainingMs: 600_000, running: false, deadline: null };
  saveTimerState('countdown', { ...defaults, durationMs: 305_000, remainingMs: 305_000, running: true, deadline: now + 305_000 }, storage);
  const restored = loadTimerState('countdown', defaults, { storage, now: now + 120_000 });
  assert.equal(restored.durationMs, 305_000);
  assert.equal(restored.remainingMs, 185_000);
  assert.equal(restored.running, true);
});

test('stopwatch restores accumulated time and continues from its saved start timestamp', () => {
  const storage = createStorage();
  const now = 9_000_000;
  const defaults = { type: 'stopwatch', elapsedMs: 0, running: false, startedAt: null };
  saveTimerState('stopwatch', { type: 'stopwatch', elapsedMs: 12_500, running: true, startedAt: now }, storage);
  const restored = loadTimerState('stopwatch', defaults, { storage, now: now + 7_500 });
  const timer = new TimestampTimer(restored.elapsedMs / 1000, 'stopwatch');
  timer.startedAt = restored.startedAt;
  assert.equal(timer.read(now + 7_500), 20_000);
});

test('invalid persisted timer state and unavailable storage use safe defaults', () => {
  const storage = createStorage({
    [TIMER_STORAGE_KEYS.pomodoro]: '{broken',
    [TIMER_STORAGE_KEYS.countdown]: JSON.stringify({ version: 1, type: 'countdown', durationMs: -3, remainingMs: 2, running: true, deadline: 10 }),
    [TIMER_STORAGE_KEYS.stopwatch]: JSON.stringify({ version: 1, type: 'stopwatch', elapsedMs: 'not-time', running: true, startedAt: 1 }),
  });
  const countdownDefault = { type: 'countdown', durationMs: 600_000, remainingMs: 600_000, running: false, deadline: null };
  const stopwatchDefault = { type: 'stopwatch', elapsedMs: 0, running: false, startedAt: null };
  assert.deepEqual(loadTimerState('pomodoro', defaultPomodoro, { storage }), defaultPomodoro);
  assert.deepEqual(loadTimerState('countdown', countdownDefault, { storage }), countdownDefault);
  assert.deepEqual(loadTimerState('stopwatch', stopwatchDefault, { storage }), stopwatchDefault);

  const unavailable = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(loadTimerState('stopwatch', stopwatchDefault, { storage: unavailable }), stopwatchDefault);
  assert.equal(saveTimerState('stopwatch', stopwatchDefault, unavailable), false);
});

test('replayed Pomodoro completion cannot create duplicate focus-history entries', () => {
  const data = { legacyTotal: 0, legacyFocusMinutes: 0, sessions: [] };
  const completion = { id: 'focus-idempotent-1', type: 'focus', duration: 25, completedAt: '2026-12-29T10:00:00.000Z' };
  const record = createSessionRecord(completion);
  const afterFirstDelivery = appendSession(data, record);
  const afterReplay = appendSession(afterFirstDelivery, createSessionRecord(completion));
  assert.equal(afterReplay.sessions.length, 1);
  assert.equal(afterReplay.sessions[0].id, completion.id);
});
