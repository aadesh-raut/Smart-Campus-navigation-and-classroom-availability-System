import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar as CalendarIcon, Clock, CheckCircle, XCircle, AlertTriangle, 
  Sparkles, Database, Activity, Navigation, ChevronRight, Layers, Sun, CheckCircle2
} from 'lucide-react';
import { DashboardLayout } from './Dashboards';

export function AuditoriumSchedule() {
  const getTodayStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const todayStr = getTodayStr();
  const [baseDate, setBaseDate] = useState(todayStr);
  const [selectedDayTab, setSelectedDayTab] = useState(todayStr); // Specific date string or 'ALL'
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { token, user } = useAuth();
  const navigate = useNavigate();

  // Compute 4-day window: Base date + 3 following days (Total 4 days)
  const fourDays = useMemo(() => {
    const [y, m, d] = (baseDate || todayStr).split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const list = [];
    for (let i = 0; i < 4; i++) {
      const cur = new Date(dateObj);
      cur.setDate(dateObj.getDate() + i);
      const cy = cur.getFullYear();
      const cm = String(cur.getMonth() + 1).padStart(2, '0');
      const cd = String(cur.getDate()).padStart(2, '0');
      const dateStr = `${cy}-${cm}-${cd}`;
      
      let relativeLabel = "";
      if (dateStr === todayStr) relativeLabel = "Today";
      else if (i === 1 && baseDate === todayStr) relativeLabel = "Tomorrow";
      else if (i === 2 && baseDate === todayStr) relativeLabel = "In 2 Days";
      else if (i === 3 && baseDate === todayStr) relativeLabel = "In 3 Days";
      else relativeLabel = `Day ${i + 1}`;

      list.push({
        offset: i,
        dateStr,
        relativeLabel,
        dayName: dayNames[cur.getDay()],
        shortDay: dayNames[cur.getDay()].slice(0, 3),
        monthName: monthNames[cur.getMonth()],
        dayNum: cur.getDate(),
        formattedLong: `${dayNames[cur.getDay()]}, ${monthNames[cur.getMonth()]} ${cur.getDate()}, ${cy}`,
        formattedShort: `${dayNames[cur.getDay()].slice(0, 3)}, ${monthNames[cur.getMonth()]} ${cur.getDate()}`
      });
    }
    return list;
  }, [baseDate, todayStr]);

  // Current time for live comparison
  const now = new Date();
  const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  const loadSchedule = async () => {
    setLoading(true);
    setError(null);
    try {
      // Query 4 days starting from baseDate
      const response = await fetch(`http://localhost:8000/api/auditorium/schedule?target_date=${baseDate}&days=4`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load auditorium schedule');
      const data = await response.json();
      setSchedule(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule();
  }, [baseDate, token]);

  // Group slots by date
  const slotsByDate = useMemo(() => {
    const map = {};
    fourDays.forEach(d => {
      map[d.dateStr] = [];
    });
    schedule.forEach(slot => {
      if (slot && slot.date) {
        if (!map[slot.date]) map[slot.date] = [];
        map[slot.date].push(slot);
      }
    });
    // Sort each day's slots by start time
    Object.keys(map).forEach(dateKey => {
      map[dateKey].sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
    });
    return map;
  }, [fourDays, schedule]);

  // Timing status logic for an individual slot
  const getSlotTimingStatus = (slot) => {
    if (!slot) return 'FREE';
    if (slot.status === 'HOLIDAY') return 'HOLIDAY';
    if (slot.status === 'UNAVAILABLE') return 'UNAVAILABLE';
    
    if (slot.date === todayStr) {
      if (slot.start_time <= currentTimeStr && currentTimeStr < slot.end_time) {
        return 'ONGOING';
      }
      if (slot.start_time > currentTimeStr) {
        return 'UPCOMING';
      }
      return 'COMPLETED';
    }
    
    if (slot.date > todayStr) return 'BOOKED';
    return 'COMPLETED';
  };

  const getStatusIcon = (displayStatus) => {
    switch(displayStatus) {
      case 'ONGOING': return <Activity className="text-red-500 animate-pulse" size={22} />;
      case 'UPCOMING': return <Clock className="text-amber-500" size={22} />;
      case 'BOOKED': return <Clock className="text-blue-500" size={22} />;
      case 'HOLIDAY': return <CalendarIcon className="text-purple-500" size={22} />;
      case 'UNAVAILABLE': return <AlertTriangle className="text-orange-500" size={22} />;
      default: return <CheckCircle className="text-emerald-500" size={22} />;
    }
  };

  const getStatusStyle = (displayStatus) => {
    switch(displayStatus) {
      case 'ONGOING': return 'bg-red-500/10 border-red-500/40 text-red-900 shadow-md shadow-red-500/10 ring-2 ring-red-500/20';
      case 'UPCOMING': return 'bg-amber-500/10 border-amber-500/30 text-amber-900 shadow-sm shadow-amber-500/10';
      case 'BOOKED': return 'bg-blue-500/10 border-blue-500/30 text-blue-900 shadow-sm shadow-blue-500/10';
      case 'HOLIDAY': return 'bg-purple-500/10 border-purple-500/30 text-purple-900 shadow-sm shadow-purple-500/10';
      case 'UNAVAILABLE': return 'bg-orange-500/10 border-orange-500/30 text-orange-900 shadow-sm shadow-orange-500/10';
      default: return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 shadow-sm shadow-emerald-500/10';
    }
  };

  // Determine day's summary badge
  const getDaySummaryBadge = (dateStr) => {
    const slots = slotsByDate[dateStr] || [];
    const isHoliday = slots.some(s => s.status === 'HOLIDAY');
    if (isHoliday) {
      return { text: 'Holiday', bg: 'bg-purple-100 text-purple-800 border-purple-200' };
    }
    if (dateStr === todayStr) {
      const liveEvent = slots.find(s => s.start_time <= currentTimeStr && currentTimeStr < s.end_time && s.status !== 'HOLIDAY');
      if (liveEvent) {
        return { text: 'Live Event Now', bg: 'bg-red-100 text-red-700 border-red-200 animate-pulse' };
      }
    }
    if (slots.length > 0) {
      return { text: `${slots.length} Event${slots.length === 1 ? '' : 's'}`, bg: 'bg-blue-100 text-blue-800 border-blue-200' };
    }
    return { text: 'Available All Day', bg: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  };

  // Handle navigation to Sharad Arena Auditorium
  const handleNavigateToAuditorium = () => {
    const rolePrefix = user?.role ? `/${user.role.toLowerCase()}` : '/student';
    navigate(`${rolePrefix}/navigation`, {
      state: {
        destinationId: 6, // Sharad Arena Location ID
        targetRoom: 'Sharad Arena',
        buildingName: 'Sharad Arena Auditorium'
      }
    });
  };

  // Quick stats
  const totalEventsIn4Days = schedule.filter(s => s.status !== 'HOLIDAY').length;
  const holidaysIn4Days = schedule.filter(s => s.status === 'HOLIDAY').length;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8 animate-slide-up pb-12">
        
        {/* Header Section */}
        <div className="glass p-8 md:p-10 rounded-3xl shadow-xl border border-white/60 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-orange-500/15 to-amber-500/5 rounded-full blur-3xl -z-10"></div>
          
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-500/10 rounded-full text-orange-700 text-xs font-black tracking-wider uppercase border border-orange-500/20">
              <Sparkles size={14} /> Sharad Arena Auditorium
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Auditorium Schedule
            </h1>
            <p className="text-slate-500 font-bold text-sm max-w-xl">
              Live campus agenda covering <span className="text-orange-600 font-black">Today</span> and the <span className="text-orange-600 font-black">next 3 days</span>. Check sessions, availability, and venue status.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleNavigateToAuditorium}
              className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-sm shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2 transform hover:-translate-y-0.5 active:scale-95"
            >
              <Navigation size={18} /> Navigate to Arena
            </button>

            {/* Starting Date Selector */}
            <div className="relative">
              <input 
                type="date" 
                className="pl-4 pr-3 py-3 border border-slate-200/90 rounded-2xl bg-white/80 backdrop-blur-sm outline-none transition-all font-bold text-xs text-slate-700 shadow-sm hover:border-orange-300 focus:ring-4 focus:ring-orange-500/20"
                value={baseDate}
                onChange={(e) => {
                  setBaseDate(e.target.value);
                  setSelectedDayTab(e.target.value);
                }}
                title="Change Schedule Start Date"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 text-red-700 p-5 rounded-2xl border border-red-500/20 font-bold flex items-center gap-2">
            <AlertTriangle size={18} /> {error}
          </div>
        )}

        {/* 4-Day Horizon Overview Cards */}
        <div>
          <div className="flex items-center justify-between mb-4 px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-900 tracking-tight">4-Day Schedule Horizon</h2>
              <span className="text-xs font-extrabold text-orange-700 bg-orange-100/80 px-2.5 py-0.5 rounded-full border border-orange-200">
                Today + Next 3 Days
              </span>
            </div>
            <span className="text-xs font-bold text-slate-400">
              {totalEventsIn4Days} total session{totalEventsIn4Days === 1 ? '' : 's'} registered
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {fourDays.map((day) => {
              const slots = slotsByDate[day.dateStr] || [];
              const badge = getDaySummaryBadge(day.dateStr);
              const isSelected = selectedDayTab === day.dateStr;

              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDayTab(day.dateStr)}
                  className={`p-5 rounded-3xl border text-left transition-all duration-300 relative overflow-hidden group ${
                    isSelected
                      ? 'bg-gradient-to-br from-orange-500/15 via-white to-amber-500/10 border-orange-400 shadow-xl shadow-orange-500/10 ring-2 ring-orange-500/30 scale-[1.02]'
                      : 'bg-white/80 hover:bg-white border-slate-200/80 hover:border-orange-200 shadow-sm hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                      day.dateStr === todayStr
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {day.relativeLabel}
                    </span>
                    <span className="text-xs font-extrabold text-slate-400">
                      {day.shortDay}
                    </span>
                  </div>

                  <div className="text-2xl font-black text-slate-900 tracking-tight mt-1">
                    {day.monthName} {day.dayNum}
                  </div>

                  <div className="mt-3">
                    <span className={`inline-block text-[11px] font-extrabold px-2.5 py-1 rounded-xl border ${badge.bg}`}>
                      {badge.text}
                    </span>
                  </div>

                  {isSelected && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-600 to-amber-500"></div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* View Selection Strip: Day Tabs + "All 4 Days" View */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            {fourDays.map((day) => (
              <button
                key={`tab-${day.dateStr}`}
                type="button"
                onClick={() => setSelectedDayTab(day.dateStr)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 ${
                  selectedDayTab === day.dateStr
                    ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-md shadow-orange-500/20'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span>{day.relativeLabel} ({day.formattedShort})</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  selectedDayTab === day.dateStr ? 'bg-white/30 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {(slotsByDate[day.dateStr] || []).length}
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSelectedDayTab('ALL')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 ${
                selectedDayTab === 'ALL'
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Layers size={14} />
              <span>All 4 Days Full View</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                selectedDayTab === 'ALL' ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {schedule.length}
              </span>
            </button>
          </div>

          {baseDate !== todayStr && (
            <button
              type="button"
              onClick={() => {
                setBaseDate(todayStr);
                setSelectedDayTab(todayStr);
              }}
              className="px-3.5 py-2 text-xs font-black text-orange-600 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-xl transition-colors"
            >
              Jump Back to Today
            </button>
          )}
        </div>

        {/* Schedule Display */}
        <div className="space-y-6">
          {selectedDayTab !== 'ALL' ? (
            /* Single Day Timeline Mode */
            (() => {
              const activeDayObj = fourDays.find(d => d.dateStr === selectedDayTab) || {
                dateStr: selectedDayTab,
                formattedLong: selectedDayTab,
                relativeLabel: selectedDayTab === todayStr ? 'Today' : 'Selected Day'
              };
              const activeSlots = slotsByDate[selectedDayTab] || [];
              const isTodayTab = selectedDayTab === todayStr;
              const ongoingEvent = isTodayTab ? activeSlots.find(s => s.start_time <= currentTimeStr && currentTimeStr < s.end_time && s.status !== 'HOLIDAY') : null;
              const isHolidayToday = activeSlots.some(s => s.status === 'HOLIDAY');

              return (
                <div className="glass rounded-3xl shadow-xl border border-white/60 overflow-hidden relative">
                  {loading && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-md z-10 flex flex-col items-center justify-center">
                      <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin mb-4"></div>
                      <div className="font-bold text-orange-600 tracking-wide">Loading timeline...</div>
                    </div>
                  )}

                  {/* Day Banner */}
                  <div className="border-b border-slate-200/60 bg-gradient-to-r from-slate-50 to-orange-50/30 px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-black uppercase tracking-widest text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-md">
                          {activeDayObj.relativeLabel}
                        </span>
                        <h3 className="font-black text-slate-900 text-lg">
                          {activeDayObj.formattedLong}
                        </h3>
                      </div>
                      <p className="text-xs font-bold text-slate-400 mt-1">
                        Sharad Arena Auditorium • {activeSlots.length} registered session{activeSlots.length === 1 ? '' : 's'}
                      </p>
                    </div>

                    {/* Live Day Status Pill */}
                    <div className="flex items-center gap-2">
                      {ongoingEvent ? (
                        <span className="px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-black border border-red-200 flex items-center gap-1.5 animate-pulse">
                          <span className="w-2 h-2 rounded-full bg-red-500"></span> Live Event Now: {ongoingEvent.event_name}
                        </span>
                      ) : isHolidayToday ? (
                        <span className="px-3 py-1.5 rounded-xl bg-purple-100 text-purple-700 text-xs font-black border border-purple-200 flex items-center gap-1.5">
                          <CalendarIcon size={14} /> Campus Holiday
                        </span>
                      ) : activeSlots.length > 0 ? (
                        <span className="px-3 py-1.5 rounded-xl bg-blue-100 text-blue-800 text-xs font-black border border-blue-200 flex items-center gap-1.5">
                          <Clock size={14} /> {activeSlots.length} Booked Slot{activeSlots.length === 1 ? '' : 's'}
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black border border-emerald-200 flex items-center gap-1.5">
                          <CheckCircle2 size={14} /> Available All Day
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Timeline Slots */}
                  <div className="p-8 md:p-12">
                    {activeSlots.length > 0 ? (
                      <div className="relative border-l-4 border-slate-200 ml-4 space-y-8 pb-4">
                        {activeSlots.map((slot) => {
                          const displayStatus = getSlotTimingStatus(slot);
                          return (
                            <div key={slot.id} className="relative pl-10 group">
                              <div className="absolute -left-[18px] top-4 bg-white border-4 border-slate-200 group-hover:border-orange-400 rounded-full p-1.5 transition-colors duration-300 shadow-sm z-10">
                                {getStatusIcon(displayStatus)}
                              </div>
                              
                              <div className={`p-6 rounded-2xl border ${getStatusStyle(displayStatus)} transition-all duration-300 hover:shadow-lg transform hover:-translate-y-1`}>
                                <div className="flex flex-col sm:flex-row justify-between sm:items-start mb-3 gap-2">
                                  <div>
                                    <div className="flex items-center text-xl font-black tracking-tight">
                                      <Clock size={20} className="mr-3 opacity-60 text-orange-600" />
                                      {slot.start_time.substring(0, 5)} <span className="text-slate-400 mx-2 font-normal">→</span> {slot.end_time.substring(0, 5)}
                                    </div>
                                    {slot.event_name && (
                                      <h4 className="text-lg font-black mt-2 text-slate-900 tracking-tight">{slot.event_name}</h4>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2">
                                    <span className="text-[11px] font-black tracking-widest uppercase px-3 py-1 bg-white/90 rounded-full border border-black/10 shadow-sm">
                                      {displayStatus}
                                    </span>
                                    {slot.data_source === 'DEMO' && (
                                      <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-white/80 px-2 py-0.5 rounded-md border border-slate-200">
                                        <Database size={10} /> DEMO DATA
                                      </span>
                                    )}
                                  </div>
                                </div>
                                
                                {slot.status === 'HOLIDAY' && !slot.note && (
                                  <p className="text-sm font-semibold opacity-80 border-t border-black/10 pt-3 mt-3">
                                    Auditorium closed for campus holiday
                                  </p>
                                )}
                                {slot.note && (
                                  <p className="text-sm font-bold opacity-90 border-t border-black/10 pt-3 mt-3 flex items-center gap-1.5">
                                    <span className="text-slate-500 font-medium">Session Note:</span> {slot.note}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-16 text-center flex flex-col items-center justify-center">
                        <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-5 text-emerald-600">
                          <CheckCircle size={44} />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2">Venue Completely Available</h3>
                        <p className="text-slate-500 font-bold text-sm max-w-md">
                          No bookings or sessions registered on {activeDayObj.formattedLong}. Sharad Arena is open and free.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            /* All 4 Days Combined View */
            <div className="space-y-8">
              {fourDays.map((day) => {
                const daySlots = slotsByDate[day.dateStr] || [];
                const isTodayTab = day.dateStr === todayStr;
                const ongoingEvent = isTodayTab ? daySlots.find(s => s.start_time <= currentTimeStr && currentTimeStr < s.end_time && s.status !== 'HOLIDAY') : null;
                const isHoliday = daySlots.some(s => s.status === 'HOLIDAY');

                return (
                  <div key={`all-${day.dateStr}`} className="glass rounded-3xl shadow-xl border border-white/60 overflow-hidden">
                    <div className="border-b border-slate-200/60 bg-gradient-to-r from-slate-50 to-orange-50/30 px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-md ${
                            day.dateStr === todayStr ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {day.relativeLabel}
                          </span>
                          <h3 className="font-black text-slate-900 text-lg">
                            {day.formattedLong}
                          </h3>
                        </div>
                        <p className="text-xs font-bold text-slate-400 mt-1">
                          {daySlots.length} scheduled session{daySlots.length === 1 ? '' : 's'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {ongoingEvent ? (
                          <span className="px-3 py-1 rounded-xl bg-red-100 text-red-700 text-xs font-black border border-red-200 animate-pulse">
                            Live Now: {ongoingEvent.event_name}
                          </span>
                        ) : isHoliday ? (
                          <span className="px-3 py-1 rounded-xl bg-purple-100 text-purple-700 text-xs font-black border border-purple-200">
                            Holiday (Closed)
                          </span>
                        ) : daySlots.length > 0 ? (
                          <span className="px-3 py-1 rounded-xl bg-blue-100 text-blue-800 text-xs font-black border border-blue-200">
                            {daySlots.length} Booked
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black border border-emerald-200">
                            Free All Day
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedDayTab(day.dateStr)}
                          className="text-xs font-black text-orange-600 hover:text-orange-700 bg-white px-3 py-1 rounded-xl border border-slate-200 shadow-xs"
                        >
                          Focus Day
                        </button>
                      </div>
                    </div>

                    <div className="p-6 md:p-8">
                      {daySlots.length > 0 ? (
                        <div className="relative border-l-4 border-slate-200 ml-4 space-y-6 pb-2">
                          {daySlots.map((slot) => {
                            const displayStatus = getSlotTimingStatus(slot);
                            return (
                              <div key={slot.id} className="relative pl-8 group">
                                <div className="absolute -left-[16px] top-3 bg-white border-4 border-slate-200 group-hover:border-orange-400 rounded-full p-1 transition-colors duration-300 shadow-sm z-10">
                                  {getStatusIcon(displayStatus)}
                                </div>

                                <div className={`p-5 rounded-2xl border ${getStatusStyle(displayStatus)} transition-all duration-300 hover:shadow-md`}>
                                  <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-2">
                                    <div>
                                      <div className="flex items-center text-base font-black tracking-tight">
                                        <Clock size={16} className="mr-2 text-orange-600 opacity-70" />
                                        {slot.start_time.substring(0, 5)} <span className="text-slate-400 mx-1.5 font-normal">→</span> {slot.end_time.substring(0, 5)}
                                      </div>
                                      {slot.event_name && (
                                        <h4 className="text-base font-black mt-1 text-slate-900 tracking-tight">{slot.event_name}</h4>
                                      )}
                                      {slot.note && (
                                        <p className="text-xs font-bold opacity-80 mt-1">
                                          {slot.note}
                                        </p>
                                      )}
                                    </div>

                                    <span className="text-[10px] font-black tracking-widest uppercase px-2.5 py-0.5 bg-white/90 rounded-full border border-black/10 shadow-sm self-start sm:self-auto">
                                      {displayStatus}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-8 text-center bg-slate-50/70 rounded-2xl border border-slate-200/60 flex items-center justify-center gap-3 text-slate-500 font-bold text-xs">
                          <CheckCircle2 size={18} className="text-emerald-500" />
                          <span>Venue is completely available on {day.formattedShort}. No registered bookings.</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
}

export default AuditoriumSchedule;
