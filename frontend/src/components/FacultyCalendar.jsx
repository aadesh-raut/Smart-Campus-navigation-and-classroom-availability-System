import { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, Coffee, Sun } from 'lucide-react';

export function FacultyCalendar({ selectedDate, onSelectDate, classDates = [], todayClasses = [] }) {
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate || new Date()));

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth(); // 0-indexed

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    const todayStr = today.toISOString().split('T')[0];
    onSelectDate(todayStr);
  };

  const formatDateStr = (d) => {
    const y = currentMonth.getFullYear();
    const m = String(currentMonth.getMonth() + 1).padStart(2, '0');
    const day = String(d).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const isSelected = (d) => {
    return selectedDate === formatDateStr(d);
  };

  const isToday = (d) => {
    const today = new Date();
    return today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;
  };

  // Build grid days
  const calendarCells = [];
  // Previous month trailing days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    calendarCells.push({
      day: prevMonthDays - i,
      isCurrentMonth: false,
      dateStr: null
    });
  }
  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = formatDateStr(d);
    const dayOfWeek = new Date(year, month, d).getDay(); // 0: Sun, 6: Sat
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    // Weekdays (Mon-Fri) have the standard 4-lecture schedule, plus any custom class dates
    const hasClass = !isWeekend || classDates.includes(dateStr);

    calendarCells.push({
      day: d,
      isCurrentMonth: true,
      dateStr,
      selected: isSelected(d),
      today: isToday(d),
      hasClass,
      isWeekend,
      dayOfWeek
    });
  }
  // Next month leading days to complete grid (42 cells: 6 rows of 7)
  const remaining = 42 - calendarCells.length;
  for (let d = 1; d <= remaining; d++) {
    calendarCells.push({
      day: d,
      isCurrentMonth: false,
      dateStr: null
    });
  }

  // Determine selected date's day name and weekend status
  const getSelectedDayInfo = () => {
    const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    if (!selectedDate || typeof selectedDate !== 'string') {
      const today = new Date();
      return { dayName: names[today.getDay()], isWeekend: today.getDay() === 0 || today.getDay() === 6 };
    }
    try {
      const parts = selectedDate.split('-').map(Number);
      if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
        const dayIdx = dateObj.getDay();
        return {
          dayName: names[dayIdx] || 'Monday',
          isWeekend: dayIdx === 0 || dayIdx === 6
        };
      }
    } catch (e) {
      // Fallback
    }
    const today = new Date();
    return {
      dayName: names[today.getDay()],
      isWeekend: today.getDay() === 0 || today.getDay() === 6
    };
  };

  const { dayName: selectedDayName, isWeekend: isSelectedWeekend } = getSelectedDayInfo();

  return (
    <div className="glass p-6 md:p-8 rounded-3xl border border-white/60 shadow-xl space-y-6">
      {/* Calendar Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 flex items-center gap-1.5 w-fit mb-1">
            <CalendarIcon size={12} /> Academic Calendar
          </span>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">
            {monthNames[month]} {year}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToday}
            className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-all shadow-sm active:scale-95"
          >
            Today
          </button>
          <div className="flex items-center border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 hover:bg-slate-100 text-slate-600 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="w-[1px] h-5 bg-slate-200"></div>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 hover:bg-slate-100 text-slate-600 transition-colors"
              title="Next Month"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday Labels (Highlight Sat & Sun as Weekend/Holiday) */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {[
          { name: "Sun", holiday: true },
          { name: "Mon", holiday: false },
          { name: "Tue", holiday: false },
          { name: "Wed", holiday: false },
          { name: "Thu", holiday: false },
          { name: "Fri", holiday: false },
          { name: "Sat", holiday: true }
        ].map((day) => (
          <div 
            key={day.name} 
            className={`text-xs font-black py-1.5 rounded-lg ${
              day.holiday ? 'text-amber-600 bg-amber-50/50' : 'text-slate-700'
            }`}
          >
            <span>{day.name}</span>
            {day.holiday && <span className="block text-[9px] font-bold text-amber-500 uppercase -mt-0.5">Off</span>}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {calendarCells.map((cell, idx) => {
          if (!cell.isCurrentMonth) {
            return (
              <div
                key={`empty-${idx}`}
                className="h-10 sm:h-12 flex items-center justify-center text-xs text-slate-300 font-medium select-none"
              >
                {cell.day}
              </div>
            );
          }

          return (
            <button
              key={`day-${cell.day}`}
              type="button"
              onClick={() => onSelectDate(cell.dateStr)}
              className={`h-11 sm:h-13 rounded-2xl flex flex-col items-center justify-center relative transition-all duration-200 text-sm font-bold ${
                cell.selected
                  ? 'bg-gradient-to-tr from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/30 scale-105 z-10'
                  : cell.today
                  ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-400 hover:bg-indigo-100'
                  : cell.isWeekend
                  ? 'text-slate-400 bg-slate-50/60 hover:bg-amber-50/70 border border-transparent hover:border-amber-200'
                  : 'text-slate-700 hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200'
              }`}
            >
              <span>{cell.day}</span>
              {cell.isWeekend ? (
                <span className={`text-[9px] font-extrabold uppercase ${cell.selected ? 'text-amber-200' : 'text-amber-500'}`}>
                  Hol
                </span>
              ) : cell.hasClass ? (
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    cell.selected ? 'bg-amber-300' : 'bg-indigo-500'
                  }`}
                  title="4 Lectures Scheduled"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Quick Legend */}
      <div className="flex flex-wrap items-center justify-between text-[11px] font-bold text-slate-500 pt-2 border-t border-slate-100 gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
            Mon–Fri: Academic Lectures (4/Day)
          </span>
          <span className="flex items-center gap-1.5 text-amber-700">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            Sat–Sun: Weekend Holiday
          </span>
        </div>
        <span className="text-slate-400 text-[10px]">Click any date to inspect</span>
      </div>

      {/* Selected Date Summary Banner */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isSelectedWeekend 
          ? 'bg-gradient-to-r from-amber-50 to-orange-50/60 border-amber-200/80' 
          : 'bg-slate-50/80 border-slate-200/80'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
            isSelectedWeekend ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'
          }`}>
            {isSelectedWeekend ? <Sun size={18} /> : <Clock size={18} />}
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Selected: {selectedDayName || 'Date'}
            </p>
            <p className="text-sm font-extrabold text-slate-900">
              {selectedDate || 'No date selected'} {selectedDayName && `(${selectedDayName})`}
            </p>
          </div>
        </div>

        {isSelectedWeekend ? (
          <span className="text-xs font-black px-3.5 py-1.5 bg-amber-100 text-amber-900 rounded-xl border border-amber-200 w-fit">
            🏖️ Weekend Holiday (Campus Closed)
          </span>
        ) : (
          <span className="text-xs font-black px-3.5 py-1.5 bg-white border border-slate-200 rounded-xl text-slate-700 shadow-sm w-fit">
            {todayClasses.length} Lectures • 1-Hr Break (12–1 PM)
          </span>
        )}
      </div>
    </div>
  );
}
