import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, Clock, MapPin, Plus, Trash2, 
  FileText, Image as ImageIcon, ExternalLink, X, UploadCloud, 
  AlertCircle, CheckCircle2, RefreshCw, Eye, Sparkles, Filter
} from 'lucide-react';

const API_BASE = 'http://localhost:8000';

export function CampusEventsBox({ mode = 'view', token }) {
  const isManager = mode === 'manager';
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  
  // Modal State for Manager Create
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  
  // Form fields
  const todayStr = new Date().toISOString().split('T')[0];
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [venue, setVenue] = useState('Sharad Arena (Auditorium)');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [formError, setFormError] = useState(null);

  // Lightbox / Document preview state
  const [previewImage, setPreviewImage] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_BASE}/api/events`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to load campus events');
      const data = await res.json();
      setEvents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [token]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setFilePreview(null);
      }
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Please enter an event name.');
      return;
    }
    if (!eventDate) {
      setFormError('Please select an event date.');
      return;
    }
    if (startTime >= endTime) {
      setFormError('End time must be later than start time.');
      return;
    }

    try {
      setCreating(true);
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('event_date', eventDate);
      formData.append('start_time', startTime);
      formData.append('end_time', endTime);
      formData.append('venue', venue.trim() || 'Main Campus');
      
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const res = await fetch(`${API_BASE}/api/manager/events`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.detail || 'Failed to create event');
      }

      setSuccessMsg(`Event "${title}" has been successfully created.`);
      setTimeout(() => setSuccessMsg(null), 4000);
      
      // Reset form & close
      setTitle('');
      setDescription('');
      setEventDate(todayStr);
      setStartTime('10:00');
      setEndTime('12:00');
      setVenue('Sharad Arena (Auditorium)');
      setSelectedFile(null);
      setFilePreview(null);
      setIsModalOpen(false);

      // Refresh list
      fetchEvents();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Are you sure you want to delete event "${eventTitle}"?`)) {
      return;
    }

    try {
      setDeletingId(eventId);
      const res = await fetch(`${API_BASE}/api/manager/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Failed to delete event');
      }
      setSuccessMsg(`Event "${eventTitle}" deleted.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      setEvents(prev => prev.filter(ev => ev.id !== eventId));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Helper formatting for 12-hour time display
  const formatTime12 = (timeStr) => {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 || 12;
    return `${displayH}:${m.toString().padStart(2, '0')} ${ampm}`;
  };

  // Helper formatting for readable date
  const formatDateNice = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-').map(Number);
      const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
      return dateObj.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (e) {
      return dateStr;
    }
  };

  const isImageFile = (url) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    return lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png') || lower.endsWith('.webp') || lower.endsWith('.gif');
  };

  const filteredEvents = events.filter(ev => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      ev.title?.toLowerCase().includes(q) ||
      ev.venue?.toLowerCase().includes(q) ||
      ev.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header section of Event Box */}
      <div className="glass p-6 md:p-8 rounded-3xl border border-white/60 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-purple-400/10 via-indigo-400/10 to-transparent rounded-full blur-3xl -z-10"></div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {isManager ? 'Campus Events Management' : 'Upcoming Campus Events'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">
                  {events.length} {events.length === 1 ? 'Event' : 'Events'}
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-0.5">
                {isManager 
                  ? 'Publish campus announcements, symposiums, and hackathons with posters and documents.'
                  : 'Official announcements, symposiums, cultural activities, and student workshops.'
                }
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick search input */}
            <input 
              type="text" 
              placeholder="Search events..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-4 py-2 text-sm bg-white/70 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/30 text-slate-700 w-44 md:w-56"
            />

            {isManager && (
              <button
                onClick={() => {
                  setFormError(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm rounded-xl shadow-md shadow-purple-500/20 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus size={18} />
                <span>Add Event</span>
              </button>
            )}

            <button
              onClick={fetchEvents}
              disabled={loading}
              title="Refresh events"
              className="p-2.5 text-slate-500 hover:text-slate-800 bg-white/60 hover:bg-white rounded-xl border border-slate-200 transition-all cursor-pointer"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin text-purple-600' : ''} />
            </button>
          </div>
        </div>

        {/* Success / Error notification alerts */}
        {successMsg && (
          <div className="mb-6 p-4 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-200 flex items-center gap-3 animate-fade-in shadow-sm">
            <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
            <span className="font-semibold text-sm">{successMsg}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl border border-red-200 flex items-center gap-3 animate-fade-in shadow-sm">
            <AlertCircle size={20} className="text-red-600 shrink-0" />
            <span className="font-medium text-sm">{error}</span>
          </div>
        )}

        {/* Events Grid */}
        {loading && events.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400">
            <RefreshCw className="animate-spin text-purple-600 mb-3" size={32} />
            <p className="text-sm font-medium">Loading campus events...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-12 px-4 bg-white/40 rounded-2xl border border-dashed border-slate-200">
            <div className="w-14 h-14 bg-purple-50 text-purple-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <CalendarIcon size={28} />
            </div>
            <h3 className="text-slate-800 font-bold text-base">No events found</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
              {searchQuery ? 'No campus events match your search query.' : 'There are currently no scheduled events.'}
            </p>
            {isManager && !searchQuery && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-purple-700 transition-all cursor-pointer"
              >
                <Plus size={15} /> Create the First Event
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => {
              const hasPoster = Boolean(ev.poster_url);
              const isImg = isImageFile(ev.poster_url);
              const fullMediaUrl = hasPoster ? (ev.poster_url.startsWith('http') ? ev.poster_url : `${API_BASE}${ev.poster_url}`) : null;

              return (
                <div 
                  key={ev.id} 
                  className="bg-white/80 backdrop-blur-md rounded-2xl border border-white/80 shadow-md hover:shadow-xl hover:border-purple-200 transition-all duration-300 flex flex-col overflow-hidden group relative"
                >
                  {/* Poster / Banner Header */}
                  <div className="relative h-44 bg-gradient-to-tr from-slate-900 via-indigo-950 to-purple-900 overflow-hidden flex items-center justify-center">
                    {hasPoster && isImg ? (
                      <>
                        <img 
                          src={fullMediaUrl} 
                          alt={ev.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                        <button
                          onClick={() => setPreviewImage(fullMediaUrl)}
                          className="absolute bottom-2.5 right-2.5 bg-slate-900/70 hover:bg-slate-900 text-white p-1.5 rounded-lg backdrop-blur-sm transition-all cursor-pointer"
                          title="View High-Res Poster"
                        >
                          <Eye size={16} />
                        </button>
                      </>
                    ) : hasPoster && !isImg ? (
                      <div className="flex flex-col items-center justify-center p-4 text-white text-center">
                        <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-purple-300 mb-2">
                          <FileText size={26} />
                        </div>
                        <span className="text-xs font-semibold max-w-[200px] truncate text-slate-200">
                          {ev.document_name || 'Document Attached'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center p-4 text-white text-center">
                        <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-indigo-300 mb-2 group-hover:scale-110 transition-transform">
                          <CalendarIcon size={26} />
                        </div>
                        <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest">
                          Campus Event
                        </span>
                      </div>
                    )}

                    {/* Date Pill overlay */}
                    <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-xl shadow-md border border-white text-slate-900 flex items-center gap-1.5 text-xs font-extrabold">
                      <CalendarIcon size={13} className="text-purple-600" />
                      <span>{formatDateNice(ev.event_date)}</span>
                    </div>

                    {isManager && (
                      <button
                        onClick={() => handleDeleteEvent(ev.id, ev.title)}
                        disabled={deletingId === ev.id}
                        className="absolute top-3 right-3 bg-red-600/90 hover:bg-red-600 text-white p-2 rounded-xl backdrop-blur-md shadow-md transition-all cursor-pointer disabled:opacity-50"
                        title="Delete Event"
                      >
                        {deletingId === ev.id ? (
                          <RefreshCw size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Event Details */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <h3 className="font-extrabold text-slate-900 text-lg leading-snug line-clamp-2">
                        {ev.title}
                      </h3>

                      {/* Time & Venue meta */}
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                          <Clock size={13} />
                          {formatTime12(ev.start_time)} – {formatTime12(ev.end_time)}
                        </span>
                        
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                          <MapPin size={13} className="text-purple-600 shrink-0" />
                          <span className="truncate max-w-[150px]">{ev.venue || 'Main Campus'}</span>
                        </span>
                      </div>

                      {/* Description */}
                      {ev.description && (
                        <p className="text-slate-600 text-xs leading-relaxed line-clamp-3 font-normal pt-1">
                          {ev.description}
                        </p>
                      )}
                    </div>

                    {/* Bottom Document / Poster Action button */}
                    {hasPoster ? (
                      <div className="pt-2 border-t border-slate-100">
                        <a
                          href={fullMediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors cursor-pointer"
                        >
                          {isImg ? <ImageIcon size={14} /> : <FileText size={14} />}
                          <span>{isImg ? 'View Full Poster' : (ev.document_name ? `Download ${ev.document_name}` : 'View Attached Document')}</span>
                          <ExternalLink size={12} className="opacity-70" />
                        </a>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                        <span>Organized by {ev.created_by || 'Campus Administration'}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manager Add Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 md:p-8 animate-slide-up relative my-8">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600">
                  <CalendarIcon size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900">Add New Campus Event</h3>
                  <p className="text-xs text-slate-500">Configure date, timing, and upload document/poster</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3.5 bg-red-50 text-red-700 rounded-xl border border-red-200 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateEvent} className="space-y-4">
              {/* Event Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Event Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual Tech Symposium & Hackathon 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 text-slate-900 font-medium"
                />
              </div>

              {/* Event Date (Calendar Picker) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Event Date (Calendar) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 text-slate-900 font-semibold"
                  />
                </div>
              </div>

              {/* Start Time & End Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Start Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 text-slate-900 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    End Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 text-slate-900 font-semibold"
                  />
                </div>
              </div>

              {/* Venue */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Venue / Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sharad Arena (Auditorium), New Seminar Hall"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 text-slate-900 font-medium"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide event overview, registration details, eligibility, or guidelines..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 text-slate-900 font-normal resize-none"
                />
              </div>

              {/* Document / Poster Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Upload Poster or Document (PDF / Image)
                </label>
                <div className="border-2 border-dashed border-slate-200 hover:border-purple-300 rounded-2xl p-4 text-center transition-colors bg-slate-50/50">
                  {filePreview ? (
                    <div className="relative inline-block">
                      <img 
                        src={filePreview} 
                        alt="Poster preview" 
                        className="max-h-36 rounded-xl object-contain mx-auto shadow-sm border border-slate-200" 
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setFilePreview(null);
                        }}
                        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 shadow-md hover:bg-red-700"
                        title="Remove poster"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : selectedFile ? (
                    <div className="flex items-center justify-between p-3 bg-purple-50 text-purple-900 rounded-xl border border-purple-200">
                      <div className="flex items-center gap-2 truncate">
                        <FileText size={20} className="text-purple-600 shrink-0" />
                        <span className="text-xs font-bold truncate">{selectedFile.name}</span>
                        <span className="text-[10px] text-purple-500">({(selectedFile.size / 1024).toFixed(0)} KB)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <UploadCloud size={30} className="mx-auto text-purple-500 mb-2" />
                      <span className="text-xs font-bold text-purple-700 hover:text-purple-800">
                        Click to select image or document
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        PNG, JPG, WEBP, PDF, DOC up to 10MB
                      </p>
                      <input
                        type="file"
                        accept="image/*,application/pdf,.doc,.docx"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm shadow-md shadow-purple-500/20 disabled:opacity-60 cursor-pointer"
                >
                  {creating ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      <span>Publish Event</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {previewImage && (
        <div 
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl">
            <button 
              onClick={() => setPreviewImage(null)}
              className="absolute top-3 right-3 bg-slate-900/80 hover:bg-slate-900 text-white p-2 rounded-xl backdrop-blur-sm cursor-pointer"
            >
              <X size={20} />
            </button>
            <img 
              src={previewImage} 
              alt="High-res poster" 
              className="max-h-[85vh] w-auto rounded-2xl shadow-2xl object-contain mx-auto" 
            />
          </div>
        </div>
      )}
    </div>
  );
}
