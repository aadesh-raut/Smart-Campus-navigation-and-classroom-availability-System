import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldAlert,
  GraduationCap,
  Check,
  RefreshCw,
  AlertTriangle,
  Users,
  UserPlus,
  Trash2,
  X,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ACADEMIC_YEARS = ['FY', 'SY', 'TY', 'Last Year'];

const ROLE_PERMISSIONS = {
  STUDENT: {
    label: 'Student',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
    cardClass: 'bg-slate-50/80 border-slate-200',
    description: 'Standard campus access for students.',
    access: [
      'Student Dashboard & Campus Navigation',
      'Faculty Location & Status Finder',
      'Classroom Availability Checker',
      'Auditorium Schedule (View Only)',
    ],
  },
  FACULTY: {
    label: 'Faculty',
    badgeClass: 'bg-blue-100 text-blue-700 border border-blue-200',
    cardClass: 'bg-blue-50/70 border-blue-200',
    description: 'Academic staff access with live status & timetable controls.',
    access: [
      'Faculty Dashboard & Campus Navigation',
      'Update Live Status & Campus Location',
      'Manage Personal Academic Timetable',
      'Auto-provisioned Faculty Profile',
    ],
  },
  MANAGER: {
    label: 'Manager',
    badgeClass: 'bg-purple-100 text-purple-700 border border-purple-200',
    cardClass: 'bg-purple-50/70 border-purple-200',
    description: 'Full administrative & role-based access control.',
    access: [
      'Manager Dashboard & Campus Map Editor',
      'User Creation, Role Assignment & Removal',
      'Auditorium Booking & Holiday Management',
      'System-wide Infrastructure Controls',
    ],
  },
};

export function UserRoles() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Add User modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [modalError, setModalError] = useState(null);
  const [academicStructure, setAcademicStructure] = useState([]);
  const [newUser, setNewUser] = useState({
    username: '',
    full_name: '',
    email: '',
    password: '',
    role: 'STUDENT',
    department_id: '',
    branch_id: '',
    division_id: '',
    year: '',
  });

  useEffect(() => {
    fetchUsers();
    fetchAcademicStructure();
  }, []);

  const fetchAcademicStructure = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/academic/structure');
      if (response.ok) {
        const data = await response.json();
        setAcademicStructure(Array.isArray(data) ? data : []);
      }
    } catch {
      // Non-fatal: modal still renders without academic presets
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/api/manager/users', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch users');
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setCreating(true);
      setError(null);
      setModalError(null);
      setSuccessMsg('');
      const token = localStorage.getItem('token');
      const isStudent = newUser.role === 'STUDENT';
      const response = await fetch('http://localhost:8000/api/manager/users', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: newUser.username,
          full_name: newUser.full_name || null,
          email: newUser.email || null,
          password: newUser.password,
          role: newUser.role,
          department_id: isStudent && newUser.department_id ? parseInt(newUser.department_id, 10) : null,
          branch_id: isStudent && newUser.branch_id ? parseInt(newUser.branch_id, 10) : null,
          division_id: isStudent && newUser.division_id ? parseInt(newUser.division_id, 10) : null,
          year: isStudent && newUser.year ? newUser.year : null,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || 'Failed to create user');
      }

      setUsers((prev) => [
        ...prev,
        {
          id: result.id,
          username: result.username,
          email: result.email,
          role: result.role,
          department_id: result.department_id,
          department_name: result.department_name,
          branch_id: result.branch_id,
          branch_name: result.branch_name,
          division_id: result.division_id,
          division_name: result.division_name,
          year: result.year,
        },
      ]);
      const classSummary =
        result.role === 'STUDENT' && result.branch_name
          ? ` (${[result.branch_name, result.year, result.division_name].filter(Boolean).join(' - ')})`
          : '';
      setSuccessMsg(
        `User "${result.username}" created with ${result.role} role-based access${classSummary}.`
      );
      setNewUser({
        username: '',
        full_name: '',
        email: '',
        password: '',
        role: 'STUDENT',
        department_id: '',
        branch_id: '',
        division_id: '',
        year: '',
      });
      setShowAddModal(false);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      setUpdatingId(userId);
      setError(null);
      setSuccessMsg('');
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:8000/api/manager/users/${userId}/role`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ role: newRole }),
        }
      );

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || 'Failed to update role');
      }

      setSuccessMsg(
        `Successfully updated role to ${newRole} — role-based access applied.`
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Delete user "${user.username}"? This cannot be undone.`)) {
      return;
    }
    try {
      setDeletingId(user.id);
      setError(null);
      setSuccessMsg('');
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:8000/api/manager/users/${user.id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || 'Failed to delete user');
      }
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setSuccessMsg(result.message || `Deleted user "${user.username}".`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const selectedRoleInfo = ROLE_PERMISSIONS[newUser.role];

  const departmentsWithBranches = academicStructure.filter(
    (dept) => dept.branches && dept.branches.length > 0
  );
  const allBranches = departmentsWithBranches.flatMap((dept) =>
    dept.branches.map((branch) => ({
      ...branch,
      department_name: dept.name,
      department_code: dept.code,
    }))
  );
  const selectedBranch = allBranches.find(
    (b) => String(b.id) === String(newUser.branch_id)
  );
  const availableDivisions = selectedBranch?.divisions || [];
  const selectedDivision = availableDivisions.find(
    (d) => String(d.id) === String(newUser.division_id)
  );

  const students = users.filter((u) => u.role === 'STUDENT');
  const teachers = users.filter((u) => u.role === 'FACULTY');
  const managers = users.filter((u) => u.role === 'MANAGER');

  const renderUserActions = (user) => {
    const isSelf = currentUser?.username === user.username;
    return (
      <div className="inline-flex items-center gap-1.5">
        <select
          className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg focus:ring-purple-500 focus:border-purple-500 block px-2 py-1.5 disabled:opacity-50"
          value={user.role}
          onChange={(e) => handleRoleChange(user.id, e.target.value)}
          disabled={updatingId === user.id || isSelf}
          title={isSelf ? 'You cannot change your own role' : 'Assign role'}
        >
          <option value="STUDENT">Student</option>
          <option value="FACULTY">Faculty</option>
          <option value="MANAGER">Manager</option>
        </select>
        {updatingId === user.id && (
          <RefreshCw size={15} className="animate-spin text-purple-500" />
        )}
        <button
          onClick={() => handleDeleteUser(user)}
          disabled={deletingId === user.id || isSelf}
          title={isSelf ? 'You cannot delete your own account' : `Delete ${user.username}`}
          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          <Trash2 size={16} />
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-slide-up p-1 sm:p-2">
      <div className="glass p-5 sm:p-6 rounded-3xl shadow-xl border border-white/60">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600">
              <Users size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">
                User Roles & Access Control
              </h1>
              <p className="text-slate-500 font-medium mt-1">
                Add users, assign roles, and manage role-based access across the campus system.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setError(null);
              setModalError(null);
              fetchAcademicStructure();
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-md shadow-purple-200 transition-all cursor-pointer"
          >
            <UserPlus size={18} />
            Add User
          </button>
        </div>

        {/* Role-Based Access Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {Object.entries(ROLE_PERMISSIONS).map(([roleKey, info]) => (
            <div
              key={roleKey}
              className={`p-4 rounded-2xl border ${info.cardClass}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${info.badgeClass}`}
                >
                  {roleKey === 'MANAGER' && <ShieldAlert size={13} />}
                  {roleKey === 'FACULTY' && <Shield size={13} />}
                  {roleKey === 'STUDENT' && <GraduationCap size={13} />}
                  {info.label}
                </span>
                <Lock size={14} className="text-slate-400" />
              </div>
              <p className="text-xs text-slate-600 font-medium mb-2">
                {info.description}
              </p>
              <ul className="space-y-1">
                {info.access.map((item) => (
                  <li
                    key={item}
                    className="text-xs text-slate-700 flex items-start gap-1.5"
                  >
                    <Check size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-200 flex items-center gap-3">
            <AlertTriangle size={20} />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-xl border border-green-200 flex items-center gap-3">
            <Check size={20} />
            <span className="font-medium">{successMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center p-12">
            <RefreshCw className="animate-spin text-purple-500" size={32} />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Segregated Side-by-Side Columns: Students & Teachers */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
              {/* Column 1: Students */}
              <div className="rounded-2xl border border-slate-200 bg-white/70 shadow-sm overflow-hidden">
                <div className="px-4 py-3.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-slate-200/80 text-slate-700 flex items-center justify-center">
                      <GraduationCap size={17} />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">Students</h2>
                      <p className="text-xs text-slate-500">Enrolled branch, year &amp; division</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-200/70 text-slate-700 text-xs font-extrabold">
                    {students.length}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/60 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      <tr>
                        <th className="px-3.5 py-2.5 w-14">ID</th>
                        <th className="px-3.5 py-2.5">Student &amp; Class</th>
                        <th className="px-3.5 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                            No students registered.
                          </td>
                        </tr>
                      ) : (
                        students.map((user, idx) => (
                          <tr key={user.id} className="hover:bg-white/90 transition-colors">
                            <td className="px-3.5 py-3 align-middle">
                              <span className="inline-flex items-center px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-xs font-extrabold border border-slate-200">
                                S{idx + 1}
                              </span>
                            </td>
                            <td className="px-3.5 py-3 align-middle">
                              <div className="font-bold text-slate-900 text-sm">{user.username}</div>
                              <div className="text-xs text-slate-500 break-all">
                                {user.email || <span className="italic text-slate-400">Not set</span>}
                              </div>
                              <div className="mt-1">
                                {user.branch_name || user.division_name || user.year ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-bold">
                                    {[user.branch_name, user.year, user.division_name]
                                      .filter(Boolean)
                                      .join(' • ')}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic">Class not assigned</span>
                                )}
                              </div>
                            </td>
                            <td className="px-3.5 py-3 align-middle text-right whitespace-nowrap">
                              {renderUserActions(user)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Column 2: Teachers (Faculty) */}
              <div className="rounded-2xl border border-blue-200/80 bg-white/70 shadow-sm overflow-hidden">
                <div className="px-4 py-3.5 bg-blue-50/70 border-b border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                      <Shield size={17} />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">Teachers (Faculty)</h2>
                      <p className="text-xs text-slate-500">Academic staff &amp; instructors</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-700 text-xs font-extrabold">
                    {teachers.length}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/60 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      <tr>
                        <th className="px-3.5 py-2.5 w-14">ID</th>
                        <th className="px-3.5 py-2.5">Teacher</th>
                        <th className="px-3.5 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teachers.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                            No teachers registered.
                          </td>
                        </tr>
                      ) : (
                        teachers.map((user, idx) => (
                          <tr key={user.id} className="hover:bg-white/90 transition-colors">
                            <td className="px-3.5 py-3 align-middle">
                              <span className="inline-flex items-center px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono text-xs font-extrabold border border-blue-200">
                                F{idx + 1}
                              </span>
                            </td>
                            <td className="px-3.5 py-3 align-middle">
                              <div className="font-bold text-slate-900 text-sm">{user.username}</div>
                              <div className="text-xs text-slate-500 break-all">
                                {user.email || <span className="italic text-slate-400">Not set</span>}
                              </div>
                            </td>
                            <td className="px-3.5 py-3 align-middle text-right whitespace-nowrap">
                              {renderUserActions(user)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Managers Section */}
            {managers.length > 0 && (
              <div className="rounded-2xl border border-purple-200/80 bg-white/70 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 bg-purple-50/70 border-b border-purple-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                      <ShieldAlert size={17} />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">Managers (Administrators)</h2>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-700 text-xs font-extrabold">
                    {managers.length}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <tbody className="divide-y divide-slate-100">
                      {managers.map((user, idx) => {
                        const isSelf = currentUser?.username === user.username;
                        return (
                          <tr key={user.id} className="hover:bg-white/90 transition-colors">
                            <td className="px-4 py-3 w-20">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 font-mono text-xs font-extrabold border border-purple-200">
                                M{idx + 1}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-sm">{user.username}</span>
                                {isSelf && (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                                    You
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-500">
                              {user.email || <span className="italic text-slate-400">Not set</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700 border border-purple-200">
                                <ShieldAlert size={12} />
                                MANAGER
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {renderUserActions(user)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 sm:p-8 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600">
                  <UserPlus size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Add New User
                  </h2>
                  <p className="text-xs text-slate-500">
                    Create an account and assign role-based access
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              {modalError && (
                <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-200 flex items-center gap-2 text-xs font-semibold">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="e.g. john_doe"
                  value={newUser.username}
                  onChange={(e) =>
                    setNewUser({ ...newUser, username: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="user@campus.edu"
                    value={newUser.email}
                    onChange={(e) =>
                      setNewUser({ ...newUser, email: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    placeholder="Min 4 characters"
                    value={newUser.password}
                    onChange={(e) =>
                      setNewUser({ ...newUser, password: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Assign Role <span className="text-red-500">*</span>
                </label>
                <select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser({
                      ...newUser,
                      role: e.target.value,
                      ...(e.target.value !== 'STUDENT'
                        ? { department_id: '', branch_id: '', division_id: '', year: '' }
                        : {}),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm font-semibold text-slate-800"
                >
                  <option value="STUDENT">Student</option>
                  <option value="FACULTY">Faculty</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </div>

              {newUser.role === 'STUDENT' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">
                        Branch {allBranches.length > 0 && <span className="text-red-500">*</span>}
                      </label>
                      <select
                        required={allBranches.length > 0}
                        value={newUser.branch_id}
                        onChange={(e) => {
                          const pickedBranch = allBranches.find(
                            (b) => String(b.id) === e.target.value
                          );
                          setNewUser({
                            ...newUser,
                            department_id: pickedBranch ? String(pickedBranch.department_id) : '',
                            branch_id: e.target.value,
                            division_id: '',
                          });
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm font-semibold text-slate-800"
                      >
                        <option value="">
                          {allBranches.length > 0 ? 'Select Branch...' : 'No branches configured'}
                        </option>
                        {departmentsWithBranches.map((dept) => (
                          <optgroup
                            key={dept.id}
                            label={`${dept.name}${dept.code && dept.code !== dept.name ? ` (${dept.code})` : ''}`}
                          >
                            {dept.branches.map((branch) => (
                              <option key={branch.id} value={branch.id}>
                                {branch.name}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">
                        Year <span className="text-red-500">*</span>
                      </label>
                      <select
                        required
                        value={newUser.year}
                        onChange={(e) =>
                          setNewUser({ ...newUser, year: e.target.value })
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm font-semibold text-slate-800"
                      >
                        <option value="">Select Year...</option>
                        {(selectedBranch?.years || ACADEMIC_YEARS).map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">
                        Division {availableDivisions.length > 0 && <span className="text-red-500">*</span>}
                      </label>
                      <select
                        required={availableDivisions.length > 0}
                        disabled={!newUser.branch_id || availableDivisions.length === 0}
                        value={newUser.division_id}
                        onChange={(e) =>
                          setNewUser({ ...newUser, division_id: e.target.value })
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm font-semibold text-slate-800 disabled:opacity-50"
                      >
                        <option value="">
                          {!newUser.branch_id
                            ? 'Select Branch first...'
                            : availableDivisions.length > 0
                            ? 'Select Division...'
                            : 'No divisions in branch'}
                        </option>
                        {availableDivisions.map((div) => (
                          <option key={div.id} value={div.id}>
                            Division {div.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {selectedBranch && (
                    <p className="text-xs text-purple-700 font-semibold">
                      Class: {selectedBranch.department_name} &gt; {selectedBranch.name}
                      {newUser.year ? ` > ${newUser.year}` : ''}
                      {selectedDivision ? ` > Division ${selectedDivision.name}` : ''}
                    </p>
                  )}
                </div>
              )}

              {newUser.role === 'FACULTY' && (
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Faculty Display Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Jane Smith (optional)"
                    value={newUser.full_name}
                    onChange={(e) =>
                      setNewUser({ ...newUser, full_name: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm"
                  />
                </div>
              )}

              {/* Live preview of granted role-based access */}
              <div
                className={`p-3.5 rounded-xl border ${selectedRoleInfo.cardClass}`}
              >
                <div className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Lock size={13} />
                  Granted {selectedRoleInfo.label} Access:
                </div>
                <ul className="space-y-1">
                  {selectedRoleInfo.access.map((perm) => (
                    <li
                      key={perm}
                      className="text-xs text-slate-700 flex items-center gap-1.5"
                    >
                      <Check size={12} className="text-emerald-600 shrink-0" />
                      <span>{perm}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md shadow-purple-200 disabled:opacity-60 cursor-pointer"
                >
                  {creating ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} />
                      Create User
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
