import React, { useState } from 'react';
import { 
  getHabitDate, 
  activeHabitsOn, 
  ratioFor, 
  firstTrackedDate, 
  formatLocalDate 
} from '../utils/storage';
import { HelpCircle, ShieldAlert } from 'lucide-react';

export default function Heatmap({ habits, dayLogs, excuses, brandColor, onCellClick }) {
  const [selectedCell, setSelectedCell] = useState(null);

  const todayStr = getHabitDate();
  const firstTracked = firstTrackedDate(habits);

  // Generate 53 weeks (371 days) ending on the current week's Saturday
  const todayDate = new Date(todayStr + 'T12:00:00');
  const todayDayOfWeek = todayDate.getDay(); // 0 = Sun, 6 = Sat

  const sundayOfCurrentWeek = new Date(todayDate);
  sundayOfCurrentWeek.setDate(todayDate.getDate() - todayDayOfWeek);

  const startDate = new Date(sundayOfCurrentWeek);
  startDate.setDate(sundayOfCurrentWeek.getDate() - 52 * 7);

  // Build grid data: 53 columns, 7 rows per column
  const grid = [];
  const monthLabels = []; // Elements indicating where months change

  for (let c = 0; c < 53; c++) {
    const column = [];
    for (let r = 0; r < 7; r++) {
      const cellDate = new Date(startDate);
      cellDate.setDate(startDate.getDate() + c * 7 + r);
      column.push(formatLocalDate(cellDate));
    }
    grid.push(column);
  }

  // Calculate month labels placement based on the Sunday of each week
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = -1;
  for (let c = 0; c < 53; c++) {
    const colSunday = new Date(startDate);
    colSunday.setDate(startDate.getDate() + c * 7);
    const month = colSunday.getMonth();
    if (month !== lastMonth) {
      monthLabels.push({ colIndex: c, name: monthNames[month] });
      lastMonth = month;
    }
  }

  // Split columns into thirds for mobile view (18, 18, 17 columns)
  const mobileChunks = [
    { name: 'Months 1-4', cols: grid.slice(0, 18), startColIndex: 0 },
    { name: 'Months 5-8', cols: grid.slice(18, 36), startColIndex: 18 },
    { name: 'Months 9-12', cols: grid.slice(36), startColIndex: 36 }
  ];

  // Helper to render a single cell
  const renderCell = (dateStr, colIndex) => {
    const isFuture = dateStr > todayStr;
    const predatesFirstHabit = firstTracked ? dateStr < firstTracked : true;
    
    const active = activeHabitsOn(habits, dateStr);
    const log = dayLogs[dateStr];
    const completedIds = log ? log.completedHabitIds.filter(id => active.some(h => h.id === id)) : [];
    const ratio = active.length > 0 ? completedIds.length / active.length : 0;
    
    // Check if there is an excuse for this day
    const excuse = excuses.find(e => e.dateStart <= dateStr && dateStr <= e.dateEnd);

    // Styling logic
    let cellStyle = {};
    let cellClass = 'w-3 h-3 md:w-3.5 md:h-3.5 rounded-sm transition-all duration-300 ';
    let tooltipText = '';

    if (isFuture) {
      cellClass += 'bg-transparent pointer-events-none opacity-0';
    } else if (predatesFirstHabit) {
      cellClass += 'bg-zinc-900/20 border border-zinc-800/20 opacity-30 cursor-not-allowed';
      tooltipText = `${dateStr}: No habits tracked yet`;
    } else if (active.length === 0) {
      cellClass += 'bg-zinc-900/30 border border-zinc-800/30 opacity-40 cursor-default';
      tooltipText = `${dateStr}: No active habits`;
    } else if (completedIds.length === 0) {
      // Zero day
      if (excuse) {
        cellClass += 'bg-zinc-700 hover:scale-125 border border-zinc-600 cursor-pointer';
        tooltipText = `${dateStr}: 0/${active.length} done (Excused: ${excuse.reason})`;
      } else {
        cellClass += 'bg-zinc-800 hover:scale-125 border border-zinc-700/50 cursor-pointer hover:bg-zinc-700';
        tooltipText = `${dateStr}: 0/${active.length} done (Zero Day)`;
      }
    } else {
      // Completed some habits
      cellClass += 'hover:scale-125 cursor-pointer';
      cellStyle = {
        backgroundColor: brandColor,
        opacity: 0.25 + 0.75 * ratio,
      };
      
      // 100% completion glow!
      if (ratio === 1) {
        cellStyle.boxShadow = `0 0 8px ${brandColor}`;
      }

      tooltipText = `${dateStr}: ${completedIds.length}/${active.length} done (${Math.round(ratio * 100)}%)`;
      if (ratio === 1) tooltipText += ' 🎉';
    }

    // Determine tooltip positioning to avoid screen edge clipping
    let tooltipAlignClass = 'left-1/2 -translate-x-1/2';
    if (colIndex < 5) {
      tooltipAlignClass = 'left-0 translate-x-0 origin-bottom-left';
    } else if (colIndex > 47) {
      tooltipAlignClass = 'right-0 left-auto translate-x-0 origin-bottom-right';
    }

    return (
      <div 
        key={dateStr} 
        className="relative group flex items-center justify-center"
        onClick={() => !isFuture && !predatesFirstHabit && onCellClick(dateStr)}
      >
        <div 
          className={cellClass} 
          style={cellStyle}
        />
        {tooltipText && (
          <div className={`absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none ${tooltipAlignClass}`}>
            <div className="bg-zinc-950/95 border border-zinc-800 backdrop-blur-md px-2.5 py-1.5 rounded-lg shadow-2xl text-[11px] whitespace-nowrap text-zinc-100 flex flex-col gap-0.5">
              <span className="font-semibold text-zinc-300">{tooltipText}</span>
              {excuse && excuse.note && (
                <span className="text-zinc-400 italic text-[10px] max-w-[150px] truncate">
                  "{excuse.note}"
                </span>
              )}
            </div>
            <div className="w-1.5 h-1.5 bg-zinc-950 border-r border-b border-zinc-800 rotate-45 -mt-1" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full">
      {/* Desktop Heatmap Grid */}
      <div className="hidden md:block w-full overflow-x-auto bg-zinc-900/60 border border-zinc-850 p-6 rounded-2xl backdrop-blur-md">
        <div className="min-w-[720px] flex flex-col">
          {/* Month labels row */}
          <div className="grid grid-cols-[30px_repeat(53,minmax(0,1fr))] gap-1.5 mb-2 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
            <div /> {/* spacing for row labels */}
            {Array.from({ length: 53 }).map((_, c) => {
              const label = monthLabels.find(l => l.colIndex === c);
              return (
                <div key={c} className="text-center font-bold">
                  {label ? label.name : ''}
                </div>
              );
            })}
          </div>

          {/* Grid rows */}
          <div className="flex gap-2">
            {/* Row labels */}
            <div className="flex flex-col justify-between text-[10px] font-bold text-zinc-500 py-0.5 w-[30px] pr-2 text-right">
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            {/* Heatmap main grid */}
            <div className="flex-1 grid grid-cols-53 gap-1.5 select-none">
              {grid.map((column, colIdx) => (
                <div key={colIdx} className="grid grid-rows-7 gap-1.5">
                  {column.map(dateStr => renderCell(dateStr, colIdx))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Heatmap Grid with Scroll-Snap */}
      <div className="block md:hidden w-full">
        <div className="flex justify-between items-center mb-2 px-1 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
          <span>Yearly Heatmap</span>
          <span className="text-[10px] font-normal text-zinc-400 italic">Swipe to navigate ➔</span>
        </div>
        
        <div className="w-full overflow-x-auto flex snap-x snap-mandatory gap-4 pb-3 scrollbar-thin">
          {mobileChunks.map((chunk, chunkIdx) => (
            <div 
              key={chunkIdx} 
              className="w-full shrink-0 snap-center bg-zinc-900/80 border border-zinc-850 p-4 rounded-xl flex flex-col"
            >
              <h4 className="text-xs font-bold text-zinc-400 mb-3 text-center border-b border-zinc-800/50 pb-2 flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: brandColor }} />
                Part {chunkIdx + 1}/3 ({chunk.name})
              </h4>
              
              <div className="flex gap-2">
                {/* Row labels */}
                <div className="flex flex-col justify-between text-[9px] font-bold text-zinc-500 py-0.5 pr-1 text-right w-[24px]">
                  <div>Su</div>
                  <div>Mo</div>
                  <div>Tu</div>
                  <div>We</div>
                  <div>Th</div>
                  <div>Fr</div>
                  <div>Sa</div>
                </div>

                {/* Grid */}
                <div className="flex-1 grid grid-cols-18 gap-1.5 select-none">
                  {chunk.cols.map((column, colIdx) => (
                    <div key={colIdx} className="grid grid-rows-7 gap-1.5">
                      {column.map(dateStr => renderCell(dateStr, chunk.startColIndex + colIdx))}
                    </div>
                  ))}
                  {/* Fill empty columns in the last chunk to preserve layout */}
                  {chunk.cols.length < 18 && Array.from({ length: 18 - chunk.cols.length }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="grid grid-rows-7 gap-1.5">
                      {Array.from({ length: 7 }).map((_, rIdx) => (
                        <div key={rIdx} className="w-3 h-3 bg-transparent opacity-0 pointer-events-none" />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
