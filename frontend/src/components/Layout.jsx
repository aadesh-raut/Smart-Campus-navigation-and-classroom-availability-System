import { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, Map, Users, DoorOpen, CalendarDays, LayoutDashboard, LogOut, Sparkles, Bell, Building2, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const rolePrefix = user?.role ? `/${user.role.toLowerCase()}` : '';

  const studentLinks = [
    { name: 'Dashboard', path: `${rolePrefix}`, icon: LayoutDashboard },
    { name: 'Notifications', path: `${rolePrefix}/notifications`, icon: Bell },
    { name: 'Navigation', path: `${rolePrefix}/navigation`, icon: Map },
    { name: 'Find Faculty', path: `${rolePrefix}/faculty-search`, icon: Users },
    { name: 'Classrooms', path: `${rolePrefix}/classrooms`, icon: DoorOpen },
    { name: 'Auditorium', path: `${rolePrefix}/auditorium`, icon: CalendarDays },
    { name: 'Campus Events', path: `${rolePrefix}/events`, icon: Sparkles },
  ];

  const facultyLinks = [
    { name: 'Dashboard', path: `${rolePrefix}`, icon: LayoutDashboard },
    { name: 'Notifications', path: `${rolePrefix}/notifications`, icon: Bell },
    { name: 'Navigation', path: `${rolePrefix}/navigation`, icon: Map },
    { name: 'Find Faculty', path: `${rolePrefix}/faculty-search`, icon: Users },
    { name: 'Auditorium', path: `${rolePrefix}/auditorium`, icon: CalendarDays },
    { name: 'Campus Events', path: `${rolePrefix}/events`, icon: Sparkles },
  ];

  const managerLinks = [
    { name: 'Dashboard', path: `${rolePrefix}`, icon: LayoutDashboard },
    { name: 'Academic Structure', path: `${rolePrefix}/academic-structure`, icon: Building2 },
    { name: 'Notifications', path: `${rolePrefix}/notifications`, icon: Bell },
    { name: 'Map Editor', path: `${rolePrefix}/map-editor`, icon: Map },
    { name: 'User Roles', path: `${rolePrefix}/users`, icon: Users },
    { name: 'Manage Auditorium', path: `${rolePrefix}/auditorium`, icon: CalendarDays },
    { name: 'Campus Events', path: `${rolePrefix}/events`, icon: Sparkles },
  ];

  let links = [];
  if (user?.role === 'STUDENT') links = studentLinks;
  else if (user?.role === 'FACULTY') links = facultyLinks;
  else if (user?.role === 'MANAGER') links = managerLinks;

  const closeSidebar = () => setSidebarOpen(false);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === rolePrefix || path === rolePrefix + '/') return 'Dashboard';
    const lastPart = path.split('/').pop();
    return lastPart.charAt(0).toUpperCase() + lastPart.slice(1).replace('-', ' ');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans text-slate-900 overflow-hidden relative">
      {/* Decorative Background */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-400/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-400/10 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between bg-white/80 backdrop-blur-md border-b border-slate-200/50 p-4 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white">
            <Sparkles size={16} />
          </div>
          <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-blue-900 to-indigo-700 bg-clip-text text-transparent">
            SMART CAMPUS
          </h1>
        </div>
        <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors">
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-30 md:hidden animate-fade-in" 
          onClick={closeSidebar}
        ></div>
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
        ${isDesktopSidebarOpen ? 'md:relative md:translate-x-0' : 'md:fixed md:-translate-x-full'}
        z-30 w-72 bg-white/80 backdrop-blur-xl border-r border-slate-200/50 shadow-2xl md:shadow-none 
        transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col h-full`}>
        
        {/* Brand */}
        <div className="hidden md:flex items-center justify-between px-6 h-20 border-b border-slate-200/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
              <Sparkles size={20} />
            </div>
            <h1 className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
              Smart Campus
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setDesktopSidebarOpen(false)}
            title="Close sidebar"
            aria-label="Close sidebar"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <PanelLeftClose size={19} />
          </button>
        </div>

        {/* User Profile */}
        <div className="p-6">
          <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 rounded-2xl border border-slate-200/60 shadow-sm flex items-center space-x-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-100 to-indigo-100 border-2 border-white text-blue-700 flex items-center justify-center font-bold text-lg shadow-sm">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-bold text-slate-800">{user?.username}</p>
              <p className="text-[11px] font-bold tracking-wider text-blue-600 bg-blue-100/50 px-2 py-0.5 rounded-md inline-block mt-1 uppercase">
                {user?.role}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 pb-6 space-y-1.5 overflow-y-auto">
          <div className="px-4 text-xs font-bold tracking-wider text-slate-400 mb-2 mt-2 uppercase">Menu</div>
          {links.map((link) => (
            <NavLink
              key={link.name}
              to={link.path}
              end={link.path === rolePrefix}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center px-4 py-3.5 text-sm font-semibold rounded-xl transition-all duration-200 group ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 shadow-sm shadow-blue-100/50'
                    : 'text-slate-500 hover:bg-slate-100/80 hover:text-slate-800'
                }`
              }
            >
              <link.icon className={`w-5 h-5 mr-3 transition-colors ${
                location.pathname === link.path || (link.path === rolePrefix && location.pathname === rolePrefix + '/')
                  ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
              }`} />
              {link.name}
            </NavLink>
          ))}
        </nav>

        {/* Footer Logout */}
        <div className="p-4 border-t border-slate-200/50">
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-3.5 text-sm font-semibold text-red-600 rounded-xl hover:bg-red-50 hover:shadow-sm transition-all duration-200 group"
          >
            <LogOut className="w-5 h-5 mr-3 text-red-400 group-hover:text-red-600 transition-colors" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <div className="hidden md:flex h-20 bg-white/40 backdrop-blur-md border-b border-slate-200/40 items-center justify-between px-10">
          <div className="flex items-center gap-3">
            {!isDesktopSidebarOpen && (
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
                className="p-2 rounded-xl bg-white/80 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 shadow-sm transition-colors cursor-pointer"
              >
                <PanelLeftOpen size={19} />
              </button>
            )}
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
              {getPageTitle()}
            </h2>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm font-medium text-slate-500 bg-white/60 px-4 py-2 rounded-full border border-slate-200/60 shadow-sm">
              Academic Year 2026
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 md:p-10 animate-fade-in relative">
          <div className="max-w-7xl mx-auto h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
