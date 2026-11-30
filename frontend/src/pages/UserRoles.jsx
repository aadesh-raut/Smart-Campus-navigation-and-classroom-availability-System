import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, Check, RefreshCw, AlertTriangle, Users } from 'lucide-react';

export function UserRoles() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/api/manager/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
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

  const handleRoleChange = async (userId, newRole) => {
    try {
      setUpdatingId(userId);
      setError(null);
      setSuccessMsg('');
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8000/api/manager/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });
      
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || 'Failed to update role');
      }
      
      setSuccessMsg(`Successfully updated role for user to ${newRole}`);
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-slide-up p-4">
      <div className="glass p-8 rounded-3xl shadow-xl border border-white/60">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600">
            <Users size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">User Roles</h1>
            <p className="text-slate-500 font-medium mt-1">Manage system access levels.</p>
          </div>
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
          <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
            <table className="w-full text-left bg-white/50">
              <thead className="bg-slate-50/80 border-b border-slate-200 backdrop-blur-sm">
                <tr>
                  <th className="p-4 font-bold text-slate-700">ID</th>
                  <th className="p-4 font-bold text-slate-700">Username</th>
                  <th className="p-4 font-bold text-slate-700">Current Role</th>
                  <th className="p-4 font-bold text-slate-700 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-white/80 transition-colors">
                    <td className="p-4 text-slate-500 font-medium">#{user.id}</td>
                    <td className="p-4 font-bold text-slate-900">{user.username}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
                        user.role === 'MANAGER' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                        user.role === 'FACULTY' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                        'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}>
                        {user.role === 'MANAGER' && <ShieldAlert size={14} />}
                        {user.role === 'FACULTY' && <Shield size={14} />}
                        {user.role}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex gap-2">
                        <select
                          className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2"
                          value={user.role}
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                          disabled={updatingId === user.id}
                        >
                          <option value="STUDENT">Student</option>
                          <option value="FACULTY">Faculty</option>
                          <option value="MANAGER">Manager</option>
                        </select>
                        {updatingId === user.id && <RefreshCw size={20} className="animate-spin text-purple-500 my-auto" />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
