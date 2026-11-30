import { useState, useEffect } from 'react';
import { 
  X, Calendar, Clock, Building, DoorOpen, BookOpen, 
  Sparkles, CheckCircle2, AlertCircle, ArrowRight, Layers, HelpCircle
} from 'lucide-react';

const COMMON_SUBJECTS = [
  "Data Structures",
  "Database Management Systems",
  "Operating Systems",
  "Computer Networks",
  "Object Oriented Programming",
  "Machine Learning",
  "Artificial Intelligence",
  "Deep Learning",
  "Web Development",
  "Software Engineering",
  "Computer Architecture",
  "Discrete Mathematics",
  "Design and Analysis of Algorithms"
];

const BUILDINGS = [
  { id: 1, name: "Building 1 — DESH", code: "DESH" },
  { id: 2, name: "Building 2 — CSE (AIDS)", code: "CSE(AIDS)" },
  { id: 3, name: "Building 3 — CSE (AI)", code: "CSE(AI)" },
  { id: 4, name: "Building 4 — CSE (AIML)", code: "CSE(AIML)" }
];

export function CreateTimetableModal({ isOpen, onClose, selectedDate, onSaveSuccess, token }) {
  const [targetDate, setTargetDate] = useState(selectedDate || new Date().toISOString().split('T')[0]);
  const [teachingType, setTeachingType] = useState('LESSON'); // LESSON, LAB, TUT
  const [startTime, setStartTime] = useState('10:00');
  const [buildingNumber, setBuildingNumber] = useState(3); // Default to Building 3 - CSE (AI)
  const [courseName, setCourseName] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState(null);

  // Room query state
  const [availableData, setAvailableData] = useState(null);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [roomConflictError, setRoomConflictError] = useState(false);

  // Helper for day name
  const getDayInfo = (dateStr) => {
    if (!dateStr) return { dayName: '', isWeekend: false };
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayIdx = dateObj.getDay();
    const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return {
      dayName: names[dayIdx] || '',
      isWeekend: dayIdx === 0 || dayIdx === 6
    };
  };

  const { dayName: targetDayName, isWeekend: isTargetWeekend } = getDayInfo(targetDate);

  // Sync date when prop changes or modal opens
  useEffect(() => {
    if (isOpen && selectedDate) {
      setTargetDate(selectedDate);
    }
  }, [selectedDate, isOpen]);

  // Automatic End Time Calculation
  const calculateEndTime = (startStr, type) => {
    if (!startStr) return '';
    const [h, m] = startStr.split(':').map(Number);
    const duration = type === 'LESSON' ? 1 : 2;
    const endH = h + duration;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(endH)}:${pad(m)}`;
  };

  const endTime = calculateEndTime(startTime, teachingType);

  // Fetch available rooms whenever date, start time, teaching type, or building changes
  useEffect(() => {
    if (!isOpen || !targetDate || !startTime || !buildingNumber) return;

    let isMounted = true;
    setLoadingRooms(true);
    setErrorMessage(null);
    setRoomConflictError(false);

    const timeWithSec = startTime.length === 5 ? `${startTime}:00` : startTime;
    const url = `http://localhost:8000/api/available-classrooms?target_date=${targetDate}&start_time=${timeWithSec}&building_number=${buildingNumber}&teaching_type=${teachingType}`;

    fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) return res.json().then(d => { throw new Error(d.detail || 'Failed to fetch rooms'); });
        return res.json();
      })
      .then(data => {
        if (!isMounted) return;
        setAvailableData(data);
        setLoadingRooms(false);

        // Pre-select recommended room if not already chosen or invalid
        if (data.recommended_room) {
          setSelectedRoomId(prev => {
            const stillValid = data.available_rooms.some(r => r.id === prev);
            return stillValid ? prev : data.recommended_room.id;
          });
        } else if (data.available_rooms && data.available_rooms.length > 0) {
          setSelectedRoomId(data.available_rooms[0].id);
        } else {
          setSelectedRoomId(null);
        }
      })
      .catch(err => {
        if (!isMounted) return;
        setLoadingRooms(false);
        setErrorMessage(err.message);
      });

    return () => { isMounted = false; };
  }, [isOpen, targetDate, startTime, teachingType, buildingNumber, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRoomId) {
      setErrorMessage("Please select an available classroom.");
      return;
    }
    if (!courseName.trim()) {
      setErrorMessage("Please enter or select a course subject.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setRoomConflictError(false);

    const timeWithSec = startTime.length === 5 ? `${startTime}:00` : startTime;

    try {
      const res = await fetch('http://localhost:8000/api/timetable', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          date: targetDate,
          start_time: timeWithSec,
          teaching_type: teachingType,
          building_number: parseInt(buildingNumber, 10),
          classroom_id: parseInt(selectedRoomId, 10),
          course_name: courseName.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        // Check if room conflict or faculty conflict
        if (data.detail && data.detail.includes("is occupied") || data.detail.includes("already booked")) {
          setRoomConflictError(true);
        }
        throw new Error(data.detail || "Failed to create timetable entry");
      }

      // Success
      if (onSaveSuccess) onSaveSuccess(data);
      onClose();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-8 space-y-6 relative max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 inline-flex items-center gap-1.5 mb-1">
              <Sparkles size={12} /> Timetable Scheduler
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Create Teaching Session</h2>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Error Banner & Interactive Conflict Resolver */}
        {errorMessage && (
          <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-bold space-y-3 animate-shake">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-black text-red-900 text-sm">
                  {errorMessage.includes("already booked") || errorMessage.includes("occupied")
                    ? `Room ${availableData?.available_rooms?.find(r => r.id === selectedRoomId)?.name || 'selected'} is already booked during this time.`
                    : errorMessage.includes("already have a class")
                    ? "You already have a class scheduled during this time."
                    : errorMessage}
                </p>
                <p className="text-xs text-red-700 mt-0.5">
                  {errorMessage.includes("already booked") || errorMessage.includes("occupied")
                    ? "Please select another classroom from the available alternatives below:"
                    : "Overlapping classes are not permitted. Adjust your start time or teaching type."}
                </p>
              </div>
            </div>

            {/* Interactive Available Alternatives */}
            {(roomConflictError || errorMessage.includes("already booked") || errorMessage.includes("occupied")) && availableData && availableData.available_rooms?.length > 0 && (
              <div className="pt-2 border-t border-red-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-red-900 block mb-2">
                  AVAILABLE ALTERNATIVES:
                </span>
                <div className="flex flex-wrap gap-2">
                  {availableData.available_rooms
                    .filter(r => r.id !== selectedRoomId)
                    .map(altRoom => (
                      <button
                        key={`alt-${altRoom.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedRoomId(altRoom.id);
                          setRoomConflictError(false);
                          setErrorMessage(null);
                        }}
                        className="px-3.5 py-1.5 bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-extrabold text-xs rounded-xl shadow-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
                      >
                        <CheckCircle2 size={13} className="text-emerald-600" />
                        <span>Room {altRoom.name}</span>
                        <span className="text-[10px] text-emerald-600 font-bold">({altRoom.capacity} seats)</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* 1. Date & Teaching Type Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Calendar size={14} className="text-indigo-600" /> Date
                </label>
                {targetDayName && (
                  <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-lg border ${
                    isTargetWeekend 
                      ? 'bg-amber-100 text-amber-900 border-amber-300' 
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}>
                    {targetDayName} {isTargetWeekend && '• Weekend Hol'}
                  </span>
                )}
              </div>
              <input 
                type="date" 
                value={targetDate} 
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm"
                required
              />
              {isTargetWeekend && (
                <p className="text-[11px] font-bold text-amber-700 mt-1">
                  Note: {targetDayName} is a weekend holiday. This session will be scheduled for this specific date.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                <Layers size={14} className="text-indigo-600" /> Teaching Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { type: 'LESSON', label: 'Lesson', dur: '1 hr' },
                  { type: 'LAB', label: 'Lab', dur: '2 hrs' },
                  { type: 'TUT', label: 'Tutorial', dur: '2 hrs' }
                ].map(item => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setTeachingType(item.type)}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      teachingType === item.type
                        ? 'bg-indigo-600 text-white font-extrabold border-indigo-600 shadow-md shadow-indigo-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 font-bold hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs">{item.label}</div>
                    <div className={`text-[10px] ${teachingType === item.type ? 'text-indigo-100' : 'text-slate-400'}`}>{item.dur}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Start Time & Automatic End Time */}
          <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-indigo-900 mb-1.5 flex items-center gap-1.5">
                <Clock size={14} className="text-indigo-600" /> Start Time
              </label>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full p-3 bg-white border border-indigo-200 rounded-xl text-sm font-bold text-slate-800 focus:ring-4 focus:ring-indigo-500/20 outline-none"
              >
                <option value="08:00">08:00 AM</option>
                <option value="09:00">09:00 AM</option>
                <option value="10:00">10:00 AM</option>
                <option value="11:00">11:00 AM</option>
                <option value="12:00">12:00 PM</option>
                <option value="13:00">01:00 PM</option>
                <option value="14:00">02:00 PM</option>
                <option value="15:00">03:00 PM</option>
                <option value="16:00">04:00 PM</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-indigo-900 mb-1.5">
                Automatic End Time
              </label>
              <div className="p-3 bg-white/80 border border-indigo-200 rounded-xl text-sm font-extrabold text-indigo-700 flex items-center justify-between">
                <span>{startTime} → {endTime}</span>
                <span className="text-xs font-bold px-2 py-0.5 bg-indigo-100 rounded text-indigo-800">
                  {teachingType === 'LESSON' ? '1 hr' : '2 hrs'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Building Selection */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
              <Building size={14} className="text-indigo-600" /> Academic Building
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BUILDINGS.map(b => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBuildingNumber(b.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    buildingNumber === b.id
                      ? 'bg-slate-900 text-white font-extrabold border-slate-900 shadow-md'
                      : 'bg-slate-50 border-slate-200 text-slate-700 font-bold hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-black">{b.code}</div>
                  <div className={`text-[10px] ${buildingNumber === b.id ? 'text-slate-300' : 'text-slate-400'}`}>Building {b.id}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Intelligent Available Classrooms */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <DoorOpen size={14} className="text-indigo-600" /> Available Classrooms
              </label>
              {loadingRooms && <span className="text-xs text-indigo-600 animate-pulse font-bold">Scanning rooms...</span>}
            </div>

            {loadingRooms ? (
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs font-bold text-slate-500 animate-pulse">
                Calculating real-time room availability for Building {buildingNumber}...
              </div>
            ) : availableData ? (
              <div className="space-y-3">
                {/* Available Rooms Grid */}
                {availableData.available_rooms && availableData.available_rooms.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {availableData.available_rooms.map(room => {
                      const isRecommended = availableData.recommended_room?.id === room.id;
                      const isSelected = selectedRoomId === room.id;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => {
                            setSelectedRoomId(room.id);
                            setRoomConflictError(false);
                            setErrorMessage(null);
                          }}
                          className={`p-3 rounded-2xl border text-left transition-all relative ${
                            isSelected
                              ? 'bg-emerald-600 text-white font-extrabold border-emerald-600 shadow-md shadow-emerald-500/20 scale-[1.02]'
                              : 'bg-white border-emerald-200 hover:border-emerald-400 text-slate-800'
                          }`}
                        >
                          {isRecommended && (
                            <span className={`absolute -top-2 right-2 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                              isSelected ? 'bg-amber-300 text-emerald-950' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            }`}>
                              Recommended
                            </span>
                          )}
                          <div className="text-sm font-black">{room.name}</div>
                          <div className={`text-[10px] font-bold ${isSelected ? 'text-emerald-100' : 'text-slate-400'}`}>
                            Cap: {room.capacity}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs font-bold text-amber-800">
                    No classrooms available in Building {buildingNumber} for this time slot. Try another time or building.
                  </div>
                )}

                {/* Occupied Rooms (Shown disabled/separately) */}
                {availableData.occupied_rooms && availableData.occupied_rooms.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                      Occupied During This Slot ({availableData.occupied_rooms.length})
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {availableData.occupied_rooms.map(room => (
                        <span 
                          key={`occ-${room.id}`}
                          className="px-2.5 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-400 line-through flex items-center gap-1.5"
                          title={`Occupied by ${room.occupied_by} for ${room.course_name} (${room.time_range})`}
                        >
                          Room {room.name} ({room.time_range})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* 5. Subject Input & Quick Suggestions */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
              <BookOpen size={14} className="text-indigo-600" /> Engineering Subject
            </label>
            <input 
              type="text" 
              placeholder="e.g. Data Structures, Machine Learning..."
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm mb-2"
              required
            />
            {/* Quick chips */}
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
              {COMMON_SUBJECTS.map(subj => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setCourseName(subj)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors ${
                    courseName === subj
                      ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 text-sm transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !selectedRoomId || !courseName.trim()}
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-extrabold text-sm shadow-lg shadow-indigo-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 flex items-center gap-2"
            >
              {saving ? 'Saving...' : 'Save Timetable Entry'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
