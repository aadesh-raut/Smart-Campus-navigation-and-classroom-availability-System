import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, GitBranch, Layers, Users, UserCheck, Plus, Trash2, Edit3, 
  Check, X, AlertCircle, RefreshCw, ChevronRight, ChevronDown, CheckSquare, Square,
  GraduationCap, BookOpen, ShieldCheck, Search
} from 'lucide-react';

export function AcademicStructure() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState('structure'); // 'structure' | 'faculty' | 'students'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Data states
  const [structure, setStructure] = useState([]);
  const [facultyAssignments, setFacultyAssignments] = useState([]);
  const [usersList, setUsersList] = useState([]);

  // Modals state
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState({ id: null, name: '', code: '' });

  const [showBranchModal, setShowBranchModal] = useState(false);
  const [branchForm, setBranchForm] = useState({ id: null, department_id: null, name: '', code: '' });

  const [showDivModal, setShowDivModal] = useState(false);
  const [divForm, setDivForm] = useState({ id: null, branch_id: null, name: '' });

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    faculty_id: '',
    department_id: '',
    branch_id: '',
    division_ids: []
  });

  const [showStudentModal, setShowStudentModal] = useState(false);
  const [studentForm, setStudentForm] = useState({
    user_id: '',
    username: '',
    department_id: '',
    branch_id: '',
    division_id: ''
  });

  const [facultySearch, setFacultySearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [modalError, setModalError] = useState(null);

  // Fetch initial data
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [resStruct, resFac, resUsers] = await Promise.all([
        fetch('http://localhost:8000/api/academic/structure', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:8000/api/manager/faculty-assignments', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:8000/api/manager/users', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (!resStruct.ok) throw new Error('Failed to load academic structure.');
      if (!resFac.ok) throw new Error('Failed to load faculty assignments.');
      if (!resUsers.ok) throw new Error('Failed to load users list.');

      setStructure(await resStruct.json());
      setFacultyAssignments(await resFac.json());
      setUsersList(await resUsers.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const showNotification = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // ----------------- DEPARTMENT ACTIONS -----------------
  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    try {
      const isEdit = !!deptForm.id;
      const url = isEdit 
        ? `http://localhost:8000/api/manager/departments/${deptForm.id}`
        : 'http://localhost:8000/api/manager/departments';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: deptForm.name, code: deptForm.code })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to save department.');
      }

      showNotification(`Department ${isEdit ? 'updated' : 'created'} successfully!`);
      setShowDeptModal(false);
      setDeptForm({ id: null, name: '', code: '' });
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteDepartment = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete department "${name}" and all its branches and divisions?`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/manager/departments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to delete department.');
      }
      showNotification(`Department "${name}" deleted.`);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  // ----------------- BRANCH ACTIONS -----------------
  const handleSaveBranch = async (e) => {
    e.preventDefault();
    try {
      const isEdit = !!branchForm.id;
      const url = isEdit
        ? `http://localhost:8000/api/manager/branches/${branchForm.id}`
        : 'http://localhost:8000/api/manager/branches';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: branchForm.name,
          code: branchForm.code,
          department_id: branchForm.department_id
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to save branch.');
      }

      showNotification(`Branch ${isEdit ? 'updated' : 'created'} successfully!`);
      setShowBranchModal(false);
      setBranchForm({ id: null, department_id: null, name: '', code: '' });
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteBranch = async (id, name) => {
    if (!window.confirm(`Delete branch "${name}" and its divisions?`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/manager/branches/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to delete branch.');
      }
      showNotification(`Branch "${name}" deleted.`);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  // ----------------- DIVISION ACTIONS -----------------
  const handleSaveDivision = async (e) => {
    e.preventDefault();
    try {
      const isEdit = !!divForm.id;
      const url = isEdit
        ? `http://localhost:8000/api/manager/divisions/${divForm.id}`
        : 'http://localhost:8000/api/manager/divisions';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: divForm.name,
          branch_id: divForm.branch_id
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to save division.');
      }

      showNotification(`Division ${isEdit ? 'updated' : 'created'} successfully!`);
      setShowDivModal(false);
      setDivForm({ id: null, branch_id: null, name: '' });
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteDivision = async (id, name) => {
    if (!window.confirm(`Delete division "${name}"?`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/manager/divisions/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to delete division.');
      }
      showNotification(`Division "${name}" deleted.`);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  // ----------------- FACULTY ASSIGNMENT ACTIONS -----------------
  const openAssignModal = (facultyId = '') => {
    setModalError(null);
    setAssignForm({
      faculty_id: facultyId || (facultyAssignments[0]?.faculty_id || ''),
      department_id: '',
      branch_id: '',
      division_ids: []
    });
    setShowAssignModal(true);
  };

  const handleAssignFaculty = async (e) => {
    e.preventDefault();
    setModalError(null);
    if (!assignForm.faculty_id || !assignForm.department_id || !assignForm.branch_id || assignForm.division_ids.length === 0) {
      setModalError('Please select Faculty, Department, Branch, and at least one Division.');
      return;
    }

    try {
      const res = await fetch('http://localhost:8000/api/manager/faculty-assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          faculty_id: parseInt(assignForm.faculty_id),
          department_id: parseInt(assignForm.department_id),
          branch_id: parseInt(assignForm.branch_id),
          division_ids: assignForm.division_ids.map(Number)
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || `Server error (${res.status}) while assigning faculty.`);
      }

      showNotification('Faculty assigned to divisions successfully!');
      setShowAssignModal(false);
      fetchData();
    } catch (err) {
      setModalError(err.message);
    }
  };

  const handleRemoveAssignment = async (assignmentId) => {
    if (!window.confirm('Remove this division assignment?')) return;
    try {
      const res = await fetch(`http://localhost:8000/api/manager/faculty-assignments/${assignmentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to remove assignment.');
      showNotification('Faculty assignment removed.');
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  // ----------------- STUDENT ASSIGNMENT ACTIONS -----------------
  const openStudentModal = (student) => {
    setStudentForm({
      user_id: student.id,
      username: student.username,
      department_id: student.department_id || '',
      branch_id: student.branch_id || '',
      division_id: student.division_id || ''
    });
    setShowStudentModal(true);
  };

  const handleSaveStudentAssignment = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:8000/api/manager/students/${studentForm.user_id}/academic`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          department_id: studentForm.department_id ? parseInt(studentForm.department_id) : null,
          branch_id: studentForm.branch_id ? parseInt(studentForm.branch_id) : null,
          division_id: studentForm.division_id ? parseInt(studentForm.division_id) : null
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to update student academic group.');
      }

      showNotification(`Academic group updated for ${studentForm.username}.`);
      setShowStudentModal(false);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Helper selectors
  const selectedDeptObj = (structure || []).find(d => String(d.id) === String(assignForm.department_id));
  const availableBranches = selectedDeptObj ? (selectedDeptObj.branches || []) : [];
  const selectedBranchObj = availableBranches.find(b => String(b.id) === String(assignForm.branch_id));
  const availableDivisions = selectedBranchObj ? (selectedBranchObj.divisions || []) : [];

  // For Student modal
  const studentSelectedDeptObj = (structure || []).find(d => String(d.id) === String(studentForm.department_id));
  const studentAvailableBranches = studentSelectedDeptObj ? (studentSelectedDeptObj.branches || []) : [];
  const studentSelectedBranchObj = studentAvailableBranches.find(b => String(b.id) === String(studentForm.branch_id));
  const studentAvailableDivisions = studentSelectedBranchObj ? (studentSelectedBranchObj.divisions || []) : [];

  const studentsOnly = (usersList || []).filter(u => u && u.role === 'STUDENT');
  const filteredStudents = studentsOnly.filter(s => {
    const sName = (s?.username || '').toLowerCase();
    const sEmail = (s?.email || '').toLowerCase();
    const sDept = (s?.department_name || '').toLowerCase();
    const query = (studentSearch || '').toLowerCase();
    return sName.includes(query) || sEmail.includes(query) || sDept.includes(query);
  });

  const filteredFaculty = (facultyAssignments || []).filter(f => {
    const fName = (f?.faculty_name || f?.name || '').toLowerCase();
    const fEmail = (f?.email || '').toLowerCase();
    const fDept = (f?.base_department_name || f?.department_name || '').toLowerCase();
    const query = (facultySearch || '').toLowerCase();
    return fName.includes(query) || fEmail.includes(query) || fDept.includes(query);
  });

  return (
    <div className="space-y-8 animate-slide-up pb-12">
      {/* Top Banner */}
      <div className="glass p-8 rounded-3xl border border-white/60 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-blue-400/20 via-indigo-400/15 to-purple-400/10 rounded-full blur-3xl -z-10"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200/60 rounded-full text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
              <ShieldCheck size={14} /> Manager Control Center
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Academic Structure & Faculty Assignment
            </h1>
            <p className="text-slate-500 mt-1 font-medium">
              Manage departments, branches, divisions, and assign faculty teaching authority.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/80 hover:bg-white text-slate-700 rounded-xl border border-slate-200 shadow-sm font-semibold transition-all hover:shadow"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            {activeTab === 'structure' && (
              <button
                onClick={() => {
                  setDeptForm({ id: null, name: '', code: '' });
                  setShowDeptModal(true);
                }}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 font-bold transition-all"
              >
                <Plus size={18} /> Add Department
              </button>
            )}
            {activeTab === 'faculty' && (
              <button
                onClick={() => openAssignModal()}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 font-bold transition-all"
              >
                <Plus size={18} /> Assign Faculty
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mt-8 border-b border-slate-200/60">
          <button
            onClick={() => setActiveTab('structure')}
            className={`flex items-center gap-2 px-5 py-3 font-bold text-sm border-b-2 transition-all ${
              activeTab === 'structure'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 size={18} /> Academic Hierarchy ({structure.length} Depts)
          </button>
          <button
            onClick={() => setActiveTab('faculty')}
            className={`flex items-center gap-2 px-5 py-3 font-bold text-sm border-b-2 transition-all ${
              activeTab === 'faculty'
                ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserCheck size={18} /> Faculty Teaching Assignments ({facultyAssignments.length})
          </button>
          <button
            onClick={() => setActiveTab('students')}
            className={`flex items-center gap-2 px-5 py-3 font-bold text-sm border-b-2 transition-all ${
              activeTab === 'students'
                ? 'border-purple-600 text-purple-600 bg-purple-50/50 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <GraduationCap size={18} /> Student Enrolled Groups ({studentsOnly.length})
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successMsg && (
        <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <Check className="text-emerald-600" size={20} />
            <span className="font-semibold text-sm">{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-500 hover:text-emerald-700">
            <X size={18} />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="bg-rose-50 text-rose-800 border border-rose-200 p-4 rounded-2xl flex items-center gap-3 shadow-sm">
          <AlertCircle className="text-rose-600" size={20} />
          <span className="font-semibold text-sm">{error}</span>
        </div>
      )}

      {/* -------------------- TAB 1: ACADEMIC HIERARCHY TREE -------------------- */}
      {activeTab === 'structure' && (
        <div className="space-y-6">
          {structure.length === 0 && !loading && (
            <div className="text-center py-16 bg-white/70 rounded-3xl border border-slate-200 shadow-sm">
              <Building2 className="mx-auto text-slate-300 mb-3" size={48} />
              <h3 className="text-lg font-bold text-slate-700">No Academic Departments</h3>
              <p className="text-slate-500 text-sm mt-1">Click "Add Department" above to create your first department.</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6">
            {structure.map((dept) => (
              <div 
                key={dept.id} 
                className="glass rounded-3xl border border-white/70 shadow-lg p-6 md:p-8 space-y-6 transition-all hover:border-blue-200"
              >
                {/* Department Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black shadow-md shadow-blue-500/20">
                      <Building2 size={24} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-black text-slate-900">{dept.name}</h2>
                        {dept.code && (
                          <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-xs font-black rounded-lg uppercase tracking-wide">
                            {dept.code}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-400 mt-0.5">
                        {(dept.branches || []).length} Branches • {(dept.branches || []).reduce((acc, b) => acc + ((b.divisions || []).length), 0)} Total Divisions
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setBranchForm({ id: null, department_id: dept.id, name: '', code: '' });
                        setShowBranchModal(true);
                      }}
                      className="px-3.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                      <Plus size={14} /> Add Branch
                    </button>
                    <button
                      onClick={() => {
                        setDeptForm({ id: dept.id, name: dept.name, code: dept.code || '' });
                        setShowDeptModal(true);
                      }}
                      className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                      title="Edit Department"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteDepartment(dept.id, dept.name)}
                      className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      title="Delete Department"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Branches & Divisions Tree */}
                {dept.branches.length === 0 ? (
                  <p className="text-sm text-slate-400 italic py-2">No branches under this department yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {dept.branches.map((branch) => (
                      <div 
                        key={branch.id} 
                        className="bg-white/90 border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-4 hover:border-slate-300 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                              <GitBranch size={16} />
                            </div>
                            <div>
                              <h4 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                                {branch.name}
                                {branch.code && (
                                  <span className="px-2 py-0.2 bg-slate-100 text-slate-600 text-[11px] font-bold rounded">
                                    {branch.code}
                                  </span>
                                )}
                              </h4>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setDivForm({ id: null, branch_id: branch.id, name: '' });
                                setShowDivModal(true);
                              }}
                              className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-bold flex items-center gap-1"
                              title="Add Division"
                            >
                              <Plus size={12} /> Div
                            </button>
                            <button
                              onClick={() => {
                                setBranchForm({
                                  id: branch.id,
                                  department_id: dept.id,
                                  name: branch.name,
                                  code: branch.code || ''
                                });
                                setShowBranchModal(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteBranch(branch.id, branch.name)}
                              className="p-1.5 text-rose-400 hover:text-rose-600 rounded-lg"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Divisions Badges */}
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                            Divisions ({(branch.divisions || []).length})
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {(!branch.divisions || branch.divisions.length === 0) ? (
                              <span className="text-xs text-slate-400 italic">No divisions defined</span>
                            ) : (
                              branch.divisions.map((div) => (
                                <div
                                  key={div.id}
                                  className="group flex items-center gap-1.5 bg-gradient-to-tr from-slate-50 to-slate-100 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all shadow-sm"
                                >
                                  <Layers size={13} className="text-indigo-500" />
                                  <span>Division {div.name}</span>
                                  <button
                                    onClick={() => handleDeleteDivision(div.id, div.name)}
                                    className="opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600 ml-1 transition-opacity"
                                    title="Delete Division"
                                  >
                                    <X size={12} />
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------- TAB 2: FACULTY ASSIGNMENTS -------------------- */}
      {activeTab === 'faculty' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3.5 top-3 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search faculty by name, department..."
                value={facultySearch}
                onChange={(e) => setFacultySearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>
            <p className="text-xs font-bold text-slate-500">
              Showing {filteredFaculty.length} of {facultyAssignments.length} faculty profiles
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredFaculty.map((fac) => {
              const facName = fac.faculty_name || fac.name || 'Faculty Member';
              const facDept = fac.base_department_name || fac.department_name || 'Department';
              const facAssignments = fac.assignments || [];

              return (
                <div 
                  key={fac.faculty_id}
                  className="glass rounded-3xl border border-white/70 shadow-lg p-6 space-y-5 hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-indigo-500/20">
                        {facName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-base">{facName}</h3>
                        <p className="text-xs font-medium text-slate-500">{fac.email}</p>
                        <span className="inline-block mt-1 px-2.5 py-0.5 bg-slate-100 text-slate-700 text-[11px] font-bold rounded-md">
                          {facDept}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => openAssignModal(fac.faculty_id)}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
                    >
                      <Plus size={14} /> Add Division
                    </button>
                  </div>

                  {/* Assigned Divisions List */}
                  <div className="border-t border-slate-100 pt-3">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Authorized Teaching Assignments ({facAssignments.length})
                    </div>
                    {facAssignments.length === 0 ? (
                      <div className="p-3 bg-amber-50/70 border border-amber-200/60 rounded-xl text-xs text-amber-800 font-medium flex items-center gap-2">
                        <AlertCircle size={14} className="text-amber-600 flex-shrink-0" />
                        No divisions assigned yet. Faculty cannot publish division-specific notices.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {facAssignments.map((asgn) => {
                          const asgnId = asgn.assignment_id || asgn.id;
                          return (
                            <div 
                              key={asgnId}
                              className="flex items-center justify-between p-2.5 bg-white border border-slate-200/80 rounded-xl shadow-sm text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-800">
                                  {asgn.branch_code || asgn.branch_name}
                                </span>
                                <ChevronRight size={12} className="text-slate-300" />
                                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-extrabold rounded-md border border-indigo-100">
                                  Div {asgn.division_name}
                                </span>
                              </div>

                              <button
                                onClick={() => handleRemoveAssignment(asgnId)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Remove division assignment"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------- TAB 3: STUDENT ACADEMIC GROUP -------------------- */}
      {activeTab === 'students' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3.5 top-3 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search student by username, email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
              />
            </div>
            <p className="text-xs font-bold text-slate-500">
              {filteredStudents.length} Students Registered
            </p>
          </div>

          <div className="bg-white/80 rounded-3xl border border-slate-200/80 shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Student</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4">Branch</th>
                    <th className="px-6 py-4">Division</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                            {st.username.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{st.username}</div>
                            <div className="text-xs text-slate-400">{st.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {st.department_name ? (
                          <span className="font-semibold text-slate-800">{st.department_name}</span>
                        ) : (
                          <span className="text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md font-bold">Not Assigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {st.branch_name ? (
                          <span className="font-semibold text-slate-800">{st.branch_name}</span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {st.division_name ? (
                          <span className="px-3 py-1 bg-purple-50 text-purple-700 font-black rounded-lg text-xs border border-purple-100">
                            Div {st.division_name}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => openStudentModal(st)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-purple-50 text-slate-700 hover:text-purple-700 rounded-xl text-xs font-bold transition-all"
                        >
                          Edit Group
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- DEPARTMENT MODAL -------------------- */}
      {showDeptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6 animate-scale-up">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">
                {deptForm.id ? 'Edit Department' : 'Create New Department'}
              </h3>
              <button onClick={() => setShowDeptModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDepartment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Engineering"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Department Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. CSE"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none uppercase"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDeptModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md text-sm transition-all"
                >
                  Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------- BRANCH MODAL -------------------- */}
      {showBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6 animate-scale-up">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">
                {branchForm.id ? 'Edit Branch' : 'Add Branch under Department'}
              </h3>
              <button onClick={() => setShowBranchModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Branch Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Artificial Intelligence & Machine Learning"
                  value={branchForm.name}
                  onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Branch Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. AI&ML"
                  value={branchForm.code}
                  onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none uppercase"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowBranchModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md text-sm transition-all"
                >
                  Save Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------- DIVISION MODAL -------------------- */}
      {showDivModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl border border-slate-100 space-y-6 animate-scale-up">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">
                {divForm.id ? 'Edit Division' : 'Add Division'}
              </h3>
              <button onClick={() => setShowDivModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDivision} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Division Letter / Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A, B, C, D"
                  value={divForm.name}
                  onChange={(e) => setDivForm({ ...divForm, name: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-center text-lg"
                  maxLength={5}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDivModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md text-sm transition-all"
                >
                  Add Division
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------- FACULTY ASSIGNMENT MODAL -------------------- */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl border border-slate-100 space-y-6 animate-scale-up my-8">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">Assign Faculty Teaching Scope</h3>
                <p className="text-xs text-slate-500 mt-0.5">Manager-controlled faculty assignment to branch and divisions.</p>
              </div>
              <button onClick={() => setShowAssignModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            {modalError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl flex items-center gap-2.5 text-xs font-bold animate-fade-in">
                <AlertCircle size={16} className="text-rose-600 flex-shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleAssignFaculty} className="space-y-4">
              {/* Faculty Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Faculty Member *
                </label>
                <select
                  required
                  value={assignForm.faculty_id}
                  onChange={(e) => setAssignForm({ ...assignForm, faculty_id: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">Select Faculty...</option>
                  {(facultyAssignments || []).map((f) => (
                    <option key={f.faculty_id} value={f.faculty_id}>
                      {f.faculty_name || f.name} ({f.base_department_name || f.department_name || 'Department'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Department Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Target Department *
                </label>
                <select
                  required
                  value={assignForm.department_id}
                  onChange={(e) => setAssignForm({
                    ...assignForm, 
                    department_id: e.target.value,
                    branch_id: '',
                    division_ids: []
                  })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">Select Department...</option>
                  {structure.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} {d.code ? `(${d.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Branch Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Target Branch *
                </label>
                <select
                  required
                  disabled={!assignForm.department_id}
                  value={assignForm.branch_id}
                  onChange={(e) => setAssignForm({
                    ...assignForm,
                    branch_id: e.target.value,
                    division_ids: []
                  })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">Select Branch...</option>
                  {availableBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.code ? `(${b.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Divisions Multi-Select (Checkboxes) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Select One or Multiple Divisions *
                  </label>
                  {availableDivisions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const allIds = availableDivisions.map(d => d.id);
                        const isAllSelected = allIds.every(id => assignForm.division_ids.includes(id));
                        setAssignForm({
                          ...assignForm,
                          division_ids: isAllSelected ? [] : allIds
                        });
                      }}
                      className="text-xs font-bold text-indigo-600 hover:underline"
                    >
                      {availableDivisions.every(d => assignForm.division_ids.includes(d.id)) ? 'Deselect All' : 'Select All'}
                    </button>
                  )}
                </div>

                {!assignForm.branch_id ? (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-400 font-medium">
                    Select a branch first to load divisions
                  </div>
                ) : availableDivisions.length === 0 ? (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center text-xs text-amber-700 font-medium">
                    No divisions configured for this branch yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                    {availableDivisions.map((div) => {
                      const isChecked = assignForm.division_ids.includes(div.id);
                      return (
                        <button
                          key={div.id}
                          type="button"
                          onClick={() => {
                            if (isChecked) {
                              setAssignForm({
                                ...assignForm,
                                division_ids: assignForm.division_ids.filter(id => id !== div.id)
                              });
                            } else {
                              setAssignForm({
                                ...assignForm,
                                division_ids: [...assignForm.division_ids, div.id]
                              });
                            }
                          }}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                            isChecked
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                          }`}
                        >
                          {isChecked ? <CheckSquare size={16} /> : <Square size={16} className="text-slate-400" />}
                          Division {div.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-500 hover:bg-slate-100 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignForm.division_ids.length === 0}
                  className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/25 text-sm transition-all disabled:opacity-50"
                >
                  Save Faculty Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------- STUDENT GROUP MODAL -------------------- */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6 animate-scale-up">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900">Assign Student Academic Group</h3>
                <p className="text-xs text-slate-500 mt-0.5">Student: {studentForm.username}</p>
              </div>
              <button onClick={() => setShowStudentModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveStudentAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Department
                </label>
                <select
                  value={studentForm.department_id}
                  onChange={(e) => setStudentForm({
                    ...studentForm,
                    department_id: e.target.value,
                    branch_id: '',
                    division_id: ''
                  })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold focus:ring-2 focus:ring-purple-500 focus:outline-none"
                >
                  <option value="">Select Department...</option>
                  {structure.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} {d.code ? `(${d.code})` : ''}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Branch
                </label>
                <select
                  disabled={!studentForm.department_id}
                  value={studentForm.branch_id}
                  onChange={(e) => setStudentForm({
                    ...studentForm,
                    branch_id: e.target.value,
                    division_id: ''
                  })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold focus:ring-2 focus:ring-purple-500 focus:outline-none disabled:bg-slate-50"
                >
                  <option value="">Select Branch...</option>
                  {studentAvailableBranches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} {b.code ? `(${b.code})` : ''}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Division
                </label>
                <select
                  disabled={!studentForm.branch_id}
                  value={studentForm.division_id}
                  onChange={(e) => setStudentForm({
                    ...studentForm,
                    division_id: e.target.value
                  })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold focus:ring-2 focus:ring-purple-500 focus:outline-none disabled:bg-slate-50"
                >
                  <option value="">Select Division...</option>
                  {studentAvailableDivisions.map((d) => (
                    <option key={d.id} value={d.id}>Division {d.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowStudentModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-md text-sm transition-all"
                >
                  Save Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
