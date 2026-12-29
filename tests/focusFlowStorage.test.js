import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGACY_SESSION_COUNT_KEY,
  SESSION_HISTORY_KEY,
  SETTINGS_KEY,
  appendSession,
  createSessionRecord,
  getFocusStatistics,
  loadFocusData,
  loadSettings,
  saveFocusData,
  saveSettings,
} from '../src/storage/focusFlowStorage.js';

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    values,
  };
}

test('first use supplies safe defaults and empty statistics', () => {
  const storage = createStorage();
  const settings = loadSettings(storage);
  const data = loadFocusData(storage);
  const stats = getFocusStatistics(data, new Date(2026, 6, 18, 12));

  assert.deepEqual(settings, { is24Hour: false, theme: 'midnight', sound: true, durations: { focus: 25, short: 5, long: 15 } });
  assert.deepEqual(data.sessions, []);
  assert.equal(stats.totalCompletedSessions, 0);
  assert.equal(stats.totalFocusMinutes, 0);
  assert.equal(stats.dailySessionCount, 0);
});

test('saved preferences survive a reload and invalid fields use defaults', () => {
  const storage = createStorage();
  const preferences = { is24Hour: true, theme: 'forest', sound: false, durations: { focus: 40, short: 7, long: 20 } };
  assert.equal(saveSettings(preferences, storage), true);
  assert.equal(storage.values.has(SETTINGS_KEY), true);
  assert.deepEqual(loadSettings(storage), preferences);

  storage.setItem(SETTINGS_KEY, JSON.stringify({ is24Hour: 'yes', theme: 'unknown', sound: false, durations: { focus: -1, short: 8 } }));
  assert.deepEqual(loadSettings(storage), { is24Hour: false, theme: 'midnight', sound: false, durations: { focus: 25, short: 8, long: 15 } });
});

test('malformed storage data is ignored without throwing', () => {
  const storage = createStorage({ [SETTINGS_KEY]: '{broken', [SESSION_HISTORY_KEY]: 'not-json', [LEGACY_SESSION_COUNT_KEY]: 'NaN' });
  assert.equal(loadSettings(storage).theme, 'midnight');
  assert.equal(loadFocusData(storage).legacyTotal, 0);

  const unavailable = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(loadSettings(unavailable).sound, true);
  assert.equal(loadFocusData(unavailable).sessions.length, 0);
  assert.equal(saveSettings({}, unavailable), false);
  assert.equal(saveFocusData({}, unavailable), false);
});

test('daily statistics use local calendar dates across a day boundary', () => {
  const today = new Date(2026, 6, 18, 12, 0, 0);
  const sessions = [
    createSessionRecord({ id: 'yesterday', duration: 25, completedAt: new Date(2026, 6, 17, 23, 50).toISOString() }),
    createSessionRecord({ id: 'today-1', duration: 40, completedAt: new Date(2026, 6, 18, 8, 10).toISOString() }),
    createSessionRecord({ id: 'today-2', duration: 25, completedAt: new Date(2026, 6, 18, 11, 10).toISOString() }),
  ];
  const stats = getFocusStatistics({ legacyTotal: 2, sessions }, today);

  assert.equal(stats.totalCompletedSessions, 5);
  assert.equal(stats.totalFocusMinutes, 90);
  assert.equal(stats.dailySessionCount, 2);
  assert.equal(stats.weeklyActivity.at(-1).count, 2);
});

test('completed focus sessions have unique ids and persist through a simulated refresh', () => {
  const storage = createStorage();
  const completedAt = '2026-07-18T05:30:00.000Z';
  const first = createSessionRecord({ type: 'focus', duration: 35, completedAt, id: 'focus-a' });
  const second = createSessionRecord({ type: 'focus', duration: 20, completedAt: '2026-07-18T06:30:00.000Z', id: 'focus-b' });
  assert.notEqual(first.id, second.id);
  assert.deepEqual(Object.keys(first).sort(), ['completedAt', 'duration', 'id', 'type']);

  const data = appendSession(appendSession(loadFocusData(storage), first), second);
  assert.equal(saveFocusData(data, storage), true);
  assert.equal(storage.values.has(SESSION_HISTORY_KEY), true);

  const afterReload = loadFocusData(storage);
  const stats = getFocusStatistics(afterReload, new Date('2026-07-18T12:00:00.000Z'));
  assert.equal(afterReload.sessions.length, 2);
  assert.equal(stats.totalCompletedSessions, 2);
  assert.equal(stats.totalFocusMinutes, 55);
  assert.equal(stats.dailySessionCount, 2);
  assert.deepEqual(stats.recentSessions.map((session) => session.id), ['focus-b', 'focus-a']);
});

test('old aggregate session counts migrate without inventing history', () => {
  const storage = createStorage({ [LEGACY_SESSION_COUNT_KEY]: '4' });
  const data = loadFocusData(storage);
  assert.equal(data.legacyTotal, 4);
  assert.deepEqual(data.sessions, []);
  assert.equal(getFocusStatistics(data).totalCompletedSessions, 4);
  assert.equal(getFocusStatistics(data).totalFocusMinutes, 0);
});
