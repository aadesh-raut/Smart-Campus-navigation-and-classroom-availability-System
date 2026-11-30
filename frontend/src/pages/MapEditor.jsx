import React, { useState, useEffect, useRef } from 'react';
import { 
  Map as MapIcon, Plus, Save, Trash2, AlertTriangle, 
  Move, CheckCircle2, RefreshCw, ZoomIn, ZoomOut, RotateCcw
} from 'lucide-react';
import { MapContainer } from '../components/MapContainer';

export function MapEditor() {
  const [locations, setLocations] = useState([]);
  const [edges, setEdges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form states
  const [activeTab, setActiveTab] = useState('locations'); // 'locations' or 'edges'
  
  // Location Form
  const [locId, setLocId] = useState('');
  const [locName, setLocName] = useState('');
  const [locType, setLocType] = useState('BUILDING');
  const [locX, setLocX] = useState('');
  const [locY, setLocY] = useState('');
  const [locCapacity, setLocCapacity] = useState('');
  const [locDescription, setLocDescription] = useState('');
  const [locStatus, setLocStatus] = useState('AVAILABLE');
  const [locAvailableSpaces, setLocAvailableSpaces] = useState('');
  const [locTotalSpaces, setLocTotalSpaces] = useState('');

  // Edge Form
  const [edgeId, setEdgeId] = useState('');
  const [edgeSource, setEdgeSource] = useState('');
  const [edgeDest, setEdgeDest] = useState('');
  const [edgeDist, setEdgeDist] = useState('');
  const [edgeOpen, setEdgeOpen] = useState(true);

  // Selected on map
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      
      const [locRes, edgeRes] = await Promise.all([
        fetch('http://localhost:8000/api/manager/locations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:8000/api/manager/edges', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (!locRes.ok || !edgeRes.ok) throw new Error('Failed to fetch map data');

      const locs = await locRes.json();
      const edgs = await edgeRes.json();
      setLocations(locs);
      setEdges(edgs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNodeClick = (id) => {
    setSelectedNodeId(id);
    setActiveTab('locations');
    const loc = locations.find(l => l.id === id);
    if (loc) {
      setLocId(loc.id);
      setLocName(loc.name);
      setLocType(loc.type || loc.location_type || 'BUILDING');
      setLocX(loc.x);
      setLocY(loc.y);
      setLocCapacity(loc.capacity || '');
      setLocDescription(loc.description || '');
      setLocStatus(loc.status || 'AVAILABLE');
      setLocAvailableSpaces(loc.available_spaces || '');
      setLocTotalSpaces(loc.total_spaces || '');
    }
  };

  // When dragging a node on the canvas, update in memory so the visual moves immediately
  const handleNodeDragEnd = (id, newX, newY) => {
    setLocations(prev => prev.map(l => l.id === id ? { ...l, x: newX, y: newY } : l));
    if (selectedNodeId === id || locId === id) {
      setLocX(newX);
      setLocY(newY);
    }
  };

  const clearLocForm = () => {
    setLocId('');
    setLocName('');
    setLocType('BUILDING');
    setLocX('500');
    setLocY('350');
    setLocCapacity('');
    setLocDescription('');
    setLocStatus('AVAILABLE');
    setLocAvailableSpaces('');
    setLocTotalSpaces('');
    setSelectedNodeId(null);
  };

  const clearEdgeForm = () => {
    setEdgeId('');
    setEdgeSource('');
    setEdgeDest('');
    setEdgeDist('50');
    setEdgeOpen(true);
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      setSuccessMsg(null);
      const token = localStorage.getItem('token');
      
      const payload = { 
        name: locName, 
        location_type: locType, 
        x: parseFloat(locX), 
        y: parseFloat(locY),
        capacity: locCapacity ? parseInt(locCapacity) : null,
        description: locDescription || null,
        status: locStatus || 'AVAILABLE',
        available_spaces: locAvailableSpaces ? parseInt(locAvailableSpaces) : null,
        total_spaces: locTotalSpaces ? parseInt(locTotalSpaces) : null
      };
      
      const url = locId 
        ? `http://localhost:8000/api/manager/locations/${locId}` 
        : `http://localhost:8000/api/manager/locations`;
        
      const res = await fetch(url, {
        method: locId ? 'PATCH' : 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to save location');
      
      setSuccessMsg(`Location "${locName}" saved successfully.`);
      await fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteLocation = async () => {
    if (!locId) return;
    if (!window.confirm(`Are you sure you want to delete Location #${locId}?`)) return;
    try {
      setError(null);
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:8000/api/manager/locations/${locId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to delete location');
      
      setSuccessMsg("Location deleted successfully.");
      await fetchData();
      clearLocForm();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const saveEdge = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      const token = localStorage.getItem('token');
      const payload = { 
        source_id: parseInt(edgeSource), 
        destination_id: parseInt(edgeDest), 
        distance: parseFloat(edgeDist),
        is_open: edgeOpen
      };
      
      const url = edgeId 
        ? `http://localhost:8000/api/manager/edges/${edgeId}` 
        : `http://localhost:8000/api/manager/edges`;
        
      const res = await fetch(url, {
        method: edgeId ? 'PATCH' : 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to save edge');
      
      setSuccessMsg("Edge saved successfully.");
      await fetchData();
      clearEdgeForm();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteEdge = async () => {
    if (!edgeId) return;
    try {
      setError(null);
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:8000/api/manager/edges/${edgeId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to delete edge');
      
      setSuccessMsg("Edge deleted successfully.");
      await fetchData();
      clearEdgeForm();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-6rem)] flex flex-col lg:flex-row gap-5 p-4">
      
      {/* Editor Side Form Panel */}
      <div className="w-full lg:w-[420px] flex flex-col gap-4 h-full overflow-y-auto shrink-0">
        <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-2xl text-blue-600">
                <MapIcon size={22} />
              </div>
              <div>
                <h1 className="text-xl font-black text-slate-900">Manager Map Editor</h1>
                <p className="text-xs text-slate-500 font-medium">Click any location on map or edit coords.</p>
              </div>
            </div>
            <button 
              type="button" 
              onClick={fetchData} 
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              title="Refresh Data"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3.5 bg-red-50 text-red-700 rounded-2xl border border-red-200 text-xs font-bold flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex bg-slate-100 p-1 rounded-2xl mb-5">
            <button 
              type="button"
              className={`flex-1 py-2 text-xs font-black rounded-xl transition-all ${activeTab === 'locations' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => { setActiveTab('locations'); }}
            >
              Locations ({locations.length})
            </button>
            <button 
              type="button"
              className={`flex-1 py-2 text-xs font-black rounded-xl transition-all ${activeTab === 'edges' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => { setActiveTab('edges'); }}
            >
              Paths & Edges ({edges.length})
            </button>
          </div>

          {/* LOCATIONS TAB */}
          {activeTab === 'locations' && (
            <form onSubmit={saveLocation} className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center mb-1">
                <span className="font-black uppercase text-slate-400 tracking-wider text-[10px]">
                  {locId ? `Editing Location #${locId}` : 'Add New Location'}
                </span>
                <button 
                  type="button" 
                  onClick={clearLocForm} 
                  className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                >
                  <Plus size={14} /> Reset Form
                </button>
              </div>
              
              <div>
                <label className="block font-bold text-slate-700 mb-1">Location Name</label>
                <input 
                  type="text" 
                  value={locName} 
                  onChange={e => setLocName(e.target.value)} 
                  placeholder="e.g. CSE-AIML, Sharad Arena..."
                  required 
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-500" 
                />
              </div>
              
              <div>
                <label className="block font-bold text-slate-700 mb-1">Entity Type</label>
                <select 
                  value={locType} 
                  onChange={e => setLocType(e.target.value)} 
                  required 
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-500"
                >
                  <option value="BUILDING">🏢 BUILDING (Academic)</option>
                  <option value="AUDITORIUM">🎭 AUDITORIUM</option>
                  <option value="SEMINAR_HALL">🏛 SEMINAR_HALL</option>
                  <option value="GARDEN">🌳 GARDEN (Green Space)</option>
                  <option value="PLAYGROUND">🏟 PLAYGROUND (Sports Area)</option>
                  <option value="PARKING">🅿 PARKING ZONE</option>
                  <option value="LIBRARY">📚 LIBRARY</option>
                  <option value="GATE">🚪 GATE (Main Entrance)</option>
                  <option value="CAFETERIA">☕ CAFETERIA / CANTEEN</option>
                  <option value="LAB">🔬 LAB</option>
                  <option value="OTHER">📍 OTHER / ROAD JUNCTION</option>
                </select>
              </div>

              {/* Normalized Coordinates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">X Coordinate (0–1000)</label>
                  <input 
                    type="number" 
                    step="1" 
                    min="0"
                    max="1000"
                    value={locX} 
                    onChange={e => setLocX(e.target.value)} 
                    required 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none focus:border-blue-500" 
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Y Coordinate (0–700)</label>
                  <input 
                    type="number" 
                    step="1" 
                    min="0"
                    max="700"
                    value={locY} 
                    onChange={e => setLocY(e.target.value)} 
                    required 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none focus:border-blue-500" 
                  />
                </div>
              </div>

              {/* Capacity and Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Capacity</label>
                  <input 
                    type="number" 
                    value={locCapacity} 
                    onChange={e => setLocCapacity(e.target.value)} 
                    placeholder="e.g. 500"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-500" 
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select 
                    value={locStatus} 
                    onChange={e => setLocStatus(e.target.value)} 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-blue-500"
                  >
                    <option value="AVAILABLE">🟢 AVAILABLE</option>
                    <option value="OCCUPIED">🔴 OCCUPIED</option>
                    <option value="MAINTENANCE">🟡 MAINTENANCE</option>
                    <option value="CLOSED">⚪ CLOSED</option>
                  </select>
                </div>
              </div>

              {/* Parking Specific Fields */}
              {locType === 'PARKING' && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-sky-50 rounded-2xl border border-sky-100">
                  <div>
                    <label className="block font-bold text-sky-800 mb-1">Available Spaces</label>
                    <input 
                      type="number" 
                      value={locAvailableSpaces} 
                      onChange={e => setLocAvailableSpaces(e.target.value)} 
                      placeholder="e.g. 142"
                      className="w-full p-2 bg-white border border-sky-200 rounded-xl text-xs font-bold text-sky-900" 
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-sky-800 mb-1">Total Spaces</label>
                    <input 
                      type="number" 
                      value={locTotalSpaces} 
                      onChange={e => setLocTotalSpaces(e.target.value)} 
                      placeholder="e.g. 200"
                      className="w-full p-2 bg-white border border-sky-200 rounded-xl text-xs font-bold text-sky-900" 
                    />
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description / Notes</label>
                <textarea 
                  value={locDescription} 
                  onChange={e => setLocDescription(e.target.value)} 
                  placeholder="Facility details, departments housed, etc."
                  rows="2"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500" 
                />
              </div>

              <div className="flex gap-2 pt-3">
                <button 
                  type="submit" 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Save size={16} /> {locId ? 'Update Location' : 'Create Location'}
                </button>
                {locId && (
                  <button 
                    type="button" 
                    onClick={deleteLocation} 
                    className="px-4 bg-red-100 hover:bg-red-200 text-red-600 rounded-2xl font-bold flex items-center justify-center transition-colors"
                    title="Delete Location"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </form>
          )}

          {/* EDGES TAB */}
          {activeTab === 'edges' && (
            <form onSubmit={saveEdge} className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center mb-1">
                <span className="font-black uppercase text-slate-400 tracking-wider text-[10px]">
                  {edgeId ? `Editing Edge #${edgeId}` : 'Add New Campus Path'}
                </span>
                <button 
                  type="button" 
                  onClick={clearEdgeForm} 
                  className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                >
                  <Plus size={14} /> Reset Form
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Source Node ID</label>
                  <input 
                    type="number" 
                    value={edgeSource} 
                    onChange={e => setEdgeSource(e.target.value)} 
                    placeholder="e.g. 1"
                    required 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800" 
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Destination ID</label>
                  <input 
                    type="number" 
                    value={edgeDest} 
                    onChange={e => setEdgeDest(e.target.value)} 
                    placeholder="e.g. 15"
                    required 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800" 
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Physical Distance (meters)</label>
                <input 
                  type="number" 
                  step="1" 
                  value={edgeDist} 
                  onChange={e => setEdgeDist(e.target.value)} 
                  placeholder="e.g. 50"
                  required 
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800" 
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox" 
                  id="edgeOpen" 
                  checked={edgeOpen} 
                  onChange={e => setEdgeOpen(e.target.checked)} 
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500" 
                />
                <label htmlFor="edgeOpen" className="font-bold text-slate-700 cursor-pointer">
                  Path is Open for Walking
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button 
                  type="submit" 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Save size={16} /> Save Path
                </button>
                {edgeId && (
                  <button 
                    type="button" 
                    onClick={deleteEdge} 
                    className="px-4 bg-red-100 hover:bg-red-200 text-red-600 rounded-2xl font-bold flex items-center justify-center transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Main Map Interactive Canvas View */}
      <div className="flex-1 bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden relative min-h-[500px]">
        {locations.length > 0 && (
          <MapContainer 
            locations={locations} 
            edges={edges}
            destinationId={selectedNodeId}
            onSelectLocation={(loc) => handleNodeClick(loc.id)}
            isEditor={true}
            onNodeClick={handleNodeClick}
            onNodeDragEnd={handleNodeDragEnd}
          />
        )}
      </div>
    </div>
  );
}
