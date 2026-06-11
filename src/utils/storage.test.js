import test from 'node:test';
import assert from 'node:assert';
import {
  getHabitDate,
  activeHabitsOn,
  ratioFor,
  firstTrackedDate,
  detectUnexcusedZeroDays,
  groupUnexcusedDays
} from './storage.js';

test('getHabitDate should adjust for 3:00 AM local time boundary', () => {
  // June 11, 2026, 2:30 AM local time -> Should be June 10
  const earlyAM = new Date('2026-06-11T02:30:00');
  assert.strictEqual(getHabitDate(earlyAM), '2026-06-10');

  // June 11, 2026, 3:30 AM local time -> Should be June 11
  const lateAM = new Date('2026-06-11T03:30:00');
  assert.strictEqual(getHabitDate(lateAM), '2026-06-11');

  // June 11, 2026, 11:30 PM local time -> Should be June 11
  const PM = new Date('2026-06-11T23:30:00');
  assert.strictEqual(getHabitDate(PM), '2026-06-11');
});

test('activeHabitsOn should check creation and archive dates', () => {
  const habits = [
    { id: '1', name: 'Habit 1', createdAt: '2026-06-01', archivedAt: null },
    { id: '2', name: 'Habit 2', createdAt: '2026-06-05', archivedAt: '2026-06-10' },
  ];

  // Before any habits
  assert.deepEqual(activeHabitsOn(habits, '2026-05-31'), []);

  // After first habit created
  const activeOnJune1 = activeHabitsOn(habits, '2026-06-01');
  assert.strictEqual(activeOnJune1.length, 1);
  assert.strictEqual(activeOnJune1[0].id, '1');

  // Both habits active
  const activeOnJune6 = activeHabitsOn(habits, '2026-06-06');
  assert.strictEqual(activeOnJune6.length, 2);

  // After second habit archived (archivedAt = 2026-06-10, meaning active until June 9, archived starting June 10)
  const activeOnJune10 = activeHabitsOn(habits, '2026-06-10');
  assert.strictEqual(activeOnJune10.length, 1);
  assert.strictEqual(activeOnJune10[0].id, '1');
});

test('ratioFor should calculate the correct completion ratio', () => {
  const habits = [
    { id: '1', name: 'H1', createdAt: '2026-06-01', archivedAt: null },
    { id: '2', name: 'H2', createdAt: '2026-06-01', archivedAt: null },
  ];

  const dayLogs = {
    '2026-06-01': { completedHabitIds: ['1'] }, // 1/2 completed = 0.5
    '2026-06-02': { completedHabitIds: ['1', '2'] }, // 2/2 completed = 1.0
    '2026-06-03': { completedHabitIds: [] }, // 0/2 completed = 0.0
  };

  assert.strictEqual(ratioFor(dayLogs, habits, '2026-06-01'), 0.5);
  assert.strictEqual(ratioFor(dayLogs, habits, '2026-06-02'), 1.0);
  assert.strictEqual(ratioFor(dayLogs, habits, '2026-06-03'), 0.0);
  assert.strictEqual(ratioFor(dayLogs, habits, '2026-06-04'), 0.0); // No log entry
});

test('firstTrackedDate should return the earliest createdAt date', () => {
  const habits = [
    { id: '2', createdAt: '2026-06-05' },
    { id: '1', createdAt: '2026-06-01' },
    { id: '3', createdAt: '2026-06-10' },
  ];
  assert.strictEqual(firstTrackedDate(habits), '2026-06-01');
  assert.strictEqual(firstTrackedDate([]), null);
});

test('detectUnexcusedZeroDays should return closed zero-days without excuses', () => {
  const habits = [
    { id: '1', createdAt: '2026-06-01', archivedAt: null }
  ];

  const dayLogs = {
    '2026-06-01': { completedHabitIds: ['1'] }, // done
    '2026-06-02': { completedHabitIds: [] }, // zero day, unexcused
    '2026-06-03': { completedHabitIds: [] }, // zero day, excused
    '2026-06-04': { completedHabitIds: [] }, // zero day, unexcused
  };

  const excuses = [
    { dateStart: '2026-06-03', dateEnd: '2026-06-03', reason: 'Sick' }
  ];

  // Let today be June 5. Yesterday (June 4) is closed.
  const unexcused = detectUnexcusedZeroDays(habits, dayLogs, excuses, '2026-06-05');
  assert.deepEqual(unexcused, ['2026-06-02', '2026-06-04']);
});

test('groupUnexcusedDays should collapse groups longer than 7 days into ranges', () => {
  // 9 contiguous days
  const unexcusedDates = [
    '2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04',
    '2026-06-05', '2026-06-06', '2026-06-07', '2026-06-08', '2026-06-09'
  ];

  const grouped = groupUnexcusedDays(unexcusedDates);
  assert.strictEqual(grouped.length, 1);
  assert.strictEqual(grouped[0].type, 'range');
  assert.strictEqual(grouped[0].dateStart, '2026-06-01');
  assert.strictEqual(grouped[0].dateEnd, '2026-06-09');
  assert.strictEqual(grouped[0].missedCount, 9);

  // 6 contiguous days (should remain single days)
  const unexcusedDatesShort = [
    '2026-06-01', '2026-06-02', '2026-06-03',
    '2026-06-04', '2026-06-05', '2026-06-06'
  ];
  const groupedShort = groupUnexcusedDays(unexcusedDatesShort);
  assert.strictEqual(groupedShort.length, 6);
  assert.strictEqual(groupedShort[0].type, 'single');
  assert.strictEqual(groupedShort[0].dateStart, '2026-06-01');

  // Gaps: 8 days in a row, then a 1 day gap, then 1 day
  const unexcusedMixed = [
    '2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04',
    '2026-06-05', '2026-06-06', '2026-06-07', '2026-06-08',
    // 2026-06-09 is not in list (either completed or not tracking)
    '2026-06-10'
  ];
  const groupedMixed = groupUnexcusedDays(unexcusedMixed);
  assert.strictEqual(groupedMixed.length, 2);
  assert.strictEqual(groupedMixed[0].type, 'range'); // length 8
  assert.strictEqual(groupedMixed[0].dateStart, '2026-06-01');
  assert.strictEqual(groupedMixed[0].dateEnd, '2026-06-08');
  assert.strictEqual(groupedMixed[1].type, 'single'); // length 1
  assert.strictEqual(groupedMixed[1].dateStart, '2026-06-10');
});
