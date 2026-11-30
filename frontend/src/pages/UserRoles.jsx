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
  const [newUser, setNewUser] = useState({
    username: '',
    full_name: '',
    email: '',
    password: '',
    role: 'STUDENT',
  });

  useEffect(() => {
    fetchUsers();
  }, []);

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
      setSuccessMsg('');
      const token = localStorage.getItem('token');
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
        },
      ]);
      setSuccessMsg(
        `User "${result.username}" created with ${result.role} role-based access.`
      );
      setNewUser({
        username: '',
        full_name: '',
        email: '',
        password: '',
        role: 'STUDENT',
      });
      setShowAddModal(false);
    } catch (err) {
      setError(err.message);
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

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-slide-up p-4">
      <div className="glass p-8 rounded-3xl shadow-xl border border-white/60">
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
          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
            <table className="w-full text-left bg-white/50">
              <thead className="bg-slate-50/80 border-b border-slate-200 backdrop-blur-sm">
                <tr>
                  <th className="p-4 font-bold text-slate-700">ID</th>
                  <th className="p-4 font-bold text-slate-700">Username</th>
                  <th className="p-4 font-bold text-slate-700">Email</th>
                  <th className="p-4 font-bold text-slate-700">Role & Access</th>
                  <th className="p-4 font-bold text-slate-700 text-right">
                    Assign Role / Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const isSelf = currentUser?.username === user.username;
                  const roleInfo = ROLE_PERMISSIONS[user.role] || ROLE_PERMISSIONS.STUDENT;
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-white/80 transition-colors"
                    >
                      <td className="p-4 text-slate-500 font-medium">
                        #{user.id}
                      </td>
                      <td className="p-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span>{user.username}</span>
                          {isSelf && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 text-sm">
                        {user.email || <span className="text-slate-400 italic">Not set</span>}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${roleInfo.badgeClass}`}
                        >
                          {user.role === 'MANAGER' && <ShieldAlert size={14} />}
                          {user.role === 'FACULTY' && <Shield size={14} />}
                          {user.role === 'STUDENT' && <GraduationCap size={14} />}
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2 disabled:opacity-50"
                            value={user.role}
                            onChange={(e) =>
                              handleRoleChange(user.id, e.target.value)
                            }
                            disabled={updatingId === user.id || isSelf}
                            title={
                              isSelf
                                ? 'You cannot change your own role'
                                : 'Assign role'
                            }
                          >
                            <option value="STUDENT">Student</option>
                            <option value="FACULTY">Faculty</option>
                            <option value="MANAGER">Manager</option>
                          </select>
                          {updatingId === user.id && (
                            <RefreshCw
                              size={18}
                              className="animate-spin text-purple-500"
                            />
                          )}
                          <button
                            onClick={() => handleDeleteUser(user)}
                            disabled={deletingId === user.id || isSelf}
                            title={
                              isSelf
                                ? 'You cannot delete your own account'
                                : `Delete ${user.username}`
                            }
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
                    setNewUser({ ...newUser, role: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm font-semibold text-slate-800"
                >
                  <option value="STUDENT">Student</option>
                  <option value="FACULTY">Faculty</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </div>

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
