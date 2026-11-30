import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { DoorOpen, Clock, Calendar as CalendarIcon, MapPin, Sparkles, AlertCircle } from 'lucide-react';

export function ClassroomsPage() {
  const today = new Date().toISOString().split('T')[0];
  
  const getInitialTime = () => {
    const now = new Date();
    let hours = now.getHours();
    if (hours < 8) hours = 8;
    if (hours > 17) hours = 17;
    return `${hours.toString().padStart(2, '0')}:00`;
  };

  const [date, setDate] = useState(today);
  const [time, setTime] = useState(getInitialTime());
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { token } = useAuth();
  const navigate = useNavigate();

  const handleCheckAvailability = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    
    const timeFormatted = time.length === 5 ? `${time}:00` : time;
    
    try {
      const response = await fetch(`http://localhost:8000/api/classrooms/availability?target_date=${date}&target_time=${timeFormatted}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to check availability');
      }
      
      const data = await response.json();
      setClassrooms(data);
    } catch (err) {
      setError(err.message);
      setClassrooms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleCheckAvailability();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const freeRooms = classrooms.filter(r => r.status === 'FREE');
  const occupiedRooms = classrooms.filter(r => r.status === 'OCCUPIED');

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-slide-up">
      {/* Header Config */}
      <div className="glass p-8 md:p-12 rounded-3xl shadow-xl border border-white/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl -z-10"></div>
        
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 rounded-full text-emerald-700 text-xs font-bold tracking-wider uppercase mb-4 border border-emerald-500/20">
          <Sparkles size={14} /> Space Management
        </div>
        
        <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-3">Classrooms & Labs</h1>
        <p className="text-slate-500 font-medium text-lg mb-8 max-w-2xl">Find available spaces for self-study or impromptu meetings based on the live academic timetable.</p>
        
        <form onSubmit={handleCheckAvailability} className="flex flex-col md:flex-row gap-5 items-end relative z-10 bg-white/40 p-6 rounded-3xl border border-white/60 shadow-sm">
          <div className="flex-1 w-full relative">
            <label className="block text-xs font-extrabold text-slate-600 mb-2 uppercase tracking-wider pl-1">Target Date</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-emerald-500">
                <CalendarIcon size={20} />
              </div>
              <input 
                type="date" 
                required
                className="w-full pl-12 pr-4 py-4 border border-slate-200/80 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500/50 bg-white/70 backdrop-blur-sm outline-none transition-all font-bold text-slate-700 shadow-sm"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 w-full relative">
            <label className="block text-xs font-extrabold text-slate-600 mb-2 uppercase tracking-wider pl-1">Time (08:00 - 18:00)</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-emerald-500">
                <Clock size={20} />
              </div>
              <input 
                type="time" 
                required
                min="08:00"
                max="18:00"
                className="w-full pl-12 pr-4 py-4 border border-slate-200/80 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500/50 bg-white/70 backdrop-blur-sm outline-none transition-all font-bold text-slate-700 shadow-sm"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
          <button 
            type="submit" 
            className="w-full md:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold py-4 px-10 rounded-2xl transition-all shadow-lg shadow-emerald-500/30 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed h-[58px] flex items-center justify-center whitespace-nowrap transform hover:-translate-y-0.5"
            disabled={loading}
          >
            {loading ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Check Availability'}
          </button>
        </form>
        {error && <div className="mt-6 bg-red-500/10 text-red-700 p-5 rounded-2xl border border-red-500/20 text-sm font-bold flex items-center gap-2"><AlertCircle size={18}/> {error}</div>}
      </div>

      {!error && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* FREE ROOMS */}
          <div className="space-y-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-4">
              <h2 className="text-2xl font-extrabold text-slate-900 flex items-center tracking-tight">
                <span className="w-3 h-3 rounded-full bg-emerald-500 mr-3 shadow-[0_0_10px_rgba(16,185,129,0.6)]"></span>
                Available Rooms
              </h2>
              <span className="bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-full text-sm">
                {freeRooms.length}
              </span>
            </div>
            
            {freeRooms.length > 0 ? (
              <div className="space-y-4">
                {freeRooms.map((room, index) => (
                  <div key={room.id} className="glass p-6 rounded-2xl border border-white/60 shadow-md hover:shadow-xl hover:border-emerald-300 transition-all duration-300 flex justify-between items-center group hover:-translate-y-1 animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                    <div>
                      <h3 className="font-extrabold text-2xl text-slate-900 flex items-center tracking-tight mb-2">
                        <DoorOpen size={24} className="mr-3 text-emerald-500" />
                        {room.room}
                      </h3>
                      <p className="text-xs font-bold text-emerald-700 bg-emerald-500/10 border border-emerald-500/20 inline-block px-3 py-1 rounded-full uppercase tracking-wider">Ready to use</p>
                    </div>
                    <button 
                      onClick={() => navigate('/student/navigation', { state: { destinationId: room.location_id } })}
                      className="opacity-0 group-hover:opacity-100 transition-all duration-300 bg-slate-900 hover:bg-slate-800 text-white text-sm font-extrabold px-5 py-3 rounded-xl flex items-center shadow-lg transform hover:scale-105"
                    >
                      <MapPin size={18} className="mr-2" /> Route
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass border border-slate-200/60 rounded-3xl p-12 text-center text-slate-500 shadow-sm flex flex-col items-center">
                {loading ? (
                  <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <DoorOpen size={32} className="text-slate-400" />
                    </div>
                    <p className="font-bold text-lg">No available rooms found for this time.</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* OCCUPIED ROOMS */}
          <div className="space-y-6 animate-fade-in" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-4">
              <h2 className="text-2xl font-extrabold text-slate-900 flex items-center tracking-tight">
                <span className="w-3 h-3 rounded-full bg-red-500 mr-3 shadow-[0_0_10px_rgba(239,68,68,0.6)]"></span>
                Occupied Rooms
              </h2>
              <span className="bg-red-100 text-red-800 font-bold px-3 py-1 rounded-full text-sm">
                {occupiedRooms.length}
              </span>
            </div>
            
            {occupiedRooms.length > 0 ? (
              <div className="space-y-4">
                {occupiedRooms.map((room, index) => (
                  <div key={room.id} className="bg-white/40 backdrop-blur-sm p-6 rounded-2xl border border-slate-200/60 shadow-sm opacity-90 transition-all duration-300 hover:opacity-100 animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="font-extrabold text-xl text-slate-700 line-through decoration-red-400 decoration-2 tracking-tight flex items-center">
                        <DoorOpen size={20} className="mr-2 text-slate-400" />
                        {room.room}
                      </h3>
                      <span className="text-[10px] font-extrabold text-red-700 bg-red-500/10 border border-red-500/20 px-3 py-1 rounded-full uppercase tracking-widest">IN USE</span>
                    </div>
                    <div className="text-sm text-slate-600 bg-white/60 p-4 rounded-xl border border-slate-200/50 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-500 uppercase tracking-wider text-xs">Course</span>
                        <span className="font-semibold text-slate-800">{room.course_name}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-500 uppercase tracking-wider text-xs">Faculty</span>
                        <span className="font-semibold text-slate-800">{room.faculty_name}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 mt-2 border-t border-slate-200/60">
                        <span className="font-bold text-slate-500 uppercase tracking-wider text-xs">Status</span>
                        <span className="text-indigo-700 font-bold bg-indigo-500/10 px-3 py-1 rounded-lg text-xs uppercase tracking-wider">Until {room.end_time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass border border-slate-200/60 rounded-3xl p-12 text-center text-slate-500 shadow-sm flex flex-col items-center">
                {loading ? (
                  <div className="w-10 h-10 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                      <Sparkles size={32} className="text-green-500" />
                    </div>
                    <p className="font-bold text-lg text-slate-800">All rooms are free!</p>
                  </>
                )}
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
