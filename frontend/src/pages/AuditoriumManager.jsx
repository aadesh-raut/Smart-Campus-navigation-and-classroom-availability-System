import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from './Dashboards';
import { Sparkles, Calendar as CalendarIcon, Clock, Trash2, Plus, AlertCircle, CheckCircle, Database } from 'lucide-react';

export function AuditoriumManager() {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Form State
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('10:00');
  const [note, setNote] = useState('');
  const [eventName, setEventName] = useState('');
  const [status, setStatus] = useState('BOOKED');
  
  const { token } = useAuth();

  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  const loadSchedule = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`http://localhost:8000/api/auditorium/schedule?target_date=${date}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load schedule');
      const data = await response.json();
      setSchedule(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const handleAddBooking = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    const timeStart = startTime.length === 5 ? `${startTime}:00` : startTime;
    const timeEnd = endTime.length === 5 ? `${endTime}:00` : endTime;

    try {
      const response = await fetch('http://localhost:8000/api/auditorium/booking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          date,
          start_time: timeStart,
          end_time: timeEnd,
          note,
          event_name: eventName,
          status
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to add booking');
      }
      
      loadSchedule();
      setNote('');
      setEventName('');
      showSuccess('Booking added successfully!');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this booking?')) return;
    setError(null);
    try {
      const response = await fetch(`http://localhost:8000/api/auditorium/booking/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to delete booking');
      loadSchedule();
      showSuccess('Booking deleted successfully!');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkHoliday = async () => {
    setError(null);
    try {
      const response = await fetch(`http://localhost:8000/api/auditorium/holiday?target_date=${date}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to mark holiday');
      }
      loadSchedule();
      showSuccess('Day marked as holiday!');
    } catch (err) {
      setError(err.message);
    }
  };

  const isHoliday = schedule.some(s => s.status === 'HOLIDAY');

  return (
    <DashboardLayout title="Auditorium Management">
      <div className="max-w-6xl mx-auto space-y-8 animate-slide-up">
        {/* Header Config */}
        <div className="glass p-8 rounded-3xl shadow-xl border border-white/60 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl -z-10"></div>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Select Date</h2>
              <p className="text-slate-500 font-medium mt-1">Pick a date to manage schedule.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
              <div className="relative w-full sm:w-auto">
                <CalendarIcon size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500 pointer-events-none" />
                <input 
                  type="date" 
                  required
                  className="w-full pl-12 pr-4 py-4 border border-slate-200/80 rounded-2xl focus:ring-4 focus:ring-orange-500/20 focus:border-orange-500/50 bg-white/70 backdrop-blur-sm outline-none transition-all font-bold text-slate-700 shadow-sm"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <button 
                onClick={handleMarkHoliday}
                className="w-full sm:w-auto bg-purple-100 hover:bg-purple-200 text-purple-700 font-extrabold py-4 px-6 rounded-2xl text-sm transition-all shadow-sm border border-purple-200 hover:shadow-md transform hover:-translate-y-0.5 uppercase tracking-wider"
              >
                Mark Holiday
              </button>
            </div>
          </div>
          
          {error && <div className="bg-red-500/10 text-red-700 p-4 rounded-xl mt-6 border border-red-500/20 text-sm font-bold flex items-center gap-2"><AlertCircle size={18}/> {error}</div>}
          {success && <div className="bg-green-500/10 text-green-700 p-4 rounded-xl mt-6 border border-green-500/20 text-sm font-bold flex items-center gap-2"><CheckCircle size={18}/> {success}</div>}
        </div>

        {/* Add Booking Form */}
        {!isHoliday && (
          <div className="glass p-8 rounded-3xl shadow-xl border border-white/60 relative overflow-hidden">
            <h2 className="text-xl font-extrabold mb-6 text-slate-900 flex items-center gap-2">
              <Plus className="text-blue-600 bg-blue-100 rounded-lg p-1" size={28}/> Add Booking
            </h2>
            <form onSubmit={handleAddBooking} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-5 items-end">
                <div className="md:col-span-3">
                  <label className="block text-xs font-extrabold text-slate-500 mb-2 uppercase tracking-wider">Start (08:00)</label>
                  <div className="relative">
                    <Clock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="time" 
                      required
                      className="w-full pl-10 pr-3 py-3 bg-white/70 border border-slate-200/80 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 outline-none shadow-sm font-bold text-slate-700"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-extrabold text-slate-500 mb-2 uppercase tracking-wider">End (18:00)</label>
                  <div className="relative">
                    <Clock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="time" 
                      required
                      className="w-full pl-10 pr-3 py-3 bg-white/70 border border-slate-200/80 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 outline-none shadow-sm font-bold text-slate-700"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs font-extrabold text-slate-500 mb-2 uppercase tracking-wider">Event Name</label>
                  <input 
                    type="text" 
                    placeholder="Event Name (Required)"
                    required
                    className="w-full p-3 bg-white/70 border border-slate-200/80 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 outline-none shadow-sm font-bold text-slate-700 placeholder-slate-400"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-extrabold text-slate-500 mb-2 uppercase tracking-wider">Status</label>
                  <select 
                    className="w-full p-3 bg-white/70 border border-slate-200/80 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 outline-none shadow-sm font-bold text-slate-700"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="BOOKED">BOOKED</option>
                    <option value="UNAVAILABLE">UNAVAILABLE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
                <div className="md:col-span-10">
                  <label className="block text-xs font-extrabold text-slate-500 mb-2 uppercase tracking-wider">Event Description</label>
                  <textarea 
                    rows={2}
                    placeholder="Event description (Optional)"
                    className="w-full p-3 bg-white/70 border border-slate-200/80 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 outline-none shadow-sm font-semibold text-slate-700 placeholder-slate-400 resize-y"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
                <button 
                  type="submit" 
                  className="w-full md:col-span-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold py-3.5 px-4 rounded-xl transition-all shadow-lg shadow-blue-500/30 transform hover:-translate-y-0.5"
                >
                  ADD
                </button>
              </div>
            </form>
          </div>
        )}
        {/* Schedule View */}
        <div className="glass rounded-3xl shadow-xl border border-white/60 overflow-hidden relative mt-8">
          <div className="border-b border-slate-200/50 bg-slate-50/50 p-6 flex justify-between items-center">
            <h3 className="font-extrabold text-slate-800 tracking-wider uppercase text-sm">
              Schedule: <span className="text-orange-600">{date}</span>
            </h3>
          </div>
          
          <div className="p-0">
            {loading ? (
              <div className="p-12 text-center flex flex-col items-center">
                <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                <span className="text-slate-500 font-bold">Loading...</span>
              </div>
            ) : schedule.length > 0 ? (
              <ul className="divide-y divide-slate-100/50">
                {schedule.map(slot => (
                  <li key={slot.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-white/40 transition-colors">
                    <div>
                      <span className="font-extrabold text-slate-800 text-lg mr-4 font-mono tracking-tight">
                        {slot.start_time.substring(0, 5)} - {slot.end_time.substring(0, 5)}
                      </span>
                      <span className={`inline-block px-3 py-1 text-[10px] font-extrabold tracking-widest uppercase rounded-full border ${
                        slot.status === 'HOLIDAY' ? 'bg-purple-100/50 text-purple-800 border-purple-200 shadow-sm shadow-purple-500/10' :
                        slot.status === 'UNAVAILABLE' ? 'bg-orange-100/50 text-orange-800 border-orange-200 shadow-sm shadow-orange-500/10' :
                        'bg-red-500/10 text-red-700 border-red-500/20 shadow-sm shadow-red-500/10'
                      }`}>
                        {slot.status}
                      </span>
                      {slot.data_source === 'DEMO' && (
                        <span className="ml-2 inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                          <Database size={10} /> DATA SOURCE: DEMO
                        </span>
                      )}
                      {slot.event_name && <div className="text-md font-bold text-slate-800 mt-2">{slot.event_name}</div>}
                      {slot.note && <div className="text-sm font-medium text-slate-500 mt-1 flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-slate-300"></div>{slot.note}</div>}
                    </div>
                    <div className="mt-4 sm:mt-0">
                      <button 
                        onClick={() => handleDelete(slot.id)}
                        className="flex items-center gap-2 bg-slate-100 hover:bg-red-500/10 text-slate-500 hover:text-red-600 font-bold py-2.5 px-4 rounded-xl text-sm transition-all border border-transparent hover:border-red-500/20 shadow-sm hover:shadow-md"
                      >
                        <Trash2 size={16} /> DELETE
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-16 text-center flex flex-col items-center justify-center text-slate-500">
                <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle className="text-green-500" size={40} />
                </div>
                <span className="font-bold text-lg text-slate-800">No bookings</span>
                <span className="font-medium mt-1">Auditorium is FREE</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
