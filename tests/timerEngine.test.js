import test from 'node:test';
import assert from 'node:assert/strict';
import { TimestampTimer, getClockParts, getNextPomodoroMode, parseCountdownDuration } from '../src/lib/timerEngine.js';

test('digital clock parts format both 12-hour and 24-hour time', () => {
  const time = new Date('2026-07-18T13:05:09.000Z');
  assert.deepEqual(getClockParts(time, { locale: 'en-US', timeZone: 'UTC' }), { hour: '01', minute: '05', second: '09', dayPeriod: 'PM' });
  assert.deepEqual(getClockParts(time, { is24Hour: true, locale: 'en-US', timeZone: 'UTC' }), { hour: '13', minute: '05', second: '09', dayPeriod: '' });
});

test('Pomodoro moves focus to short breaks, every fourth focus to long, and breaks to focus', () => {
  assert.deepEqual(getNextPomodoroMode('focus', 0), { mode: 'short', completedFocusSessions: 1 });
  assert.deepEqual(getNextPomodoroMode('focus', 3), { mode: 'long', completedFocusSessions: 4 });
  assert.deepEqual(getNextPomodoroMode('short', 4), { mode: 'focus', completedFocusSessions: 4 });
  assert.deepEqual(getNextPomodoroMode('long', 4), { mode: 'focus', completedFocusSessions: 4 });
});

test('countdown validates minutes and seconds and rejects a zero duration', () => {
  assert.equal(parseCountdownDuration('2', '30'), 150);
  assert.equal(parseCountdownDuration('0', '1'), 1);
  assert.equal(parseCountdownDuration('0', '0'), null);
  assert.equal(parseCountdownDuration('-1', '0'), null);
  assert.equal(parseCountdownDuration('5', '60'), null);
  assert.equal(parseCountdownDuration('', '1'), null);
  assert.equal(parseCountdownDuration('1000', '0'), null);
});

test('countdown start, pause, reset, resume, and completion use timestamps', () => {
  const timer = new TimestampTimer(10, 'countdown');
  assert.equal(timer.start(1000), true);
  assert.equal(timer.start(1200), false);
  assert.equal(timer.read(3500), 7500);
  assert.deepEqual(timer.pause(3500), { milliseconds: 7500, completed: false });
  assert.equal(timer.read(5000), 7500);
  assert.equal(timer.start(5000), true);
  assert.equal(timer.read(7000), 5500);
  assert.equal(timer.reset(3), 3000);
  assert.equal(timer.running, false);
  assert.equal(timer.start(8000), true);
  assert.equal(timer.finishIfElapsed(11000), true);
  assert.equal(timer.read(12000), 0);
  assert.equal(timer.finishIfElapsed(12000), false);
});

test('pausing a countdown at its deadline still reports completion', () => {
  const timer = new TimestampTimer(1, 'countdown');
  timer.start(500);
  assert.deepEqual(timer.pause(1500), { milliseconds: 0, completed: true });
  assert.equal(timer.start(1600), false);
});

test('stopwatch accumulates elapsed time over pause and resume and resets to zero', () => {
  const timer = new TimestampTimer(0, 'stopwatch');
  assert.equal(timer.start(100), true);
  assert.equal(timer.read(1234), 1134);
  assert.deepEqual(timer.pause(1234), { milliseconds: 1134, completed: false });
  assert.equal(timer.start(2000), true);
  assert.equal(timer.read(2866), 2000);
  assert.equal(timer.reset(0), 0);
  assert.equal(timer.read(3000), 0);
  assert.equal(timer.running, false);
});
