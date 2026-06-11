/**
 * Formats a Date object to YYYY-MM-DD in the local timezone.
 * @param {Date} date 
 * @returns {string}
 */
export function formatLocalDate(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Gets the adjusted habit tracking date string (YYYY-MM-DD).
 * Day boundary: 3:00 AM local time.
 * If current local time is 12:30 AM on June 11, it returns "2026-06-10" (yesterday).
 * @param {Date} [date] 
 * @returns {string}
 */
export function getHabitDate(date = new Date()) {
  // Subtract 3 hours (3 * 60 * 60 * 1000 milliseconds)
  const adjusted = new Date(date.getTime() - 3 * 60 * 60 * 1000);
  return formatLocalDate(adjusted);
}

/**
 * Finds habits active on a given date.
 * A habit is active if createdAt <= date AND (archivedAt is null OR archivedAt > date).
 * @param {Array} habits 
 * @param {string} date 
 * @returns {Array}
 */
export function activeHabitsOn(habits, date) {
  return habits.filter(
    (h) => h.createdAt <= date && (!h.archivedAt || h.archivedAt > date)
  );
}

/**
 * Calculates completion ratio (0.0 to 1.0) for a given date.
 * If no habits are active on that date, returns 0.
 * @param {Object} dayLogs 
 * @param {Array} habits 
 * @param {string} date 
 * @returns {number}
 */
export function ratioFor(dayLogs, habits, date) {
  const active = activeHabitsOn(habits, date);
  if (active.length === 0) return 0;
  
  const log = dayLogs[date];
  if (!log || !log.completedHabitIds) return 0;
  
  // Intersect log completions with active habits on that day
  const activeIds = new Set(active.map((h) => h.id));
  const completedActiveCount = log.completedHabitIds.filter((id) =>
    activeIds.has(id)
  ).length;
  
  return completedActiveCount / active.length;
}

/**
 * Returns the earliest createdAt date among all habits.
 * @param {Array} habits 
 * @returns {string|null}
 */
export function firstTrackedDate(habits) {
  if (!habits || habits.length === 0) return null;
  const createdDates = habits.map((h) => h.createdAt);
  return createdDates.reduce(
    (earliest, cur) => (cur < earliest ? cur : earliest),
    createdDates[0]
  );
}

/**
 * Subtracts 1 day from a YYYY-MM-DD date string.
 * @param {string} dateStr 
 * @returns {string}
 */
export function getYesterday(dateStr) {
  const d = new Date(dateStr + 'T12:00:00'); // Use mid-day to avoid TZ boundary issues
  d.setDate(d.getDate() - 1);
  return formatLocalDate(d);
}

/**
 * Generates an array of all dates (YYYY-MM-DD) in a range, inclusive.
 * @param {string} startStr 
 * @param {string} endStr 
 * @returns {Array<string>}
 */
export function getDatesInRange(startStr, endStr) {
  const dates = [];
  let current = new Date(startStr + 'T12:00:00');
  const end = new Date(endStr + 'T12:00:00');
  while (current <= end) {
    dates.push(formatLocalDate(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

/**
 * Detects all closed, unexcused zero-days from firstTrackedDate to yesterday (inclusive).
 * A closed zero-day is a date before todayStr where:
 * 1. Habits were active (>0 active habits).
 * 2. 0 habits were completed.
 * 3. No excuse has been logged covering this date.
 * @param {Array} habits 
 * @param {Object} dayLogs 
 * @param {Array} excuses 
 * @param {string} todayStr 
 * @returns {Array<string>}
 */
export function detectUnexcusedZeroDays(habits, dayLogs, excuses, todayStr) {
  const start = firstTrackedDate(habits);
  if (!start) return [];
  
  const yesterdayStr = getYesterday(todayStr);
  if (yesterdayStr < start) return []; // No closed days yet
  
  const allClosedDays = getDatesInRange(start, yesterdayStr);
  const unexcused = [];
  
  for (const date of allClosedDays) {
    // Check if there are active habits on this day
    const active = activeHabitsOn(habits, date);
    if (active.length === 0) continue;
    
    // Check if they completed any habits
    const log = dayLogs[date];
    const completedCount = log && log.completedHabitIds
      ? log.completedHabitIds.filter((id) => active.some((h) => h.id === id)).length
      : 0;
      
    if (completedCount === 0) {
      // It's a zero day! Is it excused?
      const isExcused = excuses.some(
        (e) => e.dateStart <= date && date <= e.dateEnd
      );
      if (!isExcused) {
        unexcused.push(date);
      }
    }
  }
  return unexcused;
}

/**
 * Groups unexcused zero-days into contiguous blocks.
 * If a block has length > 7, it is collapsed into a single range item.
 * Otherwise, it remains as individual single-day items.
 * @param {Array<string>} unexcusedDates 
 * @returns {Array<Object>} Array of items, each being { type: 'single'|'range', dateStart, dateEnd, missedCount }
 */
export function groupUnexcusedDays(unexcusedDates) {
  if (!unexcusedDates || unexcusedDates.length === 0) return [];
  
  // Sort dates chronologically
  const sorted = [...unexcusedDates].sort();
  
  // Group into contiguous blocks
  const blocks = [];
  let currentBlock = [sorted[0]];
  
  for (let i = 1; i < sorted.length; i++) {
    const prevDate = new Date(sorted[i - 1] + 'T12:00:00');
    const curDate = new Date(sorted[i] + 'T12:00:00');
    const diffTime = curDate - prevDate;
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      currentBlock.push(sorted[i]);
    } else {
      blocks.push(currentBlock);
      currentBlock = [sorted[i]];
    }
  }
  blocks.push(currentBlock);
  
  // Process blocks: collapse if length > 7
  const result = [];
  for (const block of blocks) {
    if (block.length > 7) {
      result.push({
        type: 'range',
        dateStart: block[0],
        dateEnd: block[block.length - 1],
        missedCount: block.length
      });
    } else {
      for (const date of block) {
        result.push({
          type: 'single',
          dateStart: date,
          dateEnd: date,
          missedCount: 1
        });
      }
    }
  }
  return result;
}

const LOCAL_STORAGE_KEY = 'gridstreak_v2_data';

export const DEFAULT_STATE = {
  schemaVersion: 1,
  settings: {
    brandColor: '#14b8a6', // Teal default
    lastBackupAt: null
  },
  habits: [],
  dayLogs: {},
  excuses: []
};

/**
 * Loads the application state from localStorage.
 * @returns {Object}
 */
export function loadState() {
  try {
    const dataStr = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!dataStr) return DEFAULT_STATE;
    const parsed = JSON.parse(dataStr);
    return {
      schemaVersion: parsed.schemaVersion || 1,
      settings: { ...DEFAULT_STATE.settings, ...parsed.settings },
      habits: parsed.habits || [],
      dayLogs: parsed.dayLogs || {},
      excuses: parsed.excuses || []
    };
  } catch (e) {
    console.error('Error loading state from localStorage:', e);
    return DEFAULT_STATE;
  }
}

/**
 * Saves the application state to localStorage.
 * @param {Object} state 
 */
export function saveState(state) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving state to localStorage:', e);
  }
}
