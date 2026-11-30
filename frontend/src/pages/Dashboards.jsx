import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Map as MapIcon, Users, DoorOpen, CalendarDays, MapPin, Sparkles, ChevronRight, Activity,
  Clock, BookOpen, Building, Plus, Trash2, Calendar, Navigation, CheckCircle2, AlertCircle,
  Coffee, Sun, Bell, Building2, Layers, GraduationCap, Check
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { FacultyCalendar } from '../components/FacultyCalendar';
import { CreateTimetableModal } from '../components/CreateTimetableModal';
import { FacultyScheduleModal } from '../components/FacultyScheduleModal';
import { CampusEventsBox } from '../components/CampusEventsBox';

function useProtectedData(endpoint) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    fetch(`http://localhost:8000${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    .then(async res => {
      if (!res.ok) throw new Error(`HTTP Error: ${res.status} - ${await res.text()}`);
      return res.json();
    })
    .then(setData)
    .catch(err => setError(err.message))
    .finally(() => setLoading(false));
  }, [endpoint, token]);

  return { data, error, loading };
}

export function DashboardLayout({ title, children }) {
  return (
    <>
      {children}
    </>
  );
}

export function StudentDashboard() {
  const { data, error, loading } = useProtectedData('/api/student/dashboard');
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [notifsLoading, setNotifsLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch('http://localhost:8000/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.ok ? res.json() : [])
      .then(data => setNotifications(data))
      .catch(() => setNotifications([]))
      .finally(() => setNotifsLoading(false));
    }
  }, [token]);

  const unreadNotifs = notifications.filter(n => !n.is_read);

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8 animate-slide-up pb-12">
        {/* Welcome Header */}
        <div className="relative overflow-hidden glass p-8 md:p-12 rounded-3xl border border-white/60 shadow-xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-blue-400/20 to-purple-400/20 rounded-full blur-3xl -z-10"></div>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center relative z-10 gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/60 backdrop-blur-sm rounded-full text-blue-700 text-xs font-bold tracking-wider uppercase mb-4 border border-blue-100 shadow-sm">
                <Sparkles size={14} /> Student Portal
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-2">
                Welcome Back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">{user?.username}</span>
              </h1>
              <p className="text-slate-500 text-lg">Your gateway to the Smart Campus ecosystem.</p>

              {/* Registered Academic Group Banner */}
              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-50/80 border border-blue-200/80 rounded-xl text-xs font-extrabold text-blue-900 shadow-xs">
                <GraduationCap size={15} className="text-blue-600" />
                <span>Enrolled:</span>
                <span className="text-indigo-700">
                  {user?.department_name
                    ? [user.department_name, user.branch_name, user.year, user.division_name]
                        .filter(Boolean)
                        .join(' > ')
                    : 'Not Assigned'}
                </span>
                {unreadNotifs.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-blue-600 text-white rounded-full text-[10px] font-black">
                    {unreadNotifs.length} New Notices
                  </span>
                )}
              </div>
            </div>
            
            <div className="hidden md:flex flex-col bg-white/80 p-5 rounded-2xl border border-white shadow-sm backdrop-blur-md">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">System Status</span>
              <div className="flex items-center gap-2 text-green-600 font-bold">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                All Systems Operational
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 text-red-600 p-5 rounded-2xl border border-red-500/20 flex items-center gap-3 animate-fade-in backdrop-blur-sm">
            <Activity size={20} className="flex-shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Quick Actions */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-800">Quick Actions</h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
            {/* Notices Quick Action */}
            <Link to="/student/notifications" className="glass p-6 rounded-3xl border border-white/60 hover:border-blue-300 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-14 h-14 bg-gradient-to-tr from-blue-100 to-indigo-50 rounded-2xl flex items-center justify-center text-blue-600 mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform shadow-sm border border-blue-100 relative">
                <Bell size={28} />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-blue-600 text-white rounded-full text-[10px] font-black flex items-center justify-center shadow-sm">
                    {unreadNotifs.length}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center justify-between">
                Notices <ChevronRight size={18} className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 font-medium">Department & division circulars.</p>
            </Link>

            <Link to="/student/navigation" className="glass p-6 rounded-3xl border border-white/60 hover:border-blue-200 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-14 h-14 bg-gradient-to-tr from-blue-100 to-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform shadow-sm border border-blue-100">
                <MapIcon size={28} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center justify-between">
                Navigation <ChevronRight size={18} className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 font-medium">Find optimized routes across campus.</p>
            </Link>
            
            <Link to="/student/faculty-search" className="glass p-6 rounded-3xl border border-white/60 hover:border-indigo-200 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-14 h-14 bg-gradient-to-tr from-indigo-100 to-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform shadow-sm border border-indigo-100">
                <Users size={28} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center justify-between">
                Faculty <ChevronRight size={18} className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 font-medium">Locate professors and check availability.</p>
            </Link>
            
            <Link to="/student/classrooms" className="glass p-6 rounded-3xl border border-white/60 hover:border-emerald-200 hover:shadow-2xl hover:shadow-emerald-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-14 h-14 bg-gradient-to-tr from-emerald-100 to-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform shadow-sm border border-emerald-100">
                <DoorOpen size={28} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center justify-between">
                Classrooms <ChevronRight size={18} className="text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 font-medium">Find empty rooms for self-study.</p>
            </Link>

            <Link to="/student/auditorium" className="glass p-6 rounded-3xl border border-white/60 hover:border-orange-200 hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-14 h-14 bg-gradient-to-tr from-orange-100 to-orange-50 rounded-2xl flex items-center justify-center text-orange-600 mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform shadow-sm border border-orange-100">
                <CalendarDays size={28} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center justify-between">
                Auditorium <ChevronRight size={18} className="text-slate-400 group-hover:text-orange-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 font-medium">Check upcoming events and schedules.</p>
            </Link>

            <Link to="/student/events" className="glass p-6 rounded-3xl border border-white/60 hover:border-purple-200 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-14 h-14 bg-gradient-to-tr from-purple-100 to-purple-50 rounded-2xl flex items-center justify-center text-purple-600 mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform shadow-sm border border-purple-100">
                <Sparkles size={28} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center justify-between">
                Campus Events <ChevronRight size={18} className="text-slate-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-500 font-medium">Explore symposiums & hackathons.</p>
            </Link>
          </div>
        </div>

        {/* Targeted Notices Preview Section */}
        <div className="glass p-8 rounded-3xl border border-white/60 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                <Bell size={20} />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Targeted Academic Notices
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Filtered specifically for{' '}
                  {user?.department_name
                    ? [user.department_name, user.branch_name, user.year, user.division_name]
                        .filter(Boolean)
                        .join(' > ')
                    : 'your academic group'}
                </p>
              </div>
            </div>

            <Link
              to="/student/notifications"
              className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
            >
              View All Notices <ChevronRight size={14} />
            </Link>
          </div>

          {notifsLoading ? (
            <div className="p-8 text-center text-slate-400 text-xs font-bold">Loading notices...</div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 text-xs font-medium">
              No active notifications for your academic group at this time.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {notifications.slice(0, 3).map((n) => (
                <div 
                  key={n.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    !n.is_read 
                      ? 'bg-blue-50/50 border-blue-200/90 shadow-sm' 
                      : 'bg-white border-slate-200/70'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold rounded-md border border-indigo-100">
                      {n.target_summary}
                    </span>
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                    )}
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900 line-clamp-1 mb-1">
                    {n.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2 mb-3 font-medium">
                    {n.description}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 pt-2 font-medium">
                    <span>{n.author_name}</span>
                    <span>{new Date(n.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Campus Events Box */}
        <CampusEventsBox mode="student" token={token} />
      </div>
    </DashboardLayout>
  );
}

export function FacultyDashboard() {
  const [profile, setProfile] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [timetableTab, setTimetableTab] = useState('Monday');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const { token } = useAuth();
  const navigate = useNavigate();

  const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const TIMETABLE_TABS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "All Days"];

  const calculateBreakAfter = (currentSlot, nextSlot) => {
    if (!currentSlot || !nextSlot) return null;
    const currentEnd = currentSlot.end_time;
    const nextStart = nextSlot.start_time;
    if (!currentEnd || !nextStart) return null;

    if (currentEnd < nextStart) {
      const [cHours, cMins] = currentEnd.split(':').map(Number);
      const [nHours, nMins] = nextStart.split(':').map(Number);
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

        return {
          startTime: formatTimeStr(currentEnd, currentSlot.end_time_formatted),
          endTime: formatTimeStr(nextStart, nextSlot.start_time_formatted),
          durationMinutes: durationMins,
          durationText: durationText,
          label: durationMins >= 60 ? "Official Break / Lunch Recess" : "Academic Break"
        };
      }
    }
    return null;
  };

  const parseDayInfo = (dateStr) => {
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    if (!dateStr || typeof dateStr !== 'string') {
      const today = new Date();
      return {
        dayName: dayNames[today.getDay()],
        isWeekend: today.getDay() === 0 || today.getDay() === 6,
        dayIdx: today.getDay()
      };
    }
    try {
      const parts = dateStr.split('-').map(Number);
      if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
        const dayIdx = dateObj.getDay();
        return {
          dayName: dayNames[dayIdx] || 'Monday',
          isWeekend: dayIdx === 0 || dayIdx === 6,
          dayIdx: isNaN(dayIdx) ? 1 : dayIdx
        };
      }
    } catch (e) {
      // Fallback
    }
    const today = new Date();
    return {
      dayName: dayNames[today.getDay()],
      isWeekend: today.getDay() === 0 || today.getDay() === 6,
      dayIdx: today.getDay()
    };
  };

  const { dayName: selectedDayName, isWeekend: isSelectedWeekend } = parseDayInfo(selectedDate);

  const handleDateSelect = (newDate) => {
    setSelectedDate(newDate);
    const info = parseDayInfo(newDate);
    if (!info.isWeekend && WEEKDAYS.includes(info.dayName)) {
      setTimetableTab(info.dayName);
    }
  };

  const fetchDashboardData = () => {
    const activeToken = token || localStorage.getItem('token');
    if (!activeToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    fetch('http://localhost:8000/api/faculty/me', { headers: { 'Authorization': `Bearer ${activeToken}` } })
      .then(res => {
        if (!res.ok) throw new Error("Failed to load faculty profile");
        return res.json();
      })
      .then(prof => {
        setProfile(prof);
        const facultyId = prof?.id || 1;
        return fetch(`http://localhost:8000/api/faculty/${facultyId}/schedule`, {
          headers: { 'Authorization': `Bearer ${activeToken}` }
        });
      })
      .then(res => {
        if (!res.ok) throw new Error("Failed to load schedule");
        return res.json();
      })
      .then(sched => {
        setSchedule(Array.isArray(sched) ? sched : []);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const handleDeleteSlot = async (slotId) => {
    if (!window.confirm("Are you sure you want to remove this timetable entry?")) return;
    setDeletingId(slotId);
    try {
      const activeToken = token || localStorage.getItem('token');
      const res = await fetch(`http://localhost:8000/api/timetable/${slotId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (!res.ok) throw new Error("Failed to delete entry");
      setActionSuccess("Timetable session removed.");
      setTimeout(() => setActionSuccess(null), 3000);
      fetchDashboardData();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleNavigateToRoom = (locationId, roomName, bldgName) => {
    navigate('/faculty/navigation', { 
      state: { 
        destinationId: locationId,
        targetRoom: roomName,
        buildingName: bldgName
      } 
    });
  };

  // Safe schedule array
  const safeSchedule = Array.isArray(schedule) ? schedule : [];

  // Dates with classes for calendar markers
  const classDates = Array.from(new Set(safeSchedule.filter(s => s && s.date).map(s => s.date)));

  // Classes for the selected date:
  // - Saturday / Sunday: campus holiday (only display if a special extra session was booked for this date)
  // - Monday to Friday: display recurring weekday schedule + any custom sessions added for this date
  const selectedDateClasses = useMemo(() => {
    if (!selectedDate) return [];
    const { dayName, isWeekend } = parseDayInfo(selectedDate);
    const targetDayLower = (dayName || '').toLowerCase();

    if (isWeekend) {
      return safeSchedule.filter(s => s && s.date === selectedDate);
    }

    const dateSpecificSlots = safeSchedule.filter(s => s && s.date === selectedDate);
    const weekdaySlots = safeSchedule.filter(s => {
      if (!s) return false;
      const sDay = (s.day_name || s.day_of_week || '').toLowerCase();
      return sDay === targetDayLower;
    });

    const mergedMap = new Map();
    weekdaySlots.forEach(s => s && s.id && mergedMap.set(s.id, s));
    dateSpecificSlots.forEach(s => s && s.id && mergedMap.set(s.id, s));

    return Array.from(mergedMap.values()).sort((a, b) => 
      (a?.start_time || '').localeCompare(b?.start_time || '')
    );
  }, [safeSchedule, selectedDate]);

  const getStatusBadge = (academicStatus) => {
    switch (academicStatus) {
      case 'IN PROGRESS':
        return (
          <span className="px-3.5 py-1.5 text-xs font-black uppercase tracking-wider rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 flex items-center gap-2 shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            IN CLASS (In Progress)
          </span>
        );
      case 'UPCOMING':
        return (
          <span className="px-3.5 py-1.5 text-xs font-black uppercase tracking-wider rounded-xl bg-amber-500/10 text-amber-700 border border-amber-500/30 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            UPCOMING CLASS
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-3.5 py-1.5 text-xs font-black uppercase tracking-wider rounded-xl bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-2">
            <CheckCircle2 size={14} className="text-slate-500" />
            COMPLETED TODAY
          </span>
        );
      default:
        return (
          <span className="px-3.5 py-1.5 text-xs font-black uppercase tracking-wider rounded-xl bg-blue-500/10 text-blue-700 border border-blue-500/30 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            FREE (No Class Now)
          </span>
        );
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8 animate-slide-up pb-12">
        {loading ? (
          <div className="flex justify-center p-16 glass rounded-3xl">
            <div className="animate-pulse space-y-4 text-center">
              <div className="w-16 h-16 bg-indigo-200 rounded-2xl mx-auto"></div>
              <div className="h-4 bg-indigo-100 rounded w-48 mx-auto"></div>
              <div className="h-3 bg-indigo-50 rounded w-32 mx-auto"></div>
            </div>
          </div>
        ) : error && !profile ? (
          <div className="bg-red-500/10 text-red-600 p-6 rounded-3xl border border-red-500/20 font-bold">{error}</div>
        ) : !profile ? (
          <div className="flex justify-center p-16 glass rounded-3xl">
            <div className="animate-pulse space-y-4 text-center">
              <div className="w-16 h-16 bg-indigo-200 rounded-2xl mx-auto"></div>
              <div className="h-4 bg-indigo-100 rounded w-48 mx-auto"></div>
              <div className="h-3 bg-indigo-50 rounded w-32 mx-auto"></div>
            </div>
          </div>
        ) : (
          <>
            {/* Header Profile & Quick Actions */}
            <div className="glass p-8 md:p-10 rounded-3xl border border-white/60 shadow-xl relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-indigo-500/10 to-blue-500/5 rounded-full blur-3xl -z-10"></div>
              
              <div className="flex items-start sm:items-center gap-5">
                <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white flex items-center justify-center font-black text-3xl shadow-xl shadow-indigo-500/30 shrink-0">
                  {profile.name.charAt(0)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{profile.name}</h1>
                    {getStatusBadge(profile.academic_status)}
                  </div>
                  <p className="text-sm font-bold text-slate-500 flex items-center gap-2 mb-2">
                    <Building size={16} className="text-indigo-500" />
                    {profile.department} Department
                  </p>
                  
                  {/* Expected Location Pill */}
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-50 border border-indigo-200/80 rounded-xl text-xs font-extrabold text-indigo-900 shadow-sm">
                    <MapPin size={14} className="text-indigo-600 shrink-0" />
                    <span>Expected Location: {profile.expected_location}</span>
                    <span className="text-[10px] font-bold text-indigo-400 border-l border-indigo-200 pl-2">
                      Timetable Prediction (No GPS)
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-sm shadow-lg shadow-indigo-500/30 transition-all flex items-center gap-2 transform hover:-translate-y-0.5 active:scale-95"
                >
                  <Plus size={18} /> Add Timetable
                </button>
                <Link
                  to="/faculty/faculty-search"
                  className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 font-extrabold text-slate-700 text-sm shadow-sm transition-all flex items-center gap-2"
                >
                  <Users size={18} className="text-indigo-600" /> Find Faculty
                </Link>
                <Link
                  to="/faculty/notifications"
                  className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 font-extrabold text-slate-700 text-sm shadow-sm transition-all flex items-center gap-2"
                >
                  <Bell size={18} className="text-blue-600" /> Notifications
                </Link>
                <Link
                  to="/faculty/navigation"
                  className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 font-extrabold text-slate-700 text-sm shadow-sm transition-all flex items-center gap-2"
                >
                  <Navigation size={18} className="text-blue-600" /> Navigation
                </Link>
                <Link
                  to="/faculty/events"
                  className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 font-extrabold text-slate-700 text-sm shadow-sm transition-all flex items-center gap-2"
                >
                  <Sparkles size={18} className="text-purple-600" /> Campus Events
                </Link>
              </div>
            </div>

            {/* Notification Alert */}
            {actionSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2 animate-fade-in shadow-sm">
                <CheckCircle2 size={18} className="text-emerald-600" /> {actionSuccess}
              </div>
            )}

            {/* Current / Upcoming Class Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Card 1: Today's Active Session */}
              <div className="glass p-6 md:p-8 rounded-3xl border border-white/60 shadow-lg relative overflow-hidden flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Clock size={16} className="text-indigo-600" /> Current Session
                  </span>
                  {profile.current_class ? (
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[11px] font-black uppercase rounded-lg">
                      Now Active
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-500 text-[11px] font-black uppercase rounded-lg">
                      None
                    </span>
                  )}
                </div>

                {profile.current_class ? (
                  <div className="space-y-3">
                    <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-extrabold rounded-lg">
                      {profile.current_class.teaching_type}
                    </div>
                    <h3 className="text-2xl font-black text-slate-900">{profile.current_class.subject}</h3>
                    <div className="text-sm font-bold text-slate-600 flex items-center gap-2">
                      <Clock size={14} className="text-slate-400" />
                      {profile.current_class.start_time} – {profile.current_class.end_time}
                    </div>
                    <div className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      <Building size={14} className="text-indigo-500" />
                      {profile.current_class.building} • Room {profile.current_class.room}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleNavigateToRoom(profile.current_class.location_id, profile.current_class.room, profile.current_class.building)}
                      className="mt-4 w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
                    >
                      <Navigation size={16} /> Navigate to Room {profile.current_class.room}
                    </button>
                  </div>
                ) : (
                  <div className="py-6 text-center space-y-2">
                    <Clock size={32} className="mx-auto text-slate-300" />
                    <p className="text-base font-extrabold text-slate-700">No class currently in progress.</p>
                    <p className="text-xs text-slate-400 font-medium">You are free or between scheduled sessions.</p>
                  </div>
                )}
              </div>

              {/* Card 2: Next Upcoming Class */}
              <div className="glass p-6 md:p-8 rounded-3xl border border-white/60 shadow-lg relative overflow-hidden flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Calendar size={16} className="text-blue-600" /> Next Upcoming Class
                  </span>
                  <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-[11px] font-black uppercase rounded-lg">
                    Scheduled
                  </span>
                </div>

                {profile.upcoming_class ? (
                  <div className="space-y-3">
                    <div className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-xs font-extrabold rounded-lg">
                      {profile.upcoming_class.teaching_type}
                    </div>
                    <h3 className="text-2xl font-black text-slate-900">{profile.upcoming_class.subject}</h3>
                    <div className="text-sm font-bold text-slate-600 flex items-center gap-2">
                      <Clock size={14} className="text-slate-400" />
                      {profile.upcoming_class.start_time} – {profile.upcoming_class.end_time}
                    </div>
                    <div className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      <Building size={14} className="text-blue-500" />
                      {profile.upcoming_class.building} • Room {profile.upcoming_class.room}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleNavigateToRoom(profile.upcoming_class.location_id, profile.upcoming_class.room, profile.upcoming_class.building)}
                      className="mt-4 w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                    >
                      <Navigation size={16} /> Route to Room {profile.upcoming_class.room}
                    </button>
                  </div>
                ) : (
                  <div className="py-6 text-center space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-slate-300" />
                    <p className="text-base font-extrabold text-slate-700">No more classes scheduled today.</p>
                    <p className="text-xs text-slate-400 font-medium">All academic commitments for today are completed.</p>
                  </div>
                )}
              </div>

            </div>

            {/* Main Interactive Grid: Calendar & Scheduled Sessions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Interactive Calendar (7 Cols) */}
              <div className="lg:col-span-7 space-y-6">
                <FacultyCalendar 
                  selectedDate={selectedDate}
                  onSelectDate={handleDateSelect}
                  classDates={classDates}
                  todayClasses={selectedDateClasses}
                />

                {/* Date Sessions Detail List */}
                <div className="glass p-6 md:p-8 rounded-3xl border border-white/60 shadow-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                        <span>Classes on {selectedDate}</span>
                        {selectedDayName && (
                          <span className={`text-xs px-2.5 py-0.5 rounded-lg font-extrabold ${
                            isSelectedWeekend 
                              ? 'bg-amber-100 text-amber-900 border border-amber-200' 
                              : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {selectedDayName}
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">
                        {isSelectedWeekend && selectedDateClasses.length === 0
                          ? 'Weekend Holiday (Campus Closed)'
                          : `${selectedDateClasses.length} ${selectedDateClasses.length === 1 ? 'teaching session' : 'teaching sessions'} on this date`
                        }
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCreateModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-colors flex items-center gap-1.5"
                    >
                      <Plus size={14} /> Add Session
                    </button>
                  </div>

                  {isSelectedWeekend && selectedDateClasses.length === 0 ? (
                    <div className="p-8 text-center bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-amber-500/10 rounded-2xl border border-amber-200/80 space-y-3">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-black shadow-inner">
                        <Sun size={24} />
                      </div>
                      <div>
                        <h4 className="text-base font-black text-amber-950">
                          {selectedDayName} is a Weekend Holiday
                        </h4>
                        <p className="text-xs text-amber-800 font-medium mt-1">
                          Saturday and Sunday are official campus holidays. Academic departments and classrooms are closed.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="px-4 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 font-black text-xs shadow-sm transition-all"
                      >
                        + Schedule Special Session on {selectedDate}
                      </button>
                    </div>
                  ) : selectedDateClasses.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50/60 rounded-2xl border border-slate-200/60 text-slate-400 text-sm font-bold">
                      No classes scheduled on this date. Click "+ Add Session" to book a classroom.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedDateClasses.map((slot, idx) => {
                        const nextSlot = selectedDateClasses[idx + 1];
                        const breakInfo = calculateBreakAfter(slot, nextSlot);
                        return (
                          <div key={slot.id} className="space-y-3">
                            <div 
                              className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-between gap-4 hover:border-indigo-200 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex flex-col items-center justify-center font-black text-xs shrink-0">
                                  <span>{slot.teaching_type}</span>
                                </span>
                                <div>
                                  <h4 className="text-sm font-extrabold text-slate-900">{slot.course_name}</h4>
                                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                                    {slot.start_time_formatted || slot.start_time} – {slot.end_time_formatted || slot.end_time} • {slot.building_name} (Room {slot.room})
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleNavigateToRoom(slot.location_id, slot.room, slot.building_name)}
                                  className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                                  title="Navigate to this room"
                                >
                                  <Navigation size={18} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSlot(slot.id)}
                                  disabled={deletingId === slot.id}
                                  className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                                  title="Delete timetable entry"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </div>

                            {/* Dynamic Break between lectures if any */}
                            {breakInfo && (
                              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-3 flex items-center justify-between text-amber-900 shadow-sm">
                                <div className="flex items-center gap-2 text-xs font-black">
                                  <Coffee size={15} className="text-amber-700" />
                                  <span>{breakInfo.startTime} – {breakInfo.endTime}: {breakInfo.label}</span>
                                </div>
                                <span className="text-[10px] font-bold text-amber-700 uppercase bg-amber-100 px-2 py-0.5 rounded-md">
                                  {breakInfo.durationText}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Day-Wise Timetable (5 Cols) */}
              <div className="lg:col-span-5 space-y-6">
                <div className="glass p-6 md:p-8 rounded-3xl border border-white/60 shadow-lg space-y-5">
                  
                  {/* Timetable Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                        Day-Wise Timetable
                      </span>
                      <h3 className="text-xl font-black text-slate-900 tracking-tight mt-1">My Timetable</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsScheduleModalOpen(true)}
                      className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200 transition-colors"
                    >
                      Full View
                    </button>
                  </div>

                  {/* Day Navigation Tabs */}
                  <div className="flex flex-wrap gap-1.5 pb-1 border-b border-slate-100">
                    {TIMETABLE_TABS.map(tab => {
                      const count = tab === "All Days"
                        ? safeSchedule.length
                        : safeSchedule.filter(s => s && (s.day_name || s.day_of_week || '').toLowerCase() === tab.toLowerCase()).length;
                      const isActive = timetableTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setTimetableTab(tab)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                            isActive
                              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-500/25'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <span>{tab === "All Days" ? "All" : tab.slice(0, 3)}</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                            isActive ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Day Schedule Content */}
                  {safeSchedule.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-400 text-sm font-bold">
                      No teaching sessions registered yet.
                    </div>
                  ) : timetableTab !== "All Days" ? (
                    (() => {
                      const daySlots = safeSchedule
                        .filter(s => s && (s.day_name || s.day_of_week || '').toLowerCase() === timetableTab.toLowerCase())
                        .sort((a, b) => (a?.start_time || '').localeCompare(b?.start_time || ''));

                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-xs font-extrabold text-slate-600 px-1">
                            <span>{timetableTab} Schedule</span>
                            <span className="text-indigo-600 font-black">{daySlots.length} Scheduled Lectures</span>
                          </div>

                          {daySlots.length === 0 ? (
                            <div className="p-6 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-400 text-xs font-bold">
                              No lectures scheduled on {timetableTab}.
                            </div>
                          ) : (
                            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                              {daySlots.map((slot, idx) => {
                                const nextSlot = daySlots[idx + 1];
                                const breakInfo = calculateBreakAfter(slot, nextSlot);
                                return (
                                  <div key={slot.id} className="space-y-3">
                                    <div 
                                      className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-2 hover:shadow-md transition-shadow"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-black text-indigo-600 uppercase">
                                          {slot.teaching_type}
                                        </span>
                                        <div className="flex items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={() => handleNavigateToRoom(slot.location_id, slot.room, slot.building_name)}
                                            className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                            title="Navigate to room"
                                          >
                                            <Navigation size={14} />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteSlot(slot.id)}
                                            disabled={deletingId === slot.id}
                                            className="p-1 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Delete entry"
                                          >
                                            <Trash2 size={14} />
                                          </button>
                                        </div>
                                      </div>
                                      <div className="text-sm font-black text-slate-900">{slot.course_name}</div>
                                      <div className="flex items-center justify-between text-xs font-bold text-slate-500 pt-1 border-t border-slate-100">
                                        <span className="flex items-center gap-1">
                                          <Clock size={12} className="text-indigo-500" />
                                          {slot.start_time_formatted || slot.start_time} – {slot.end_time_formatted || slot.end_time}
                                        </span>
                                        <span>{slot.building_name} • Rm {slot.room}</span>
                                      </div>
                                    </div>

                                    {/* Dynamic Break in between lectures */}
                                    {breakInfo && (
                                      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-2.5 flex items-center justify-between text-amber-900 text-xs font-black shadow-sm">
                                        <div className="flex items-center gap-1.5">
                                          <Coffee size={14} className="text-amber-700" />
                                          <span>{breakInfo.startTime} – {breakInfo.endTime} {breakInfo.label}</span>
                                        </div>
                                        <span className="text-[10px] text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded-md font-extrabold">{breakInfo.durationText}</span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    /* All Days View: Grouped by Day */
                    <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                      {WEEKDAYS.map(day => {
                        const daySlots = safeSchedule
                          .filter(s => s && (s.day_name || s.day_of_week || '').toLowerCase() === day.toLowerCase())
                          .sort((a, b) => (a?.start_time || '').localeCompare(b?.start_time || ''));

                        return (
                          <div key={`group-${day}`} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">{day}</span>
                              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                                {daySlots.length} Lectures
                              </span>
                            </div>

                            <div className="space-y-2">
                              {daySlots.map(slot => (
                                <div key={slot.id} className="p-2.5 bg-white rounded-xl border border-slate-200/60 shadow-xs flex items-center justify-between text-xs">
                                  <div>
                                    <span className="font-extrabold text-slate-900">{slot.course_name}</span>
                                    <span className="text-slate-400 block text-[10px]">
                                      {slot.start_time_formatted || slot.start_time}–{slot.end_time_formatted || slot.end_time} • Room {slot.room}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                    {slot.teaching_type}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Weekend Holiday Notice */}
                  <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50/70 border border-amber-200/80 text-amber-900 text-xs flex items-center justify-between gap-2">
                    <span className="font-extrabold flex items-center gap-1.5">
                      <Sun size={14} className="text-amber-600 shrink-0" />
                      Saturday & Sunday: Weekend Holidays (Campus Closed)
                    </span>
                    <span className="text-[10px] font-black text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                      Mon–Fri Active
                    </span>
                  </div>

                </div>
              </div>

            </div>

            {/* Add Timetable Modal */}
            <CreateTimetableModal
              isOpen={isCreateModalOpen}
              onClose={() => setIsCreateModalOpen(false)}
              selectedDate={selectedDate}
              token={token}
              onSaveSuccess={(newSlot) => {
                setActionSuccess(`Teaching session for "${newSlot.course_name}" created on ${newSlot.date} in Room ${newSlot.classroom_name}!`);
                setTimeout(() => setActionSuccess(null), 4000);
                if (newSlot.date) {
                  setSelectedDate(newSlot.date);
                  const info = parseDayInfo(newSlot.date);
                  if (!info.isWeekend && WEEKDAYS.includes(info.dayName)) {
                    setTimetableTab(info.dayName);
                  }
                }
                fetchDashboardData();
              }}
            />

            {/* Schedule View Modal */}
            <FacultyScheduleModal
              isOpen={isScheduleModalOpen}
              onClose={() => setIsScheduleModalOpen(false)}
              faculty={profile}
              token={token}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

export function ManagerDashboard() {
  const { token } = useAuth();

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8 animate-slide-up">
        <div className="glass p-8 md:p-12 rounded-3xl shadow-xl border border-white/60 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -z-10"></div>
          
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 rounded-full text-indigo-700 text-xs font-bold tracking-wider uppercase mb-4 border border-indigo-500/20">
            <Sparkles size={14} /> Admin Controls
          </div>
          
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight">Manager Dashboard</h1>
          <p className="text-slate-500 mt-3 text-lg font-medium">Global campus configuration and facility management.</p>
          
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link to="/manager/academic-structure" className="glass p-8 rounded-3xl border border-white/60 hover:border-indigo-300 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-4 group-hover:scale-110 transition-transform shadow-sm">
                <Building2 size={24} />
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center justify-between">
                Academic Structure <ChevronRight size={20} className="text-indigo-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-600 mt-2 font-medium">Depts, branches, divisions & faculty assignments</p>
            </Link>

            <Link to="/manager/notifications" className="glass p-8 rounded-3xl border border-white/60 hover:border-blue-300 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-4 group-hover:scale-110 transition-transform shadow-sm">
                <Bell size={24} />
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center justify-between">
                Notifications <ChevronRight size={20} className="text-blue-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-600 mt-2 font-medium">Campus-wide announcements & division circulars</p>
            </Link>

            <Link to="/manager/map-editor" className="glass p-8 rounded-3xl border border-white/60 hover:border-blue-300 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-4 group-hover:scale-110 transition-transform shadow-sm">
                <MapIcon size={24} />
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center justify-between">
                Map Editor <ChevronRight size={20} className="text-blue-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-600 mt-2 font-medium">Manage locations & edges</p>
            </Link>
            
            <Link to="/manager/users" className="glass p-8 rounded-3xl border border-white/60 hover:border-purple-300 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-4 group-hover:scale-110 transition-transform shadow-sm">
                <Users size={24} />
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center justify-between">
                User Roles <ChevronRight size={20} className="text-purple-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-600 mt-2 font-medium">Manage system users</p>
            </Link>
            
            <Link to="/manager/auditorium" className="glass p-8 rounded-3xl border border-white/60 hover:border-orange-300 hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center text-orange-600 mb-4 group-hover:scale-110 transition-transform shadow-sm">
                <CalendarDays size={24} />
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center justify-between">
                Auditorium <ChevronRight size={20} className="text-orange-400 group-hover:text-orange-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-600 mt-2 font-medium">Manage schedules and events</p>
            </Link>

            <Link to="/manager/events" className="glass p-8 rounded-3xl border border-white/60 hover:border-emerald-300 hover:shadow-2xl hover:shadow-emerald-500/10 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
              <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-4 group-hover:scale-110 transition-transform shadow-sm">
                <Sparkles size={24} />
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center justify-between">
                Campus Events <ChevronRight size={20} className="text-emerald-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-slate-600 mt-2 font-medium">Add & manage events and posters</p>
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
