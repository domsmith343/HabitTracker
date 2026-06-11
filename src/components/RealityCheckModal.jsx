import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle, ChevronRight, HelpCircle } from 'lucide-react';
import { groupUnexcusedDays, getHabitDate } from '../utils/storage';

const PRESET_CHIPS = ['Sick', 'Lazy', 'Travel', 'Forgot', 'Life Happened'];

export default function RealityCheckModal({ unexcusedDays, onSubmitExcuses }) {
  const [itemsToExcuse, setItemsToExcuse] = useState([]);
  const [excuseData, setExcuseData] = useState({}); // key: `${dateStart}_${dateEnd}`, value: { reason: '', note: '' }
  const [error, setError] = useState('');

  useEffect(() => {
    const grouped = groupUnexcusedDays(unexcusedDays);
    setItemsToExcuse(grouped);
    
    // Initialize empty values
    const initial = {};
    grouped.forEach(item => {
      const key = `${item.dateStart}_${item.dateEnd}`;
      initial[key] = { reason: '', note: '' };
    });
    setExcuseData(initial);
  }, [unexcusedDays]);

  const handleSelectChip = (key, chip) => {
    setExcuseData(prev => ({
      ...prev,
      [key]: { ...prev[key], reason: chip }
    }));
    setError('');
  };

  const handleNoteChange = (key, text) => {
    setExcuseData(prev => ({
      ...prev,
      [key]: { ...prev[key], note: text }
    }));
  };

  const handleApplyToAll = (key) => {
    const source = excuseData[key];
    if (!source || !source.reason) return;
    
    const updated = {};
    itemsToExcuse.forEach(item => {
      const itemKey = `${item.dateStart}_${item.dateEnd}`;
      updated[itemKey] = { reason: source.reason, note: source.note || '' };
    });
    setExcuseData(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate that all items have reasons
    const incomplete = itemsToExcuse.some(item => {
      const key = `${item.dateStart}_${item.dateEnd}`;
      return !excuseData[key]?.reason;
    });

    if (incomplete) {
      setError('Please provide a reason for all missed days.');
      return;
    }

    // Convert excuseData to array of excuses matching the schema
    const todayStr = getHabitDate();
    const finalExcuses = itemsToExcuse.map(item => {
      const key = `${item.dateStart}_${item.dateEnd}`;
      return {
        dateStart: item.dateStart,
        dateEnd: item.dateEnd,
        reason: excuseData[key].reason,
        note: excuseData[key].note?.trim() || null,
        loggedAt: todayStr
      };
    });

    onSubmitExcuses(finalExcuses);
  };

  if (unexcusedDays.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/95 backdrop-blur-xl overflow-y-auto">
      <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl p-6 md:p-8 my-8 flex flex-col gap-6 max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex flex-col items-center text-center gap-2 border-b border-zinc-850 pb-5">
          <div className="w-12 h-12 rounded-full bg-red-950/50 border border-red-500/30 flex items-center justify-center text-red-500 animate-pulse">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-zinc-100 mt-2 uppercase tracking-wide">
            Reality Check: Failed Days
          </h2>
          <p className="text-xs text-zinc-400 max-w-md">
            You missed completing your daily goals. Own your failures by documenting the reasons below before starting today's grind.
          </p>
        </div>

        {/* Scrollable Form Area */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-5 overflow-y-auto pr-1">
          <div className="flex flex-col gap-4">
            {itemsToExcuse.map((item, index) => {
              const key = `${item.dateStart}_${item.dateEnd}`;
              const val = excuseData[key] || { reason: '', note: '' };
              
              return (
                <div 
                  key={key} 
                  className="bg-zinc-950/60 border border-zinc-850 p-5 rounded-2xl flex flex-col gap-4"
                >
                  {/* Header/Date display */}
                  <div className="flex items-center justify-between border-b border-zinc-900 pb-2">
                    <span className="text-xs font-bold text-zinc-200">
                      {item.type === 'range' ? (
                        <span className="flex items-center gap-1.5 text-red-400">
                          Disappeared from {item.dateStart} to {item.dateEnd} ({item.missedCount} days)
                        </span>
                      ) : (
                        <span>Missed day: {item.dateStart}</span>
                      )}
                    </span>
                    {itemsToExcuse.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleApplyToAll(key)}
                        disabled={!val.reason}
                        className="text-[10px] font-bold text-zinc-500 hover:text-teal-400 transition-colors duration-300 disabled:opacity-30 disabled:pointer-events-none cursor-pointer uppercase tracking-wider"
                      >
                        Apply to all
                      </button>
                    )}
                  </div>

                  {/* Preset Chips */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      Why did you miss this?
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_CHIPS.map(chip => {
                        const isSelected = val.reason === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => handleSelectChip(key, chip)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-300 cursor-pointer ${
                              isSelected
                                ? 'bg-zinc-200 text-zinc-900 border-zinc-100 hover:bg-white scale-105 shadow-md shadow-zinc-200/5'
                                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border-zinc-800'
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Free Text Note */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      Notes (Optional details)
                    </label>
                    <input
                      type="text"
                      value={val.note}
                      onChange={(e) => handleNoteChange(key, e.target.value)}
                      placeholder="Add specific details..."
                      className="bg-zinc-900 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-650 focus:outline-none focus:border-zinc-700 focus:ring-1 focus:ring-zinc-700/50 transition-all duration-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Validation Error */}
          {error && (
            <div className="text-xs text-red-400 font-bold bg-red-950/20 border border-red-900/50 px-4 py-2.5 rounded-xl text-center">
              {error}
            </div>
          )}

          {/* Submit Action */}
          <div className="border-t border-zinc-850 pt-5 flex items-center justify-end mt-2">
            <button
              type="submit"
              className="bg-zinc-100 hover:bg-white text-zinc-900 px-6 py-3 rounded-xl border border-zinc-200/20 flex items-center justify-center gap-2 transition-all duration-300 font-extrabold text-sm hover:scale-105 active:scale-95 shadow-xl shadow-white/5 hover:shadow-white/10 cursor-pointer"
            >
              <span>Submit Excuses & Unlock</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
