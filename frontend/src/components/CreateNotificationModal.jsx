import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  X, Send, Paperclip, Calendar, AlertCircle, CheckSquare, Square, 
  Building2, GitBranch, Layers, ShieldCheck, FileText, Image as ImageIcon
} from 'lucide-react';

const ACADEMIC_YEARS = ['FY', 'SY', 'TY', 'Last Year'];

export function CreateNotificationModal({ isOpen, onClose, onSuccess }) {
  const { user, token } = useAuth();
  const isFaculty = user?.role === 'FACULTY';
  const isManager = user?.role === 'MANAGER';

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [expiresAt, setExpiresAt] = useState('');
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);

  // Targeting states
  const [targetScope, setTargetScope] = useState(isFaculty ? 'DIVISION' : 'ALL'); // 'ALL' | 'DEPARTMENT' | 'BRANCH' | 'DIVISION'
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedDivisionIds, setSelectedDivisionIds] = useState([]);

  // Data sources
  const [facultyAuthorized, setFacultyAuthorized] = useState(null);
  const [managerStructure, setManagerStructure] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;

    // Reset form
    setTitle('');
    setDescription('');
    setPriority('NORMAL');
    setExpiresAt('');
    setFile(null);
    setFilePreview(null);
    setError(null);
    setSelectedYear('');
    setSelectedDivisionIds([]);

    setLoading(true);
    if (isFaculty) {
      setTargetScope('DIVISION');
      fetch('http://localhost:8000/api/faculty/my-assignments', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load your authorized academic assignments.');
        return res.json();
      })
      .then(data => {
        setFacultyAuthorized(data);
        if (data.branches?.length > 0) {
          const firstBranch = data.branches[0];
          setSelectedDeptId(String(firstBranch.department_id));
          setSelectedBranchId(String(firstBranch.id));
        } else {
          setSelectedDeptId('');
          setSelectedBranchId('');
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
    } else if (isManager) {
      setTargetScope('ALL');
      fetch('http://localhost:8000/api/academic/structure', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load academic structure.');
        return res.json();
      })
      .then(data => {
        setManagerStructure(data);
        if (data.length > 0) {
          setSelectedDeptId(String(data[0].id));
          if (data[0].branches?.length > 0) {
            setSelectedBranchId(String(data[0].branches[0].id));
          }
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
    }
  }, [isOpen, isFaculty, isManager, token]);

  if (!isOpen) return null;

  // File change handler
  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      if (selected.size > 20 * 1024 * 1024) {
        alert('File size exceeds 20MB limit.');
        return;
      }
      setFile(selected);
      if (selected.type.startsWith('image/')) {
        setFilePreview(URL.createObjectURL(selected));
      } else {
        setFilePreview(null);
      }
    }
  };

  // Compute available departments, branches, divisions depending on role
  let departments = [];
  let branches = [];
  let divisions = [];
  let availableYears = ACADEMIC_YEARS;

  if (isFaculty && facultyAuthorized) {
    departments = facultyAuthorized.departments || [];
    branches = facultyAuthorized.branches || [];
    const branchDivs = (facultyAuthorized.divisions || []).filter(
      (d) => String(d.branch_id) === String(selectedBranchId)
    );
    const hasUnrestrictedYear = branchDivs.some((d) => !d.year);
    const assignedYearsForBranch = Array.from(
      new Set(branchDivs.map((d) => d.year).filter(Boolean))
    );
    availableYears =
      hasUnrestrictedYear || assignedYearsForBranch.length === 0
        ? ACADEMIC_YEARS
        : ACADEMIC_YEARS.filter((yr) => assignedYearsForBranch.includes(yr));

    const rawDivs = branchDivs.filter(
      (d) => !selectedYear || !d.year || d.year === selectedYear
    );
    const seenDivIds = new Set();
    divisions = rawDivs.filter((d) => {
      if (seenDivIds.has(d.id)) return false;
      seenDivIds.add(d.id);
      return true;
    });
  } else if (isManager && managerStructure) {
    departments = managerStructure;
    const currentDept = managerStructure.find(d => String(d.id) === String(selectedDeptId));
    branches = currentDept ? currentDept.branches : [];
    const currentBranch = branches.find(b => String(b.id) === String(selectedBranchId));
    divisions = currentBranch ? currentBranch.divisions : [];
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!description.trim()) {
      setError('Description is required.');
      return;
    }

    // Role-specific validation
    if (isFaculty) {
      if (selectedDivisionIds.length === 0) {
        setError('Please select at least one authorized division.');
        return;
      }
    } else if (isManager) {
      if (targetScope === 'DEPARTMENT' && !selectedDeptId) {
        setError('Please select target department.');
        return;
      }
      if (targetScope === 'BRANCH' && (!selectedDeptId || !selectedBranchId)) {
        setError('Please select target department and branch.');
        return;
      }
      if (targetScope === 'DIVISION' && selectedDivisionIds.length === 0) {
        setError('Please select at least one division.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('priority', priority);

      if (expiresAt) {
        formData.append('expires_at', expiresAt);
      }

      if (file) {
        formData.append('file', file);
      }

      if (isFaculty) {
        formData.append('department_id', selectedDeptId);
        formData.append('branch_id', selectedBranchId);
        if (selectedYear) formData.append('year', selectedYear);
        formData.append('division_ids', selectedDivisionIds.join(','));
      } else if (isManager) {
        if (selectedYear) formData.append('year', selectedYear);
        if (targetScope === 'ALL') {
          // No dept/branch/div required
        } else if (targetScope === 'DEPARTMENT') {
          formData.append('department_id', selectedDeptId);
        } else if (targetScope === 'BRANCH') {
          formData.append('department_id', selectedDeptId);
          formData.append('branch_id', selectedBranchId);
        } else if (targetScope === 'DIVISION') {
          formData.append('department_id', selectedDeptId);
          formData.append('branch_id', selectedBranchId);
          formData.append('division_ids', selectedDivisionIds.join(','));
        }
      }

      const res = await fetch('http://localhost:8000/api/notifications', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to publish notification.');
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full shadow-2xl border border-slate-100 space-y-6 animate-scale-up my-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20">
              <Send size={22} />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                {isFaculty ? 'Publish Notice to Assigned Divisions' : 'Create Campus Notification'}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {isFaculty 
                  ? 'Reach students in your authorized department, branch, and divisions' 
                  : 'Broadcast to all campus students, specific department, branch, or divisions'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl flex items-center gap-3 text-sm font-semibold">
            <AlertCircle size={18} className="text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title & Priority */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Notification Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Mid-Term Project Evaluation Schedule"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Description / Message *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Provide clear details, instructions, links, or dates for students..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
            />
          </div>

          {/* Manager Target Scope Selection */}
          {isManager && (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Audience Scope *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'ALL', label: 'All Campus' },
                  { id: 'DEPARTMENT', label: 'Department' },
                  { id: 'BRANCH', label: 'Branch' },
                  { id: 'DIVISION', label: 'Division(s)' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetScope(opt.id)}
                    className={`p-2.5 rounded-xl text-xs font-bold border transition-all ${
                      targetScope === opt.id
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Academic Selectors (Department, Branch, Divisions) */}
          {(isFaculty || (isManager && targetScope !== 'ALL')) && (
            <div className="bg-blue-50/40 p-4 rounded-2xl border border-blue-100 space-y-4">
              <div className="text-xs font-extrabold text-blue-900 uppercase tracking-wider flex items-center gap-2">
                <Building2 size={16} className="text-blue-600" />
                {isFaculty ? 'Your Assigned Teaching Scope' : 'Target Academic Scope'}
              </div>

              {isFaculty && !loading && branches.length === 0 ? (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-semibold">
                  You are not assigned to any branches or divisions yet. Ask a Manager to assign your teaching scope in Academic Structure.
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Department Selector (Manager only; Faculty selects directly from their assigned branches) */}
                {isManager && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Department *
                  </label>
                  <select
                    value={selectedDeptId}
                    onChange={(e) => {
                      setSelectedDeptId(e.target.value);
                      setSelectedBranchId('');
                      setSelectedDivisionIds([]);
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="">Select Department...</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} {d.code && d.code !== d.name ? `(${d.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                )}

                {/* Branch Selector */}
                {(isFaculty || targetScope === 'BRANCH' || targetScope === 'DIVISION') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      {isFaculty ? 'Teaching Branch *' : 'Branch *'}
                    </label>
                    <select
                      disabled={isManager && !selectedDeptId}
                      value={selectedBranchId}
                      onChange={(e) => {
                        const branchVal = e.target.value;
                        setSelectedBranchId(branchVal);
                        if (isFaculty) {
                          const picked = branches.find((b) => String(b.id) === branchVal);
                          setSelectedDeptId(picked ? String(picked.department_id) : '');
                          setSelectedYear('');
                        }
                        setSelectedDivisionIds([]);
                      }}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-slate-100"
                    >
                      <option value="">Select Branch...</option>
                      {branches.map((b) => {
                        const deptObj = departments.find((d) => d.id === b.department_id);
                        const deptHint = isFaculty && deptObj && deptObj.name !== b.name ? ` (${deptObj.name})` : '';
                        return (
                          <option key={b.id} value={b.id}>
                            {b.name}{b.code && b.code !== b.name && !isFaculty ? ` (${b.code})` : deptHint}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {/* Year Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Academic Year
                  </label>
                  <select
                    value={selectedYear}
                    onChange={(e) => {
                      setSelectedYear(e.target.value);
                      setSelectedDivisionIds([]);
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="">
                      {isFaculty ? 'All Assigned Years' : 'All Years (FY, SY, TY, Last Year)'}
                    </option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              )}

              {/* Division Checkboxes */}
              {(isFaculty || targetScope === 'DIVISION') && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Select Division(s) *
                    </label>
                    {divisions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const allIds = divisions.map(d => d.id);
                          const isAll = allIds.every(id => selectedDivisionIds.includes(id));
                          setSelectedDivisionIds(isAll ? [] : allIds);
                        }}
                        className="text-[11px] font-bold text-blue-600 hover:underline"
                      >
                        {divisions.every(d => selectedDivisionIds.includes(d.id)) ? 'Deselect All' : 'Select All'}
                      </button>
                    )}
                  </div>

                  {!selectedBranchId ? (
                    <div className="p-3 bg-white/70 border border-slate-200 rounded-xl text-center text-xs text-slate-400">
                      Select a branch above to view authorized divisions
                    </div>
                  ) : divisions.length === 0 ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center text-xs text-amber-700 font-semibold">
                      {isFaculty 
                        ? 'You are not assigned to any divisions under this branch.' 
                        : 'No divisions found under this branch.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {divisions.map((div) => {
                        const isChecked = selectedDivisionIds.includes(div.id);
                        return (
                          <button
                            key={div.id}
                            type="button"
                            onClick={() => {
                              if (isChecked) {
                                setSelectedDivisionIds(selectedDivisionIds.filter(id => id !== div.id));
                              } else {
                                setSelectedDivisionIds([...selectedDivisionIds, div.id]);
                              }
                            }}
                            className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-bold transition-all ${
                              isChecked
                                ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                            }`}
                          >
                            {isChecked ? <CheckSquare size={15} /> : <Square size={15} className="text-slate-400" />}
                            Division {div.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Attachment and Expiry Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* File Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Attachment (PDF / Image / Notice)
              </label>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer font-bold text-xs transition-colors border border-slate-200 w-full justify-center">
                  <Paperclip size={16} />
                  <span>{file ? file.name : 'Choose File (PDF, PNG, JPG)'}</span>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp,image/jpg"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {file && (
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setFilePreview(null);
                    }}
                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              {filePreview && (
                <div className="mt-2 relative rounded-xl overflow-hidden border border-slate-200 max-h-32">
                  <img src={filePreview} alt="Preview" className="w-full h-32 object-cover" />
                </div>
              )}
            </div>

            {/* Expiry Date */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Optional Expiry Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-3 text-slate-400" size={16} />
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Leave empty if notice remains active indefinitely.</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-slate-500 hover:bg-slate-100 font-bold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (isFaculty && branches.length === 0)}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold rounded-xl shadow-lg shadow-blue-500/25 text-sm transition-all disabled:opacity-50"
            >
              <Send size={16} />
              {submitting ? 'Publishing...' : 'Publish Notification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
