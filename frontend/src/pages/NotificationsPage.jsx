import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Bell, Plus, Trash2, CheckCircle2, Clock, Calendar, AlertCircle, 
  Paperclip, FileText, Image as ImageIcon, Download, ExternalLink,
  ShieldCheck, UserCheck, GraduationCap, Building2, Search, Filter,
  Check, Eye, Layers
} from 'lucide-react';
import { CreateNotificationModal } from '../components/CreateNotificationModal';

export function NotificationsPage() {
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'UNREAD' | 'READ'

  const isStudent = user?.role === 'STUDENT';
  const isFaculty = user?.role === 'FACULTY';
  const isManager = user?.role === 'MANAGER';

  const fetchNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:8000/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch notifications.');
      const data = await res.json();
      setNotifications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [token]);

  const showNotification = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleMarkAsRead = async (notifId) => {
    try {
      const res = await fetch(`http://localhost:8000/api/notifications/${notifId}/read`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to mark notification as read.');
      
      setNotifications(prev => prev.map(n => 
        n.id === notifId ? { ...n, is_read: true } : n
      ));
      showNotification('Marked as read.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteNotification = async (notifId, title) => {
    if (!window.confirm(`Delete notification "${title}"?`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/notifications/${notifId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to delete notification.');
      }
      setNotifications(prev => prev.filter(n => n.id !== notifId));
      showNotification('Notification deleted.');
    } catch (err) {
      alert(err.message);
    }
  };

  // Priority color styling
  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'URGENT':
        return (
          <span className="px-2.5 py-1 bg-red-100 text-red-700 text-[11px] font-black rounded-lg uppercase tracking-wide flex items-center gap-1 border border-red-200">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping"></span>
            Urgent
          </span>
        );
      case 'HIGH':
        return (
          <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-[11px] font-black rounded-lg uppercase tracking-wide border border-amber-200">
            High Priority
          </span>
        );
      case 'LOW':
        return (
          <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[11px] font-bold rounded-lg uppercase tracking-wide">
            Low
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-[11px] font-bold rounded-lg uppercase tracking-wide border border-blue-100">
            Normal
          </span>
        );
    }
  };

  const filteredNotifications = notifications.filter(n => {
    const matchesSearch = 
      n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (n.author_name && n.author_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (n.target_summary && n.target_summary.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesPriority = priorityFilter === 'ALL' || n.priority === priorityFilter;

    let matchesStatus = true;
    if (isStudent) {
      if (statusFilter === 'UNREAD') matchesStatus = !n.is_read;
      if (statusFilter === 'READ') matchesStatus = n.is_read;
    }

    return matchesSearch && matchesPriority && matchesStatus;
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-8 animate-slide-up pb-12">
      {/* Top Banner */}
      <div className="glass p-8 rounded-3xl border border-white/60 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-blue-400/20 via-indigo-400/15 to-purple-400/10 rounded-full blur-3xl -z-10"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200/60 rounded-full text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
              <Bell size={14} /> Notification Center
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Campus & Academic Notices
            </h1>
            <p className="text-slate-500 mt-1 font-medium">
              {isStudent && "Targeted announcements from your department, branch, divisions, and administration."}
              {isFaculty && "Publish and manage notifications targeted to your authorized academic divisions."}
              {isManager && "Create, broadcast, and manage institutional notifications across all departments."}
            </p>

            {/* Student Registered Group Badge */}
            {isStudent && (
              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/70 rounded-xl text-xs font-bold text-blue-900 shadow-xs">
                <GraduationCap size={15} className="text-blue-600" />
                <span>Enrolled Academic Group:</span>
                <span className="text-indigo-700 font-extrabold">
                  {user?.department_name
                    ? [user.department_name, user.branch_name, user.year, user.division_name]
                        .filter(Boolean)
                        .join(' > ')
                    : 'Not Assigned'}
                </span>
                {unreadCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-blue-600 text-white rounded-full text-[11px] font-black">
                    {unreadCount} New
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {(isFaculty || isManager) && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 font-bold transition-all text-sm"
              >
                <Plus size={18} /> Create Notification
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successMsg && (
        <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-4 rounded-2xl flex items-center gap-3 shadow-sm animate-fade-in text-sm font-semibold">
          <Check className="text-emerald-600" size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="bg-rose-50 text-rose-800 border border-rose-200 p-4 rounded-2xl flex items-center gap-3 shadow-sm text-sm font-semibold">
          <AlertCircle className="text-rose-600" size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Filters and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3.5 top-3 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search notices by title, message, author..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-700">
            <Filter size={14} className="text-slate-400" />
            <span>Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-transparent font-bold text-blue-600 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="NORMAL">Normal</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          {isStudent && (
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-700">
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent font-bold text-indigo-600 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All</option>
                <option value="UNREAD">Unread Only</option>
                <option value="READ">Read Only</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {loading && (
          <div className="text-center py-16 bg-white/70 rounded-3xl border border-slate-200">
            <Clock className="mx-auto text-blue-500 animate-spin mb-3" size={32} />
            <p className="text-sm font-bold text-slate-600">Loading notifications...</p>
          </div>
        )}

        {!loading && filteredNotifications.length === 0 && (
          <div className="text-center py-16 bg-white/70 rounded-3xl border border-slate-200 shadow-sm">
            <Bell className="mx-auto text-slate-300 mb-3" size={48} />
            <h3 className="text-lg font-bold text-slate-700">No Notifications Found</h3>
            <p className="text-slate-500 text-sm mt-1">
              {searchTerm ? 'Try adjusting your search criteria.' : 'You have no notices for your academic group at this time.'}
            </p>
          </div>
        )}

        {filteredNotifications.map((notif) => {
          const isAuthor = notif.author_id === user?.id;
          const canDelete = isManager || (isFaculty && isAuthor);
          const isRead = isStudent ? notif.is_read : true;

          return (
            <div
              key={notif.id}
              className={`glass rounded-3xl border shadow-md p-6 md:p-8 space-y-4 transition-all ${
                !isRead
                  ? 'border-blue-300/80 bg-gradient-to-r from-blue-50/40 via-white to-white shadow-blue-500/5'
                  : 'border-white/70 bg-white/80'
              }`}
            >
              {/* Notification Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {getPriorityBadge(notif.priority)}
                    
                    {/* Target Scope Badge */}
                    <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[11px] font-bold rounded-lg border border-indigo-100 flex items-center gap-1.5">
                      <Layers size={13} className="text-indigo-500" />
                      {notif.target_summary || 'Target: Academic'}
                    </span>

                    {/* Read / Unread Tag for Students */}
                    {isStudent && (
                      <span className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg ${
                        isRead 
                          ? 'bg-slate-100 text-slate-500' 
                          : 'bg-blue-600 text-white shadow-xs'
                      }`}>
                        {isRead ? 'Read' : 'New'}
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-black text-slate-900 tracking-tight">
                    {notif.title}
                  </h3>
                </div>

                {/* Header Action: Mark as Read or Delete */}
                <div className="flex items-center gap-2">
                  {isStudent && !isRead && (
                    <button
                      onClick={() => handleMarkAsRead(notif.id)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-all border border-blue-200 shadow-xs"
                    >
                      <CheckCircle2 size={15} /> Mark Read
                    </button>
                  )}

                  {canDelete && (
                    <button
                      onClick={() => handleDeleteNotification(notif.id, notif.title)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      title="Delete Notification"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Description Body */}
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed font-medium">
                {notif.description}
              </p>

              {/* Attachment Preview (if any) */}
              {notif.attachment_url && (
                <div className="pt-2">
                  <div className="inline-flex items-center gap-3 p-3 bg-slate-50 border border-slate-200/80 rounded-2xl hover:border-blue-300 transition-all max-w-full">
                    {notif.attachment_type === 'image' ? (
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">
                        <img 
                          src={`http://localhost:8000${notif.attachment_url}`} 
                          alt="Attachment" 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0">
                        <FileText size={20} />
                      </div>
                    )}

                    <div className="overflow-hidden pr-2">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {notif.attachment_name || 'Attached Document'}
                      </div>
                      <div className="text-[11px] text-slate-400 uppercase font-semibold">
                        {notif.attachment_type || 'File'}
                      </div>
                    </div>

                    <a
                      href={`http://localhost:8000${notif.attachment_url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors flex-shrink-0"
                      title="Open attachment"
                    >
                      <ExternalLink size={16} />
                    </a>
                  </div>
                </div>
              )}

              {/* Footer Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 text-xs text-slate-400 font-medium">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700">{notif.author_name}</span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px] font-bold uppercase">
                    {notif.author_role}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Clock size={13} />
                    <span>{new Date(notif.created_at).toLocaleDateString()} at {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  {notif.expires_at && (
                    <div className="flex items-center gap-1.5 text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md font-bold">
                      <Calendar size={13} />
                      <span>Expires: {new Date(notif.expires_at).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal for Creating Notification */}
      <CreateNotificationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          showNotification('Notification published successfully!');
          fetchNotifications();
        }}
      />
    </div>
  );
}
