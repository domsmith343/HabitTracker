import React, { useState } from 'react';
import { Plus, Archive, ChevronUp, ChevronDown, Edit2, Check, X, RefreshCw } from 'lucide-react';
import { getHabitDate } from '../utils/storage';

export default function HabitManager({ habits, onAddHabit, onRenameHabit, onArchiveHabit, onReorderHabits }) {
  const [newHabitName, setNewHabitName] = useState('');
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const activeHabits = habits.filter(h => !h.archivedAt).sort((a, b) => a.sortOrder - b.sortOrder);
  const archivedHabits = habits.filter(h => h.archivedAt);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;
    onAddHabit(newHabitName.trim());
    setNewHabitName('');
  };

  const handleStartEdit = (habit) => {
    setEditingHabitId(habit.id);
    setEditingName(habit.name);
  };

  const handleSaveEdit = (id) => {
    if (!editingName.trim()) return;
    onRenameHabit(id, editingName.trim());
    setEditingHabitId(null);
  };

  const moveHabit = (index, direction) => {
    const newActive = [...activeHabits];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= newActive.length) return;

    // Swap elements
    const temp = newActive[index];
    newActive[index] = newActive[targetIdx];
    newActive[targetIdx] = temp;

    // Update sortOrder
    const updatedHabits = habits.map(h => {
      if (h.archivedAt) return h;
      const newIndex = newActive.findIndex(activeH => activeH.id === h.id);
      return { ...h, sortOrder: newIndex };
    });

    onReorderHabits(updatedHabits);
  };

  return (
    <div className="w-full bg-zinc-900/60 border border-zinc-850 p-6 rounded-2xl backdrop-blur-md flex flex-col gap-6">
      <div>
        <h3 className="text-base font-bold text-zinc-100 mb-1">Manage Habits</h3>
        <p className="text-xs text-zinc-400">Add, rename, reorder, or archive your daily discipline goals.</p>
      </div>

      {/* Add Habit Form */}
      <form onSubmit={handleCreate} className="flex gap-2">
        <input
          type="text"
          value={newHabitName}
          onChange={(e) => setNewHabitName(e.target.value)}
          placeholder="New Habit (e.g. Gym, Read, Water)"
          className="flex-1 bg-zinc-950 border border-zinc-850 rounded-xl px-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 transition-all duration-300"
          maxLength={30}
        />
        <button
          type="submit"
          className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white px-4 py-2 rounded-xl border border-zinc-700/50 flex items-center justify-center gap-1.5 transition-all duration-300 font-medium text-sm hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      {/* Habit List */}
      <div className="flex flex-col gap-2.5">
        <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">
          Active Habits ({activeHabits.length})
        </div>

        {activeHabits.length === 0 ? (
          <div className="text-xs text-zinc-500 italic py-3 text-center bg-zinc-950/20 border border-dashed border-zinc-850 rounded-xl">
            No active habits. Create one above to get started!
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-1">
            {activeHabits.map((habit, index) => (
              <div 
                key={habit.id} 
                className="flex items-center justify-between bg-zinc-950/60 border border-zinc-850/80 px-4 py-3 rounded-xl hover:border-zinc-800 transition-colors duration-300"
              >
                {editingHabitId === habit.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-teal-500/50"
                      autoFocus
                    />
                    <button 
                      onClick={() => handleSaveEdit(habit.id)}
                      className="p-1 hover:bg-zinc-800 rounded text-teal-400 hover:text-teal-300 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setEditingHabitId(null)}
                      className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-300 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-zinc-200">{habit.name}</span>
                      <span className="text-[10px] text-zinc-500 mt-0.5">Started {habit.createdAt}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Reorder controls */}
                      <button
                        onClick={() => moveHabit(index, -1)}
                        disabled={index === 0}
                        className={`p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-350 cursor-pointer disabled:opacity-30 disabled:pointer-events-none`}
                        title="Move Up"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => moveHabit(index, 1)}
                        disabled={index === activeHabits.length - 1}
                        className={`p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-350 cursor-pointer disabled:opacity-30 disabled:pointer-events-none`}
                        title="Move Down"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>

                      {/* Edit control */}
                      <button
                        onClick={() => handleStartEdit(habit)}
                        className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                        title="Rename Habit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Archive control */}
                      <button
                        onClick={() => onArchiveHabit(habit.id, true)}
                        className="p-1.5 rounded hover:bg-red-950/30 hover:text-red-400 text-zinc-400 transition-colors duration-300 cursor-pointer"
                        title="Archive Habit"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Archive Section Toggle */}
      {archivedHabits.length > 0 && (
        <div className="border-t border-zinc-850 pt-4 flex flex-col gap-2">
          <button
            onClick={() => setShowArchived(!showArchived)}
            className="text-xs font-bold text-zinc-500 hover:text-zinc-300 uppercase tracking-wider flex items-center justify-between cursor-pointer py-1"
          >
            <span>Archived Habits ({archivedHabits.length})</span>
            <span className="text-[10px] lowercase font-normal italic">
              {showArchived ? 'hide' : 'show'}
            </span>
          </button>

          {showArchived && (
            <div className="flex flex-col gap-2 max-h-[150px] overflow-y-auto mt-1 pr-1">
              {archivedHabits.map((habit) => (
                <div 
                  key={habit.id} 
                  className="flex items-center justify-between bg-zinc-950/30 border border-zinc-900/60 px-4 py-2 rounded-xl opacity-60 hover:opacity-90 transition-opacity duration-300"
                >
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-zinc-350 line-through">{habit.name}</span>
                    <span className="text-[9px] text-zinc-650 mt-0.5">Archived {habit.archivedAt}</span>
                  </div>
                  <button
                    onClick={() => onArchiveHabit(habit.id, false)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white px-2 py-1 rounded-lg border border-zinc-750 flex items-center justify-center gap-1.5 transition-colors duration-300 font-semibold text-[10px] cursor-pointer"
                    title="Restore Habit"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Restore</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
