import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Calendar, Clock, Building, DoorOpen, BookOpen, Layers, Mail, Coffee } from 'lucide-react';

const DAYS = ["All Days", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export function FacultyScheduleModal({ isOpen, onClose, faculty, token }) {
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeSlot, setActiveSlot] = useState(null);
  const [selectedDay, setSelectedDay] = useState("All Days");

  useEffect(() => {
    if (!isOpen || !faculty?.id) return;
    setLoading(true);
    setError(null);

    fetch(`http://localhost:8000/api/faculty/${faculty.id}/schedule`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to load schedule");
        return res.json();
      })
      .then(data => {
        setSchedule(data);
        setLoading(false);
        if (data.length > 0) setActiveSlot(data[0]);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [isOpen, faculty, token]);

  if (!isOpen || !faculty) return null;

  const facultyEmail = faculty.email || schedule[0]?.faculty_email || `${faculty.name.toLowerCase().replace(/[^a-z]/g, '.')}@smartcampus.edu`;

  // Filter schedule by selected day tab
  const filteredSchedule = selectedDay === "All Days"
    ? schedule
    : schedule.filter(s => (s.day_name || '').toLowerCase() === selectedDay.toLowerCase());

  // Count slots per day for tabs badge
  const getDayCount = (day) => {
    if (day === "All Days") return schedule.length;
    return schedule.filter(s => (s.day_name || '').toLowerCase() === day.toLowerCase()).length;
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-8 space-y-6 relative max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 inline-flex items-center gap-1.5">
                <Calendar size={12} /> Master Academic Schedule
              </span>
              <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                4 Lectures/Day • Mon–Fri Schedule
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{faculty.name}</h2>
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-500 mt-1">
              <span className="flex items-center gap-1 text-slate-600">
                <Building size={13} className="text-indigo-500" /> {faculty.department}
              </span>
              <span className="flex items-center gap-1 text-indigo-600 font-mono">
                <Mail size={13} className="text-indigo-400" /> {facultyEmail}
              </span>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Day of the Week Filter Tabs */}
        <div className="flex flex-wrap gap-2 pb-1">
          {DAYS.map(day => {
            const count = getDayCount(day);
            const isTabActive = selectedDay === day;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                  isTabActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{day}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isTabActive ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm font-bold text-slate-400 animate-pulse">
            Loading faculty timetable...
          </div>
        ) : error ? (
          <div className="p-4 bg-red-50 text-red-700 rounded-2xl border border-red-200 text-sm font-bold">
            {error}
          </div>
        ) : schedule.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Calendar size={36} className="mx-auto text-slate-300" />
            <p className="text-base font-extrabold text-slate-700">No classes scheduled</p>
            <p className="text-xs text-slate-400">This faculty member has no registered teaching sessions.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Clickable Sessions Grid */}
            <div className="space-y-3 max-h-72 overflow-y-auto p-1 pr-2">
              {filteredSchedule.map((slot, idx) => {
                const isSelected = activeSlot?.id === slot.id;
                const nextSlot = filteredSchedule[idx + 1];
                
                // Calculate dynamic break between consecutive lectures
                let breakInfo = null;
                if (nextSlot && slot.end_time && nextSlot.start_time && slot.end_time < nextSlot.start_time) {
                  const [cHours, cMins] = slot.end_time.split(':').map(Number);
                  const [nHours, nMins] = nextSlot.start_time.split(':').map(Number);
                  const durationMins = (nHours * 60 + nMins) - (cHours * 60 + cMins);

                  if (durationMins > 0) {
                    const formatTimeStr = (tStr, formattedStr) => {
                      if (formattedStr) return formattedStr;
                      const [h, m] = tStr.split(':').map(Number);
                      const ampm = h >= 12 ? 'PM' : 'AM';
                      const displayH = h % 12 || 12;
                      return `${displayH}:${m.toString().padStart(2, '0')} ${ampm}`;
                    };

                    const durationText = durationMins >= 60 
                      ? `${Math.floor(durationMins / 60)} Hr${durationMins % 60 ? ` ${durationMins % 60}m` : ''} Break`
                      : `${durationMins} Min Break`;

                    breakInfo = {
                      startTime: formatTimeStr(slot.end_time, slot.end_time_formatted),
                      endTime: formatTimeStr(nextSlot.start_time, nextSlot.start_time_formatted),
                      durationMinutes: durationMins,
                      durationText: durationText,
                      label: durationMins >= 60 ? "Official Break / Lunch Recess" : "Academic Break"
                    };
                  }
                }

                return (
                  <div key={slot.id} className="space-y-3">
                    <div
                      onClick={() => setActiveSlot(slot)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-tr from-indigo-600 to-blue-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20 scale-[1.005]'
                          : 'bg-slate-50 hover:bg-white hover:shadow-sm border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {slot.day_name || slot.day_of_week || 'WEEKDAY'}
                          </span>
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                            isSelected ? 'bg-white/10 text-indigo-100' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {slot.teaching_type}
                          </span>
                        </div>
                        <div className="text-base font-black truncate">{slot.course_name}</div>
                        <div className={`text-xs font-bold ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                          {slot.building_name} • Room {slot.room}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className={`text-sm font-black flex items-center sm:justify-end gap-1.5 ${
                          isSelected ? 'text-white' : 'text-slate-900'
                        }`}>
                          <Clock size={14} className={isSelected ? 'text-indigo-200' : 'text-indigo-600'} />
                          {slot.start_time_formatted || slot.start_time} – {slot.end_time_formatted || slot.end_time}
                        </div>
                        <div className={`text-[11px] font-semibold mt-0.5 ${
                          isSelected ? 'text-indigo-200' : 'text-slate-400'
                        }`}>
                          1 Hour Lecture
                        </div>
                      </div>
                    </div>

                    {/* Dynamic Break in between lectures */}
                    {breakInfo && (
                      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between text-amber-900 shadow-sm">
                        <div className="flex items-center gap-2.5 text-xs font-black">
                          <div className="w-7 h-7 rounded-lg bg-amber-200/70 text-amber-800 flex items-center justify-center">
                            <Coffee size={15} />
                          </div>
                          <div>
                            <span>{breakInfo.label}</span>
                            <span className="block text-[10px] font-semibold text-amber-700">{breakInfo.durationText} • Campus Recess & Free Hour</span>
                          </div>
                        </div>
                        <div className="text-xs font-black text-amber-800 shrink-0">
                          {breakInfo.startTime} – {breakInfo.endTime}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Session Detail Card */}
            {activeSlot && (
              <div className="p-5 bg-gradient-to-br from-indigo-50/70 to-blue-50/70 rounded-2xl border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">Selected Class Details</h4>
                  <span className="text-[11px] font-bold text-indigo-700 bg-white/80 px-2.5 py-0.5 rounded-lg border border-indigo-100">
                    {activeSlot.day_name} • {activeSlot.start_time_formatted} to {activeSlot.end_time_formatted}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 font-bold block">Subject:</span>
                    <span className="font-extrabold text-slate-900 text-sm">{activeSlot.course_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-bold block">Type & Duration:</span>
                    <span className="font-extrabold text-slate-900">{activeSlot.teaching_type} (1 Hour)</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-bold block">Building:</span>
                    <span className="font-extrabold text-slate-900">{activeSlot.building_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-bold block">Classroom:</span>
                    <span className="font-extrabold text-slate-900">Room {activeSlot.room}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>,
    document.body
  );
}
