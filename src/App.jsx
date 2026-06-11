import React, { useState, useEffect, useMemo } from 'react';
import { 
  getHabitDate, 
  loadState, 
  saveState, 
  detectUnexcusedZeroDays, 
  activeHabitsOn, 
  firstTrackedDate,
  getYesterday,
  getDatesInRange
} from './utils/storage';
import Heatmap from './components/Heatmap';
import TodayChecklist from './components/TodayChecklist';
import HabitManager from './components/HabitManager';
import RealityCheckModal from './components/RealityCheckModal';
import SettingsModal from './components/SettingsModal';
import { 
  Flame, 
  Trophy, 
  Target, 
  Settings, 
  AlertTriangle, 
  BarChart3, 
  Calendar,
  Frown,
  Activity,
  Smile,
  ShieldCheck
} from 'lucide-react';

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [selectedDate, setSelectedDate] = useState(() => getHabitDate());
  const [showSettings, setShowSettings] = useState(false);
  const [storagePersisted, setStoragePersisted] = useState(false);
  
  // Nudge banner state
  const [nudgeDismissed, setNudgeDismissed] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  const todayStr = getHabitDate();

  // Reset selectedDate if today changes (e.g. overnight)
  useEffect(() => {
    const interval = setInterval(() => {
      const currentToday = getHabitDate();
      if (currentToday !== todayStr) {
        setSelectedDate(currentToday);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [todayStr]);

  // Request storage persistence silently on first habit creation
  const triggerStoragePersistence = () => {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().then(granted => {
        setStoragePersisted(granted);
        console.log('Storage persistence request granted:', granted);
      });
    }
  };

  // Find unexcused zero days since installation
  const unexcusedDays = useMemo(() => {
    return detectUnexcusedZeroDays(state.habits, state.dayLogs, state.excuses, todayStr);
  }, [state.habits, state.dayLogs, state.excuses, todayStr]);

  // Calculate Streak Stats
  const currentStreak = useMemo(() => {
    const start = firstTrackedDate(state.habits);
    if (!start) return 0;

    const todayActive = activeHabitsOn(state.habits, todayStr);
    const todayLog = state.dayLogs[todayStr];
    const todayCompleted = todayLog && todayLog.completedHabitIds
      ? todayLog.completedHabitIds.filter(id => todayActive.some(h => h.id === id)).length
      : 0;

    let streak = 0;
    let checkDate;

    if (todayActive.length > 0 && todayCompleted > 0) {
      streak = 1;
      checkDate = getYesterday(todayStr);
    } else {
      checkDate = getYesterday(todayStr);
    }

    while (checkDate >= start) {
      const active = activeHabitsOn(state.habits, checkDate);
      if (active.length === 0) {
        checkDate = getYesterday(checkDate);
        continue;
      }

      const log = state.dayLogs[checkDate];
      const completed = log && log.completedHabitIds
        ? log.completedHabitIds.filter(id => active.some(h => h.id === id)).length
        : 0;

      if (completed > 0) {
        streak++;
      } else {
        break;
      }
      checkDate = getYesterday(checkDate);
    }
    return streak;
  }, [state.habits, state.dayLogs, todayStr]);

  const longestStreak = useMemo(() => {
    const start = firstTrackedDate(state.habits);
    if (!start) return 0;

    const dates = getDatesInRange(start, todayStr);
    let maxStreak = 0;
    let runningStreak = 0;

    for (const date of dates) {
      const active = activeHabitsOn(state.habits, date);
      if (active.length === 0) continue;

      const log = state.dayLogs[date];
      const completed = log && log.completedHabitIds
        ? log.completedHabitIds.filter(id => active.some(h => h.id === id)).length
        : 0;

      if (completed > 0) {
        runningStreak++;
        if (runningStreak > maxStreak) {
          maxStreak = runningStreak;
        }
      } else {
        runningStreak = 0;
      }
    }
    return maxStreak;
  }, [state.habits, state.dayLogs, todayStr]);

  // Backup nudge calculation
  const showBackupNudge = useMemo(() => {
    if (nudgeDismissed) return false;
    const start = firstTrackedDate(state.habits);
    if (!start) return false;

    const lastBackup = state.settings.lastBackupAt;
    const lastBackupDate = lastBackup ? new Date(lastBackup + 'T12:00:00') : new Date(start + 'T12:00:00');
    const todayDate = new Date(todayStr + 'T12:00:00');
    const daysSinceLastBackup = Math.round((todayDate - lastBackupDate) / (1000 * 60 * 60 * 24));
    
    // Nudge if never backed up and first habit is 30+ days old, OR it has been 30+ days since last backup
    return daysSinceLastBackup >= 30;
  }, [state.settings.lastBackupAt, state.habits, todayStr, nudgeDismissed]);

  const handleDismissNudge = () => {
    setNudgeDismissed(true);
    // Persist dismissal timestamp in localStorage to silence it for 30 days
    localStorage.setItem('gridstreak_nudge_dismissed_at', todayStr);
  };

  // State mutators
  const handleAddHabit = (name) => {
    const isFirstHabit = state.habits.length === 0;
    const id = 'hab_' + Math.random().toString(36).substr(2, 9);
    
    const newHabit = {
      id,
      name,
      createdAt: todayStr,
      archivedAt: null,
      sortOrder: state.habits.filter(h => !h.archivedAt).length
    };

    setState(prev => ({
      ...prev,
      habits: [...prev.habits, newHabit]
    }));

    if (isFirstHabit) {
      triggerStoragePersistence();
    }
  };

  const handleRenameHabit = (id, newName) => {
    setState(prev => ({
      ...prev,
      habits: prev.habits.map(h => h.id === id ? { ...h, name: newName } : h)
    }));
  };

  const handleArchiveHabit = (id, isArchive) => {
    setState(prev => ({
      ...prev,
      habits: prev.habits.map(h => 
        h.id === id 
          ? { ...h, archivedAt: isArchive ? todayStr : null } 
          : h
      )
    }));
  };

  const handleReorderHabits = (updatedHabits) => {
    setState(prev => ({
      ...prev,
      habits: updatedHabits
    }));
  };

  const handleToggleHabit = (date, habitId) => {
    setState(prev => {
      const logs = { ...prev.dayLogs };
      const currentLog = logs[date] || { completedHabitIds: [] };
      let updatedIds;

      if (currentLog.completedHabitIds.includes(habitId)) {
        updatedIds = currentLog.completedHabitIds.filter(id => id !== habitId);
      } else {
        updatedIds = [...currentLog.completedHabitIds, habitId];
      }

      if (updatedIds.length === 0) {
        delete logs[date];
      } else {
        logs[date] = { completedHabitIds: updatedIds };
      }

      return {
        ...prev,
        dayLogs: logs
      };
    });
  };

  const handleSaveColor = (color) => {
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        brandColor: color
      }
    }));
  };

  const handleImportBackup = (importedState) => {
    setState(importedState);
    setNudgeDismissed(false);
  };

  const handleSubmitExcuses = (newExcuses) => {
    setState(prev => ({
      ...prev,
      excuses: [...prev.excuses, ...newExcuses]
    }));
  };

  // Excuse Breakdown calculation
  const excuseBreakdown = useMemo(() => {
    const counts = { Sick: 0, Lazy: 0, Travel: 0, Forgot: 0, 'Life Happened': 0 };
    state.excuses.forEach(e => {
      const d1 = new Date(e.dateStart + 'T12:00:00');
      const d2 = new Date(e.dateEnd + 'T12:00:00');
      const diffDays = Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
      counts[e.reason] = (counts[e.reason] || 0) + diffDays;
    });
    return counts;
  }, [state.excuses]);

  const totalExcusedDays = Object.values(excuseBreakdown).reduce((sum, c) => sum + c, 0);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center">
      {/* 1. Reality Check Modal (blocking if there are unexcused days) */}
      {unexcusedDays.length > 0 && (
        <RealityCheckModal 
          unexcusedDays={unexcusedDays}
          onSubmitExcuses={handleSubmitExcuses}
        />
      )}

      {/* 2. Main App Content */}
      <div className="w-full max-w-5xl px-4 py-6 md:py-10 flex flex-col gap-6">
        
        {/* Header Section */}
        <header className="flex items-center justify-between border-b border-zinc-900 pb-5">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xl shadow-lg"
              style={{ 
                backgroundColor: state.settings.brandColor,
                color: '#09090b',
                boxShadow: `0 0 15px ${state.settings.brandColor}30` 
              }}
            >
              GS
            </div>
            <div>
              <h1 id="main-title" className="text-lg font-black tracking-wider uppercase text-zinc-100 flex items-center gap-2">
                GridStreak <span className="text-[10px] text-zinc-500 lowercase font-medium border border-zinc-850 px-1.5 py-0.5 rounded">v2</span>
              </h1>
              <p className="text-[11px] text-zinc-550 mt-0.5 font-bold tracking-wide uppercase">No-Frills discipline heatmap</p>
            </div>
          </div>

          {/* Stats & Actions */}
          <div className="flex items-center gap-3">
            {/* Streak Widget */}
            <div className="flex items-center gap-4 bg-zinc-900/60 border border-zinc-850 px-4 py-1.5 rounded-2xl backdrop-blur-md">
              <div className="flex items-center gap-1.5" title="Current Streak">
                <Flame className="w-4 h-4 text-orange-500 fill-orange-500/10" />
                <div className="flex flex-col">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider leading-none">Streak</span>
                  <span className="text-sm font-black text-zinc-200 mt-0.5 leading-none">{currentStreak}d</span>
                </div>
              </div>
              <div className="w-px h-6 bg-zinc-800" />
              <div className="flex items-center gap-1.5" title="Longest Streak">
                <Trophy className="w-4 h-4 text-amber-500 fill-amber-500/10" />
                <div className="flex flex-col">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider leading-none">Best</span>
                  <span className="text-sm font-black text-zinc-200 mt-0.5 leading-none">{longestStreak}d</span>
                </div>
              </div>
            </div>

            {/* Settings button */}
            <button
              id="settings-btn"
              onClick={() => setShowSettings(true)}
              className="p-3 bg-zinc-900/60 border border-zinc-850 rounded-2xl hover:border-zinc-700 transition-colors duration-300 hover:text-white cursor-pointer"
              title="Open Settings"
            >
              <Settings className="w-4 h-4 text-zinc-450" />
            </button>
          </div>
        </header>

        {/* Backup Nudge Banner */}
        {showBackupNudge && (
          <div className="bg-zinc-900 border border-zinc-850 px-5 py-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-scale-in">
            <div className="flex gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="flex flex-col">
                <h4 className="text-xs font-bold text-zinc-200">Secure Your Progress</h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  It has been 30+ days since your last backup export. Make a local JSON copy to protect your streak.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 self-end sm:self-auto">
              <button
                onClick={() => setShowSettings(true)}
                className="text-[10px] font-black uppercase bg-zinc-800 hover:bg-zinc-750 text-zinc-200 px-3.5 py-2 rounded-xl transition-all duration-300 cursor-pointer"
              >
                Go to Backup
              </button>
              <button
                onClick={handleDismissNudge}
                className="text-[10px] font-bold uppercase text-zinc-500 hover:text-zinc-350 px-2.5 py-2 rounded-xl transition-all duration-300 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* 3. Heatmap Display Section */}
        <section>
          <Heatmap
            habits={state.habits}
            dayLogs={state.dayLogs}
            excuses={state.excuses}
            brandColor={state.settings.brandColor}
            onCellClick={(date) => setSelectedDate(date)}
          />
        </section>

        {/* 4. Checklist & Habit Management Section */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 w-full">
            <TodayChecklist
              habits={state.habits}
              dayLogs={state.dayLogs}
              excuses={state.excuses}
              selectedDate={selectedDate}
              brandColor={state.settings.brandColor}
              onToggleHabit={handleToggleHabit}
            />
          </div>
          <div className="md:col-span-5 w-full">
            <HabitManager
              habits={state.habits}
              onAddHabit={handleAddHabit}
              onRenameHabit={handleRenameHabit}
              onArchiveHabit={handleArchiveHabit}
              onReorderHabits={handleReorderHabits}
            />
          </div>
        </section>

        {/* 5. Reality Check Log (Excuse breakdown & explorer) */}
        {state.excuses.length > 0 && (
          <section className="bg-zinc-900/60 border border-zinc-850 p-6 rounded-2xl backdrop-blur-md flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-zinc-850/60 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-zinc-400" />
                <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">Excuse Reality Check Log</h3>
              </div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                Total failures: {totalExcusedDays} days
              </span>
            </div>

            {/* excuse breakdown charts */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {Object.entries(excuseBreakdown).map(([reason, count]) => {
                const percentage = totalExcusedDays > 0 ? (count / totalExcusedDays) * 100 : 0;
                
                return (
                  <div key={reason} className="bg-zinc-950/60 border border-zinc-900/80 p-3.5 rounded-xl flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-zinc-550 uppercase tracking-wider">{reason}</span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-lg font-black text-zinc-200">{count}</span>
                      <span className="text-[10px] font-bold text-zinc-500">d</span>
                    </div>
                    {/* simple progress bar */}
                    <div className="w-full h-1 bg-zinc-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full"
                        style={{ 
                          width: `${percentage}%`,
                          backgroundColor: reason === 'Lazy' ? '#f43f5e' : '#71717a'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* List of past excuses */}
            <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto pr-1">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Chronological Feed</span>
              {[...state.excuses].reverse().map((excuse, idx) => {
                const isRange = excuse.dateStart !== excuse.dateEnd;
                
                return (
                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-zinc-950/40 border border-zinc-900/60 px-4 py-3 rounded-xl gap-2.5">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                      <span className="text-xs font-semibold text-zinc-300">
                        {isRange ? `${excuse.dateStart} to ${excuse.dateEnd}` : excuse.dateStart}
                      </span>
                      {isRange && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 bg-red-950/40 border border-red-900/30 text-red-400 rounded">
                          Gap Log
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        excuse.reason === 'Lazy' 
                          ? 'bg-red-950/40 border-red-900/30 text-red-400' 
                          : 'bg-zinc-800 border-zinc-750 text-zinc-300'
                      }`}>
                        {excuse.reason}
                      </span>
                      {excuse.note && (
                        <span className="text-xs text-zinc-450 italic max-w-[200px] truncate" title={excuse.note}>
                          "{excuse.note}"
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </div>

      {/* 6. Settings Modal overlay */}
      {showSettings && (
        <SettingsModal
          settings={state.settings}
          state={state}
          onSaveColor={handleSaveColor}
          onImportBackup={handleImportBackup}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
