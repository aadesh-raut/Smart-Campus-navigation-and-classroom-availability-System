import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  Search, MapPin, Building, Sparkles, Users, 
  Clock, BookOpen, Navigation, Calendar, ChevronRight, 
  CheckCircle2, AlertCircle, DoorOpen, ChevronDown, Check, X, Mail
} from 'lucide-react';
import { FacultyScheduleModal } from '../components/FacultyScheduleModal';

export function FacultySearch() {
  const [faculties, setFaculties] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [scheduleModalFaculty, setScheduleModalFaculty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const dropdownRef = useRef(null);
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const rolePrefix = user?.role === 'FACULTY' ? '/faculty' : '/student';

  const fetchFaculty = async (searchQuery = '') => {
    setLoading(true);
    setError(null);
    try {
      const url = searchQuery 
        ? `http://localhost:8000/api/faculty?query=${encodeURIComponent(searchQuery)}`
        : `http://localhost:8000/api/faculty`;
      
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Unable to load faculty directory. Try again.');
      const data = await response.json();
      setFaculties(data);

      // If user had selected a faculty, refresh their data
      if (selectedFaculty) {
        const updated = data.find(f => f.id === selectedFaculty.id);
        if (updated) setSelectedFaculty(updated);
      }
    } catch (err) {
      setError(err.message || 'Unable to load faculty schedule. Try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaculty();
  }, [token]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectFacultyFromDropdown = (fac) => {
    setSelectedFaculty(fac);
    setQuery(fac.name);
    setIsDropdownOpen(false);
  };

  const handleNavigateToFaculty = (faculty) => {
    if (!faculty || !faculty.location_id) return;
    navigate(`${rolePrefix}/navigation`, { 
      state: { 
        destinationId: faculty.location_id,
        targetRoom: faculty.room || (faculty.current_class ? faculty.current_class.room : null),
        buildingName: faculty.building || (faculty.current_class ? faculty.current_class.building : null)
      } 
    });
  };

  const getStatusBadge = (academicStatus) => {
    switch (academicStatus) {
      case 'IN PROGRESS':
        return (
          <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            IN CLASS
          </span>
        );
      case 'UPCOMING':
        return (
          <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/10 text-amber-700 border border-amber-500/30 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            UPCOMING CLASS
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-slate-500" />
            COMPLETED
          </span>
        );
      default:
        return (
          <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-blue-500/10 text-blue-700 border border-blue-500/30 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            NO CLASS
          </span>
        );
    }
  };

  const filteredDropdownList = faculties.filter(f => 
    f.name.toLowerCase().includes(query.toLowerCase()) || 
    f.department.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-slide-up pb-12">
      {/* Search Header Banner */}
      <div className="glass p-8 md:p-12 rounded-3xl shadow-xl border border-white/60 relative z-30">
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none -z-10">
          <div className="absolute top-0 left-0 w-80 h-80 bg-gradient-to-br from-indigo-500/10 to-blue-500/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-tl from-blue-500/10 to-emerald-500/5 rounded-full blur-3xl"></div>
        </div>
        
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 rounded-full text-indigo-700 text-xs font-extrabold tracking-wider uppercase mb-4 border border-indigo-500/20 shadow-sm">
          <Sparkles size={14} /> Faculty Academic Discovery & Locator
        </div>
        
        <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight mb-3">
          Find Faculty
        </h1>
        <p className="text-slate-500 font-medium text-base md:text-lg mb-8 max-w-2xl">
          Use the searchable dropdown to select a professor, inspect their expected academic location, and navigate directly to their classroom.
        </p>
        
        {/* Searchable Combobox Dropdown */}
        <div className="relative z-20" ref={dropdownRef}>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-indigo-500">
                <Search size={22} />
              </div>
              <input 
                type="text" 
                placeholder="Click to select or search faculty (e.g. Dr. Amit Kulkarni, Prof. Neha Deshmukh)..." 
                className="w-full pl-14 pr-12 py-4 border border-slate-200/80 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 bg-white/90 backdrop-blur-sm outline-none transition-all font-bold text-slate-800 shadow-sm text-base placeholder-slate-400"
                value={query}
                onFocus={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsDropdownOpen(true);
                  if (selectedFaculty && e.target.value !== selectedFaculty.name) {
                    setSelectedFaculty(null);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors"
              >
                <ChevronDown size={20} className={`transform transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            
            {query && (
              <button 
                type="button" 
                onClick={() => {
                  setQuery('');
                  setSelectedFaculty(null);
                  fetchFaculty('');
                }}
                className="px-6 py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all flex items-center justify-center gap-1.5"
              >
                <X size={16} /> Clear
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-80 overflow-y-auto z-50 divide-y divide-slate-100 animate-fade-in">
              {filteredDropdownList.length > 0 ? (
                filteredDropdownList.map((fac) => {
                  const isCurSelected = selectedFaculty?.id === fac.id;
                  return (
                    <button
                      key={fac.id}
                      type="button"
                      onClick={() => handleSelectFacultyFromDropdown(fac)}
                      className={`w-full text-left p-4 hover:bg-indigo-50/80 transition-colors flex items-center justify-between gap-4 ${
                        isCurSelected ? 'bg-indigo-50' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-100 to-blue-50 text-indigo-700 flex items-center justify-center font-black text-base shrink-0 border border-indigo-200/50">
                          {fac.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-black text-slate-900 text-sm flex items-center gap-2">
                            {fac.name}
                            {isCurSelected && <Check size={16} className="text-indigo-600" />}
                          </div>
                          <div className="text-xs font-semibold text-slate-500">
                            {fac.department} • <span className="text-indigo-600 font-mono text-[11px]">{fac.email}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {fac.current_class ? (
                          <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                            In Room {fac.current_class.room}
                          </span>
                        ) : fac.upcoming_class ? (
                          <span className="text-[11px] font-extrabold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                            Upcoming ({fac.upcoming_class.start_time})
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-400">
                            No class now
                          </span>
                        )}
                        {getStatusBadge(fac.academic_status)}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="p-6 text-center text-sm font-bold text-slate-400">
                  No faculty found matching "{query}".
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="mt-6 bg-red-500/10 text-red-700 p-4 rounded-2xl border border-red-500/20 text-sm font-bold flex items-center gap-2">
            <AlertCircle size={18} /> {error}
          </div>
        )}
      </div>

      {/* DETAILED FACULTY CARD (SECTION 8 IMPLEMENTATION) */}
      {selectedFaculty && (
        <div className="glass p-8 md:p-10 rounded-3xl border-2 border-indigo-500/30 shadow-2xl relative overflow-hidden animate-slide-up bg-gradient-to-br from-white/95 to-indigo-50/40">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-indigo-100">
            <div className="flex items-start sm:items-center gap-5">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white flex items-center justify-center font-black text-3xl shadow-xl shadow-indigo-500/30 shrink-0">
                {selectedFaculty.name.charAt(0)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-3 mb-1.5">
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {selectedFaculty.name}
                  </h2>
                  {getStatusBadge(selectedFaculty.academic_status)}
                </div>
                <p className="text-sm font-bold text-slate-500 flex items-center gap-2">
                  <Building size={16} className="text-indigo-500" />
                  {selectedFaculty.department}
                </p>
                {selectedFaculty.email && (
                  <p className="text-xs font-semibold text-indigo-600 flex items-center gap-1.5 mt-1 font-mono">
                    <Mail size={13} className="text-indigo-400" />
                    {selectedFaculty.email}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavigateToFaculty(selectedFaculty)}
                disabled={!selectedFaculty.location_id}
                className={`py-4 px-8 rounded-2xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2.5 active:scale-95 ${
                  selectedFaculty.location_id
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-500/25'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Navigation size={18} />
                {selectedFaculty.location_id ? 'Navigate Here' : 'Location Not Set'}
              </button>

              <button
                type="button"
                onClick={() => setScheduleModalFaculty(selectedFaculty)}
                className="py-4 px-6 rounded-2xl font-extrabold text-sm text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 shadow-sm transition-colors flex items-center gap-2"
              >
                <Calendar size={18} /> View Timetable
              </button>
            </div>
          </div>

          {/* Current / Next Class & Expected Location Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
            
            {/* Scheduled Class Card */}
            <div className="bg-white/90 p-6 rounded-2xl border border-indigo-100/80 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Clock size={16} className="text-indigo-600" />
                  {selectedFaculty.current_class ? 'Current Class' : 'Next Upcoming Class'}
                </span>
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {selectedFaculty.current_class?.teaching_type || selectedFaculty.upcoming_class?.teaching_type || 'NONE'}
                </span>
              </div>

              {(() => {
                const targetSession = selectedFaculty.current_class || selectedFaculty.upcoming_class;
                if (targetSession) {
                  return (
                    <div className="space-y-3">
                      <h3 className="text-xl font-black text-slate-900">{targetSession.subject}</h3>
                      
                      <div className="grid grid-cols-2 gap-3 text-xs font-bold pt-2 border-t border-slate-100">
                        <div>
                          <span className="text-slate-400 block uppercase text-[10px]">Teaching Type</span>
                          <span className="text-slate-800 font-extrabold">{targetSession.teaching_type}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block uppercase text-[10px]">Time Window</span>
                          <span className="text-slate-800 font-extrabold">{targetSession.start_time} – {targetSession.end_time}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block uppercase text-[10px]">Building</span>
                          <span className="text-slate-800 font-extrabold">{targetSession.building}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block uppercase text-[10px]">Classroom</span>
                          <span className="text-slate-800 font-extrabold">Room {targetSession.room}</span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="py-6 text-center space-y-1">
                    <p className="text-sm font-extrabold text-slate-700">No active or upcoming classes today.</p>
                    <p className="text-xs text-slate-400">Professor is free or scheduled for other academic duties.</p>
                  </div>
                );
              })()}
            </div>

            {/* Expected Location Box (NOT GPS) */}
            <div className="bg-gradient-to-br from-indigo-50/90 to-blue-50/90 p-6 rounded-2xl border border-indigo-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black uppercase tracking-widest text-indigo-800 flex items-center gap-1.5">
                    <MapPin size={16} className="text-indigo-600" /> Expected Location
                  </span>
                  <span className="text-[10px] font-extrabold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">
                    Timetable-Based
                  </span>
                </div>
                
                <div className="text-xl font-black text-slate-900 mt-2 mb-1">
                  {selectedFaculty.expected_location}
                </div>
                
                <p className="text-xs text-indigo-900/70 font-semibold leading-relaxed mt-2">
                  System calculates expected location based on current date/time and assigned classroom timetable.
                </p>
              </div>

              <div className="pt-4 border-t border-indigo-100/80 mt-4 flex items-center justify-between text-xs font-bold text-indigo-700">
                <span>Status: {selectedFaculty.academic_status}</span>
                <span className="text-[11px] text-slate-400 font-medium">Never GPS tracked</span>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && faculties.length === 0 && (
        <div className="p-16 text-center glass rounded-3xl border border-white/60 space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-base font-extrabold text-slate-700">Loading faculty directory...</p>
        </div>
      )}

      {/* Directory Grid Header */}
      <div className="flex items-center justify-between pt-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">All Faculty Directory</h2>
          <p className="text-xs font-semibold text-slate-500">
            Showing {faculties.length} professors • Click any card to inspect or navigate
          </p>
        </div>
      </div>

      {/* Main Results Grid */}
      {faculties.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {faculties.map((faculty, index) => {
            const hasActiveSession = faculty.current_class !== null && faculty.current_class !== undefined;
            const hasUpcomingSession = faculty.upcoming_class !== null && faculty.upcoming_class !== undefined;
            const isSelected = selectedFaculty?.id === faculty.id;

            return (
              <div 
                key={faculty.id} 
                onClick={() => setSelectedFaculty(faculty)}
                className={`glass p-6 md:p-8 rounded-3xl shadow-lg border transition-all duration-300 flex flex-col justify-between group cursor-pointer ${
                  isSelected 
                    ? 'border-indigo-500 ring-4 ring-indigo-500/10 shadow-xl bg-white' 
                    : 'border-white/60 hover:border-indigo-200 hover:shadow-xl hover:-translate-y-1'
                }`}
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <div>
                  {/* Top Row: Avatar & Status Badge */}
                  <div className="flex justify-between items-start mb-5">
                    <div className="w-14 h-14 bg-gradient-to-tr from-indigo-100 to-blue-50 text-indigo-700 rounded-2xl flex items-center justify-center font-black text-2xl border border-indigo-200/50 shadow-sm group-hover:scale-105 transition-transform">
                      {faculty.name.charAt(0)}
                    </div>
                    {getStatusBadge(faculty.academic_status)}
                  </div>

                  {/* Name & Department */}
                  <h3 className="font-black text-slate-900 text-xl tracking-tight mb-1">{faculty.name}</h3>
                  <p className="text-xs font-bold text-slate-500 mb-1 flex items-center gap-1.5">
                    <Building size={14} className="text-indigo-400" />
                    {faculty.department}
                  </p>
                  {faculty.email && (
                    <p className="text-xs font-semibold text-indigo-600 mb-4 flex items-center gap-1.5 font-mono">
                      <Mail size={13} className="text-indigo-400" />
                      {faculty.email}
                    </p>
                  )}

                  {/* Scheduled Class Session Details */}
                  {hasActiveSession ? (
                    <div className="bg-gradient-to-br from-emerald-50/80 to-teal-50/80 border border-emerald-200/80 p-4 rounded-2xl space-y-2 mb-5">
                      <div className="flex items-center justify-between text-[11px] font-black uppercase text-emerald-800">
                        <span>{faculty.current_class.teaching_type} Session</span>
                        <span>{faculty.current_class.start_time} – {faculty.current_class.end_time}</span>
                      </div>
                      <div className="text-sm font-black text-slate-900">{faculty.current_class.subject}</div>
                      <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <DoorOpen size={14} className="text-emerald-700 shrink-0" />
                        <span>{faculty.current_class.building} • Room {faculty.current_class.room}</span>
                      </div>
                    </div>
                  ) : hasUpcomingSession ? (
                    <div className="bg-gradient-to-br from-indigo-50/80 to-blue-50/80 border border-indigo-200/80 p-4 rounded-2xl space-y-2 mb-5">
                      <div className="flex items-center justify-between text-[11px] font-black uppercase text-indigo-800">
                        <span>Next: {faculty.upcoming_class.teaching_type}</span>
                        <span>{faculty.upcoming_class.start_time} – {faculty.upcoming_class.end_time}</span>
                      </div>
                      <div className="text-sm font-black text-slate-900">{faculty.upcoming_class.subject}</div>
                      <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                        <DoorOpen size={14} className="text-indigo-600 shrink-0" />
                        <span>{faculty.upcoming_class.building} • Room {faculty.upcoming_class.room}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50/80 border border-slate-200/60 p-4 rounded-2xl space-y-1 mb-5 text-center">
                      <p className="text-xs font-extrabold text-slate-600">No class currently in progress.</p>
                      <p className="text-[11px] text-slate-400 font-bold">No upcoming classes scheduled today.</p>
                    </div>
                  )}

                  {/* Clearly Labeled Expected Location Pill */}
                  <div className="bg-white/70 border border-slate-200 p-3.5 rounded-2xl mb-6 shadow-sm space-y-1">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <MapPin size={12} className="text-indigo-500" /> Expected Location
                    </div>
                    <div className="text-xs font-extrabold text-slate-800 truncate">
                      {faculty.expected_location}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      Calculated from timetable (NOT GPS tracking)
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons: Navigate Here & View Full Timetable */}
                <div className="space-y-2 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                  <button 
                    type="button"
                    onClick={() => handleNavigateToFaculty(faculty)}
                    disabled={!faculty.location_id}
                    className={`w-full py-3.5 rounded-xl font-extrabold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-sm ${
                      faculty.location_id 
                        ? 'bg-slate-900 hover:bg-slate-800 text-white hover:shadow-lg active:scale-95' 
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Navigation size={16} />
                    {faculty.location_id ? 'Navigate Here' : 'Location Not Set'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setScheduleModalFaculty(faculty)}
                    className="w-full py-2.5 rounded-xl font-bold text-xs text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Calendar size={14} /> View Full Timetable
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && faculties.length === 0 && (
        <div className="text-center py-20 glass rounded-3xl border border-white/60 shadow-lg relative overflow-hidden">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-indigo-500/10 mb-6 shadow-sm border border-indigo-500/20">
            <Users size={36} className="text-indigo-500" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">No faculty members found</h3>
          <p className="text-slate-500 mt-2 font-medium max-w-md mx-auto text-sm">
            No classes or faculty match your search. Try searching for "Dr. Amit Kulkarni" or "Computer Engineering".
          </p>
        </div>
      )}

      {/* Full Timetable Modal */}
      <FacultyScheduleModal
        isOpen={scheduleModalFaculty !== null}
        onClose={() => setScheduleModalFaculty(null)}
        faculty={scheduleModalFaculty}
        token={token}
      />
    </div>
  );
}
