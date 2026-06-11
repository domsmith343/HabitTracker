import React from 'react';
import { CheckSquare, Square, Calendar, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { activeHabitsOn, getHabitDate } from '../utils/storage';
import confetti from 'canvas-confetti';

export default function TodayChecklist({ 
  habits, 
  dayLogs, 
  excuses, 
  selectedDate, 
  brandColor, 
  onToggleHabit 
}) {
  const todayStr = getHabitDate();
  const isToday = selectedDate === todayStr;
  
  // Find active habits for the selected date
  const activeHabits = activeHabitsOn(habits, selectedDate)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  
  // Find completed habits from dayLogs
  const log = dayLogs[selectedDate];
  const completedIds = log ? log.completedHabitIds : [];
  
  const completedCount = activeHabits.filter(h => completedIds.includes(h.id)).length;
  const totalCount = activeHabits.length;
  const ratio = totalCount > 0 ? completedCount / totalCount : 0;
  
  // Find excuse if any
  const excuse = excuses.find(e => e.dateStart <= selectedDate && selectedDate <= e.dateEnd);

  const handleToggle = (habitId) => {
    if (!isToday) return; // Read-only for past dates
    
    const wasCompleted = completedIds.includes(habitId);
    
    // Trigger canvas-confetti if checking the last item for 100% completion!
    if (!wasCompleted && completedCount === totalCount - 1) {
      triggerConfetti();
    }
    
    onToggleHabit(selectedDate, habitId);
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: [brandColor, '#ffffff', '#10b981', '#3b82f6']
    });
  };

  return (
    <div className="w-full bg-zinc-900/60 border border-zinc-850 p-6 rounded-2xl backdrop-blur-md flex flex-col gap-5">
      {/* Title / Date Header */}
      <div className="flex items-center justify-between border-b border-zinc-850/60 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-zinc-400" />
          <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
            {isToday ? "Today's Grind" : `Logs: ${selectedDate}`}
          </h3>
        </div>
        {!isToday && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded-lg">
            <Lock className="w-3 h-3" />
            <span>Frozen History</span>
          </span>
        )}
      </div>

      {/* Empty State */}
      {totalCount === 0 ? (
        <div className="text-sm text-zinc-500 italic py-8 text-center flex flex-col items-center gap-2">
          <AlertCircle className="w-8 h-8 text-zinc-700" />
          {isToday ? (
            <span>No active habits today. Create one in the Habit Manager!</span>
          ) : (
            <span>No habits were tracking on this day.</span>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Progress Summary */}
          <div className="flex items-center justify-between bg-zinc-950/40 border border-zinc-850/50 px-4 py-3 rounded-xl">
            <div className="flex flex-col">
              <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Completion</span>
              <span className="text-lg font-bold text-zinc-100 mt-0.5">
                {completedCount} / {totalCount} completed
              </span>
            </div>
            <div className="relative w-12 h-12 flex items-center justify-center">
              {/* Simple SVG Circular Progress */}
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  className="stroke-zinc-800"
                  strokeWidth="4"
                  fill="transparent"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  style={{
                    stroke: brandColor,
                    strokeDasharray: 2 * Math.PI * 20,
                    strokeDashoffset: 2 * Math.PI * 20 * (1 - ratio),
                    transition: 'stroke-dashoffset 0.5s ease',
                    filter: ratio === 1 ? `drop-shadow(0 0 4px ${brandColor})` : undefined
                  }}
                  strokeWidth="4"
                  fill="transparent"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[10px] font-extrabold text-zinc-300">
                {Math.round(ratio * 100)}%
              </span>
            </div>
          </div>

          {/* List of Checklist Items */}
          <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
            {activeHabits.map((habit) => {
              const isCompleted = completedIds.includes(habit.id);
              
              return (
                <div
                  key={habit.id}
                  onClick={() => handleToggle(habit.id)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all duration-300 ${
                    isToday 
                      ? 'cursor-pointer hover:bg-zinc-800/40 hover:scale-[1.01] active:scale-[0.99]' 
                      : 'cursor-default'
                  } ${
                    isCompleted 
                      ? 'bg-zinc-900/40 border-zinc-800/80 text-zinc-300' 
                      : 'bg-zinc-950/60 border-zinc-850 text-zinc-400'
                  }`}
                >
                  <span className={`text-sm font-medium ${isCompleted ? 'line-through text-zinc-500' : ''}`}>
                    {habit.name}
                  </span>

                  <div>
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 transition-transform duration-300" style={{ color: brandColor }} />
                    ) : (
                      <Square className="w-5 h-5 text-zinc-700 hover:text-zinc-500 transition-colors duration-300" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Excuse feedback if 0 completions and has an excuse */}
          {completedCount === 0 && excuse && (
            <div className="bg-zinc-950/80 border border-zinc-850 p-4 rounded-xl flex flex-col gap-1.5 mt-1">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Excuse Registered</span>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold px-2 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-zinc-200">
                  {excuse.reason}
                </span>
                <span className="text-[10px] text-zinc-500 italic">
                  Filed at {excuse.loggedAt}
                </span>
              </div>
              {excuse.note && (
                <p className="text-xs text-zinc-400 italic bg-zinc-900/40 border border-zinc-850/50 p-2 rounded-lg mt-1">
                  "{excuse.note}"
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
