import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Navigation2, ZoomIn, ZoomOut, RotateCcw, X, 
  Users, Car, BookOpen, TreePine, Trophy, Coffee, 
  DoorOpen, Building2, Sparkles, CheckCircle2, Clock
} from 'lucide-react';

export function MapContainer({ 
  locations = [], 
  edges = [], 
  routeData = null, 
  manualSourceId = null, 
  destinationId = null,
  targetRoom = null, 
  sourceRoom = null,
  buildingName = null,
  onSelectLocation = null,
  onStartNavigateTo = null,
  isEditor = false,
  onNodeClick = null,
  onNodeDragEnd = null
}) {
  const [selectedLocId, setSelectedLocId] = useState(null);
  const [hoveredLocId, setHoveredLocId] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });
  const [showLegend, setShowLegend] = useState(false);

  const containerRef = useRef(null);

  // Set selected location if coming from props
  useEffect(() => {
    if (destinationId) {
      setSelectedLocId(Number(destinationId));
    }
  }, [destinationId]);

  // Compute dynamic bounding box to guarantee NO building is ever clipped
  const bounds = useMemo(() => {
    if (!locations || locations.length === 0) {
      return { minX: 0, minY: 0, width: 1000, height: 700 };
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    locations.forEach(loc => {
      if (loc.x < minX) minX = loc.x;
      if (loc.y < minY) minY = loc.y;
      if (loc.x > maxX) maxX = loc.x;
      if (loc.y > maxY) maxY = loc.y;
    });

    const paddingX = Math.max((maxX - minX) * 0.12, 100);
    const paddingY = Math.max((maxY - minY) * 0.12, 80);

    return {
      minX: Math.round(minX - paddingX),
      minY: Math.round(minY - paddingY),
      width: Math.round((maxX - minX) + paddingX * 2),
      height: Math.round((maxY - minY) + paddingY * 2)
    };
  }, [locations]);

  // Active route node IDs
  const routeNodeIds = useMemo(() => {
    if (routeData && routeData.reachable && routeData.path_ids) {
      return routeData.path_ids;
    }
    return [];
  }, [routeData]);

  // Edges on active route
  const routeEdgesSet = useMemo(() => {
    const set = new Set();
    if (routeNodeIds.length > 1) {
      for (let i = 0; i < routeNodeIds.length - 1; i++) {
        const u = routeNodeIds[i];
        const v = routeNodeIds[i + 1];
        set.add(`${Math.min(u, v)}-${Math.max(u, v)}`);
      }
    }
    return set;
  }, [routeNodeIds]);

  const isRouteEdge = (u, v) => routeEdgesSet.has(`${Math.min(u, v)}-${Math.max(u, v)}`);

  // Fast map lookup
  const locMap = useMemo(() => {
    const map = new Map();
    locations.forEach(loc => map.set(loc.id, loc));
    return map;
  }, [locations]);

  // Selected location details
  const selectedLocation = useMemo(() => {
    if (!selectedLocId) return null;
    return locMap.get(selectedLocId) || null;
  }, [selectedLocId, locMap]);

  // Pan & Zoom handlers
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev * 1.25, 2.8));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev * 0.8, 0.7));
  const handleResetView = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const handleMouseDown = (e) => {
    if (e.target.tagName === 'svg' || e.target.id === 'map-canvas-bg') {
      setIsPanning(true);
      setStartPan({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    }
  };

  const handleMouseMove = (e) => {
    if (isPanning) {
      setPanOffset({
        x: e.clientX - startPan.x,
        y: e.clientY - startPan.y
      });
    } else if (isEditor && selectedLocId && containerRef.current && e.buttons === 1) {
      const rect = containerRef.current.getBoundingClientRect();
      const clickX = bounds.minX + ((e.clientX - rect.left - panOffset.x) / (rect.width * zoomLevel)) * bounds.width;
      const clickY = bounds.minY + ((e.clientY - rect.top - panOffset.y) / (rect.height * zoomLevel)) * bounds.height;
      if (onNodeDragEnd) {
        onNodeDragEnd(selectedLocId, Math.round(clickX), Math.round(clickY));
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleEntityClick = (loc, e) => {
    e.stopPropagation();
    setSelectedLocId(loc.id);
    if (onSelectLocation) onSelectLocation(loc);
    if (onNodeClick) onNodeClick(loc.id);
  };

  const handleNavigateClick = (locId) => {
    if (onStartNavigateTo) {
      onStartNavigateTo(locId);
    }
  };

  // Helper to get building badge styling
  const getEntityStyle = (loc) => {
    const isDest = routeNodeIds.length > 0 && routeNodeIds[routeNodeIds.length - 1] === loc.id;
    const isStart = manualSourceId && Number(manualSourceId) === loc.id;
    const isSelected = selectedLocId === loc.id;

    let baseBg = "#ffffff";
    let baseBorder = "#cbd5e1";
    let badgeBg = "#4f46e5";
    let badgeText = "#ffffff";
    let icon = <Building2 size={16} className="text-indigo-600" />;

    const type = loc.type || loc.location_type;

    switch (type) {
      case 'BUILDING':
        baseBg = "#ffffff";
        baseBorder = "#6366f1";
        badgeBg = "#4f46e5";
        icon = <Building2 size={15} className="text-indigo-600" />;
        break;
      case 'AUDITORIUM':
        baseBg = "#faf5ff";
        baseBorder = "#9333ea";
        badgeBg = "#7e22ce";
        icon = <Sparkles size={15} className="text-purple-600" />;
        break;
      case 'SEMINAR_HALL':
        baseBg = "#f0fdfa";
        baseBorder = "#0d9488";
        badgeBg = "#0f766e";
        icon = <Sparkles size={15} className="text-teal-600" />;
        break;
      case 'GARDEN':
        baseBg = "#f0fdf4";
        baseBorder = "#22c55e";
        badgeBg = "#15803d";
        icon = <TreePine size={15} className="text-emerald-600" />;
        break;
      case 'PLAYGROUND':
        baseBg = "#ecfdf5";
        baseBorder = "#10b981";
        badgeBg = "#047857";
        icon = <Trophy size={15} className="text-green-600" />;
        break;
      case 'PARKING':
        baseBg = "#f1f5f9";
        baseBorder = "#0284c7";
        badgeBg = "#0369a1";
        icon = <Car size={15} className="text-sky-600" />;
        break;
      case 'LIBRARY':
        baseBg = "#fffbeb";
        baseBorder = "#d97706";
        badgeBg = "#b45309";
        icon = <BookOpen size={15} className="text-amber-600" />;
        break;
      case 'GATE':
        baseBg = "#ecfdf5";
        baseBorder = "#16a34a";
        badgeBg = "#15803d";
        icon = <DoorOpen size={15} className="text-emerald-700" />;
        break;
      case 'CAFETERIA':
        baseBg = "#fff7ed";
        baseBorder = "#ea580c";
        badgeBg = "#c2410c";
        icon = <Coffee size={15} className="text-orange-600" />;
        break;
      default:
        baseBg = "#ffffff";
        baseBorder = "#94a3b8";
        badgeBg = "#64748b";
        icon = <Building2 size={15} className="text-slate-600" />;
        break;
    }

    if (isDest) {
      baseBorder = "#ef4444";
      badgeBg = "#dc2626";
    } else if (isStart) {
      baseBorder = "#22c55e";
      badgeBg = "#16a34a";
    } else if (isSelected) {
      baseBorder = "#3b82f6";
    }

    return { baseBg, baseBorder, badgeBg, badgeText, icon, isDest, isStart, isSelected };
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full min-h-[550px] bg-[#f8fafc] overflow-hidden select-none flex flex-col"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
    >
      {/* Zoom / Reset / Legend Controls */}
      <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-md border border-slate-200 p-1 flex flex-col gap-1">
          <button 
            type="button" 
            onClick={handleZoomIn} 
            title="Zoom In"
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-700 transition-colors"
          >
            <ZoomIn size={18} />
          </button>
          <button 
            type="button" 
            onClick={handleZoomOut} 
            title="Zoom Out"
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-700 transition-colors"
          >
            <ZoomOut size={18} />
          </button>
          <button 
            type="button" 
            onClick={handleResetView} 
            title="Reset View"
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-700 transition-colors"
          >
            <RotateCcw size={18} />
          </button>
        </div>

        <button 
          type="button"
          onClick={() => setShowLegend(prev => !prev)}
          className="bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
        >
          {showLegend ? 'Hide Legend' : 'Show Legend'}
        </button>
      </div>

      {/* Optional Collapsible Legend */}
      {showLegend && (
        <div className="absolute top-16 right-4 z-20 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-3 shadow-xl text-xs max-w-[210px]">
          <h4 className="font-black text-slate-700 uppercase tracking-wider text-[10px] pb-1.5 mb-1.5 border-b border-slate-100">
            Campus Legend
          </h4>
          <div className="space-y-1.5 text-[11px] font-semibold text-slate-600">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-indigo-100 border border-indigo-600"></span> <span>🏢 Academic Buildings</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-purple-100 border border-purple-600"></span> <span>🎭 Sharad Arena</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-teal-100 border border-teal-600"></span> <span>🏛 New Seminar Hall</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-600"></span> <span>🌳 Campus Garden</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-green-100 border border-green-600"></span> <span>🏟 VIT Playground</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-sky-100 border border-sky-600"></span> <span>🅿 Parking Zones</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-100 border border-amber-600"></span> <span>📚 VIT Library</span></div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-emerald-500 border border-emerald-700"></span> <span>🚪 Main Gate</span></div>
          </div>
        </div>
      )}

      {/* Main SVG Canvas */}
      <div 
        className="flex-1 w-full h-full relative"
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
          transformOrigin: '50% 50%',
          transition: isPanning ? 'none' : 'transform 0.15s ease-out'
        }}
      >
        <svg 
          viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
          className="w-full h-full select-none"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Architectural Micro-Grid Pattern */}
            <pattern id="campus-grid-pattern" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#f1f5f9" strokeWidth="1" />
              <circle cx="0" cy="0" r="1.5" fill="#e2e8f0" />
            </pattern>

            {/* Glowing Drop Shadows */}
            <filter id="card-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#0f172a" floodOpacity="0.08" />
            </filter>
            <filter id="route-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#3b82f6" floodOpacity="0.6" />
            </filter>
            <filter id="dest-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#ef4444" floodOpacity="0.5" />
            </filter>

            {/* Dash animation for active route */}
            <style>{`
              @keyframes dashFlow {
                from { stroke-dashoffset: 24; }
                to { stroke-dashoffset: 0; }
              }
              .active-route-dash {
                animation: dashFlow 1.2s linear infinite;
              }
              @keyframes pulsePin {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-4px); }
              }
              .pulse-pin-icon {
                animation: pulsePin 1.8s ease-in-out infinite;
              }
            `}</style>
          </defs>

          {/* Clean Neutral Background Canvas */}
          <rect 
            id="map-canvas-bg" 
            x={bounds.minX} 
            y={bounds.minY} 
            width={bounds.width} 
            height={bounds.height} 
            fill="#f8fafc" 
          />
          <rect 
            x={bounds.minX} 
            y={bounds.minY} 
            width={bounds.width} 
            height={bounds.height} 
            fill="url(#campus-grid-pattern)" 
          />

          {/* 1. CLEAN WALKWAYS (Neutral Pedestrian Connections) */}
          {edges.map(edge => {
            const source = locMap.get(edge.source_id);
            const dest = locMap.get(edge.destination_id);
            if (!source || !dest) return null;
            if (isRouteEdge(edge.source_id, edge.destination_id)) return null;

            return (
              <g key={`edge-${edge.id}`}>
                <line 
                  x1={source.x} y1={source.y}
                  x2={dest.x} y2={dest.y}
                  stroke="#e2e8f0"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <line 
                  x1={source.x} y1={source.y}
                  x2={dest.x} y2={dest.y}
                  stroke={edge.is_open ? "#cbd5e1" : "#fca5a5"}
                  strokeWidth={edge.is_open ? 2 : 1.5}
                  strokeDasharray={edge.is_open ? "5 5" : "2 2"}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* 2. ACTIVE NAVIGATION ROUTE */}
          {edges.map(edge => {
            if (!isRouteEdge(edge.source_id, edge.destination_id)) return null;
            const source = locMap.get(edge.source_id);
            const dest = locMap.get(edge.destination_id);
            if (!source || !dest) return null;

            return (
              <g key={`route-edge-${edge.id}`}>
                {/* Outer Electric Glow */}
                <line 
                  x1={source.x} y1={source.y} 
                  x2={dest.x} y2={dest.y} 
                  stroke="#3b82f6" 
                  strokeWidth="14" 
                  opacity="0.3" 
                  strokeLinecap="round" 
                  filter="url(#route-glow)"
                />
                {/* Solid Core Path */}
                <line 
                  x1={source.x} y1={source.y} 
                  x2={dest.x} y2={dest.y} 
                  stroke="#2563eb" 
                  strokeWidth="5" 
                  strokeLinecap="round" 
                />
                {/* Animated Directional Walking Dashes */}
                <line 
                  x1={source.x} y1={source.y} 
                  x2={dest.x} y2={dest.y} 
                  stroke="#ffffff" 
                  strokeWidth="2.5" 
                  strokeDasharray="6 6" 
                  strokeLinecap="round" 
                  className="active-route-dash"
                />
              </g>
            );
          })}

          {/* 3. CAMPUS BUILDINGS & LANDMARK ENTITIES */}
          {locations.map(loc => {
            const locType = loc.type || loc.location_type;

            // In non-editor mode, render internal walkway junctions as minimal clean waypoints
            if (locType === 'OTHER') {
              if (isEditor) {
                return (
                  <g 
                    key={`junction-${loc.id}`}
                    transform={`translate(${loc.x}, ${loc.y})`}
                    className="cursor-pointer"
                    onClick={(e) => handleEntityClick(loc, e)}
                  >
                    <circle r="6" fill="#94a3b8" stroke="#ffffff" strokeWidth="2" />
                    <text y="-8" fontSize="8" textAnchor="middle" fill="#64748b" fontWeight="600">{loc.name}</text>
                  </g>
                );
              }
              const isJunctionOnRoute = routeNodeIds.includes(loc.id);
              return (
                <circle 
                  key={`junction-${loc.id}`} 
                  cx={loc.x} cy={loc.y} 
                  r={isJunctionOnRoute ? "4" : "2.5"} 
                  fill={isJunctionOnRoute ? "#2563eb" : "#cbd5e1"} 
                  stroke="#ffffff" 
                  strokeWidth="1.5"
                />
              );
            }

            const { baseBg, baseBorder, badgeBg, isDest, isStart, isSelected } = getEntityStyle(loc);
            const isHovered = hoveredLocId === loc.id;

            // Proportional dimensions based on entity importance
            let bWidth = 124;
            let bHeight = 62;
            let bRadius = 12;

            if (loc.id === 4 || loc.name.includes("Building 3")) { // Main Central Complex B3
              bWidth = 142;
              bHeight = 70;
            } else if (locType === 'AUDITORIUM') { // Sharad Arena
              bWidth = 138;
              bHeight = 66;
            } else if (locType === 'GATE') {
              bWidth = 98;
              bHeight = 46;
            } else if (locType === 'SEMINAR_HALL') {
              bWidth = 126;
              bHeight = 60;
            } else if (locType === 'LIBRARY') {
              bWidth = 120;
              bHeight = 58;
            } else if (locType === 'GARDEN' || locType === 'PLAYGROUND') {
              bWidth = 122;
              bHeight = 54;
            } else if (locType === 'PARKING' || locType === 'CAFETERIA') {
              bWidth = 114;
              bHeight = 52;
            }

            // Clean concise title extraction
            let cleanTitle = loc.name;
            if (loc.name.includes('Building 1')) cleanTitle = 'DESH';
            else if (loc.name.includes('Building 2')) cleanTitle = 'CSE (AIDS)';
            else if (loc.name.includes('Building 3')) cleanTitle = 'CSE (AI)';
            else if (loc.name.includes('Building 4')) cleanTitle = 'CSE-AIML';
            else if (locType === 'AUDITORIUM') cleanTitle = 'Sharad Arena';
            else if (locType === 'GATE') cleanTitle = 'Main Gate';
            else if (locType === 'GARDEN') cleanTitle = 'Campus Lawn';
            else if (locType === 'PLAYGROUND') cleanTitle = 'VIT Playground';
            else if (locType === 'CAFETERIA') cleanTitle = 'VIT Canteen';

            // Top badge text
            let badgeText = loc.building_number ? `BUILDING ${loc.building_number}` : locType;
            if (locType === 'AUDITORIUM') badgeText = 'AUDITORIUM';
            if (locType === 'SEMINAR_HALL') badgeText = 'SEMINAR HALL';
            if (locType === 'GATE') badgeText = 'ENTRANCE';

            return (
              <g
                key={`entity-${loc.id}`}
                transform={`translate(${loc.x}, ${loc.y})`}
                className="cursor-pointer transition-transform duration-200"
                onMouseEnter={() => setHoveredLocId(loc.id)}
                onMouseLeave={() => setHoveredLocId(null)}
                onClick={(e) => handleEntityClick(loc, e)}
              >
                {/* Active Selection Glow Ring */}
                {(isSelected || isDest || isStart) && (
                  <rect 
                    x={-bWidth / 2 - 6} y={-bHeight / 2 - 6} 
                    width={bWidth + 12} height={bHeight + 12} 
                    rx={bRadius + 4} 
                    fill={isDest ? "#ef4444" : isStart ? "#10b981" : "#3b82f6"} 
                    opacity="0.25"
                    className="animate-pulse"
                  />
                )}

                {/* Soft Card Shadow */}
                <rect 
                  x={-bWidth / 2} y={-bHeight / 2 + 3} 
                  width={bWidth} height={bHeight} 
                  rx={bRadius} 
                  fill="#0f172a" 
                  opacity="0.08" 
                />

                {/* Main Architectural Card Body */}
                <rect 
                  x={-bWidth / 2} y={-bHeight / 2} 
                  width={bWidth} height={bHeight} 
                  rx={bRadius} 
                  fill={baseBg} 
                  stroke={baseBorder} 
                  strokeWidth={isSelected || isDest || isStart ? "2.6" : isHovered ? "2.2" : "1.6"} 
                  filter="url(#card-shadow)"
                  className="transition-all"
                />

                {/* Top Badge Tag */}
                <g transform={`translate(0, ${-bHeight / 2 + 13})`}>
                  <rect 
                    x={-38} y="-8" width="76" height="16" rx="8" 
                    fill={isDest ? "#ef4444" : isStart ? "#10b981" : badgeBg} 
                  />
                  <text x="0" y="3.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#ffffff" letterSpacing="0.4">
                    {isDest ? "DESTINATION" : isStart ? "START POINT" : badgeText}
                  </text>
                </g>

                {/* Main Name Label */}
                <text 
                  x="0" 
                  y={locType === 'GATE' ? 8 : 2} 
                  textAnchor="middle" 
                  fontSize={cleanTitle.length > 14 ? "10" : "11"} 
                  fontWeight="800" 
                  fill="#0f172a"
                >
                  {cleanTitle}
                </text>

                {/* Subtitle / Key Stat Indicator */}
                {locType === 'BUILDING' && (
                  <text x="0" y="16" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#64748b">
                    {loc.classrooms_count || 4} Rooms • Available
                  </text>
                )}
                {locType === 'AUDITORIUM' && (
                  <text x="0" y="16" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#7e22ce">
                    500 Seats • Main Venue
                  </text>
                )}
                {locType === 'SEMINAR_HALL' && (
                  <text x="0" y="15" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0f766e">
                    150 Seats • Executive
                  </text>
                )}
                {locType === 'LIBRARY' && (
                  <text x="0" y="15" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#b45309">
                    Digital Resource Center
                  </text>
                )}
                {locType === 'PARKING' && (
                  <text x="0" y="15" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0369a1">
                    {loc.available_spaces || 142} / {loc.total_spaces || 200} Free
                  </text>
                )}
                {locType === 'GARDEN' && (
                  <text x="0" y="15" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#15803d">
                    Central Green Area
                  </text>
                )}
                {locType === 'PLAYGROUND' && (
                  <text x="0" y="15" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#047857">
                    Sports & Athletics Field
                  </text>
                )}
                {locType === 'CAFETERIA' && (
                  <text x="0" y="15" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#c2410c">
                    Campus Food Court
                  </text>
                )}

                {/* Floating Destination Pin Beacon */}
                {isDest && (
                  <g transform={`translate(0, ${-bHeight / 2 - 18})`} className="pulse-pin-icon">
                    <circle r="12" fill="#ef4444" opacity="0.3" className="animate-ping" />
                    <rect x="-36" y="-12" width="72" height="20" rx="10" fill="#ef4444" />
                    <text x="0" y="2" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#ffffff">
                      📍 ARRIVE
                    </text>
                    <polygon points="-5,8 5,8 0,14" fill="#ef4444" />
                  </g>
                )}

                {/* Floating Start Pin Beacon */}
                {isStart && !isDest && (
                  <g transform={`translate(0, ${-bHeight / 2 - 18})`} className="pulse-pin-icon">
                    <circle r="12" fill="#10b981" opacity="0.3" className="animate-ping" />
                    <rect x={sourceRoom ? "-60" : "-32"} y="-12" width={sourceRoom ? "120" : "64"} height="20" rx="10" fill="#10b981" />
                    <text x="0" y="2" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#ffffff">
                      {sourceRoom ? `🟢 Room ${sourceRoom} (Fl ${sourceRoom[1]})` : `🟢 START`}
                    </text>
                    <polygon points="-5,8 5,8 0,14" fill="#10b981" />
                  </g>
                )}

                {/* Target Classroom Floating Marker */}
                {isDest && targetRoom && (
                  <g transform={`translate(0, ${-bHeight / 2 - 40})`}>
                    <rect x="-65" y="-12" width="130" height="24" rx="12" fill="#0f172a" stroke="#3b82f6" strokeWidth="1.5" />
                    <text x="0" y="3.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#ffffff">
                      🎯 Room {targetRoom} • Fl {targetRoom[1]} (Cl {targetRoom.slice(2)})
                    </text>
                    <polygon points="-5,12 5,12 0,17" fill="#0f172a" />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Floating Modern Information Card */}
      {selectedLocation && (
        <div className="absolute bottom-4 right-4 z-30 max-w-sm w-full bg-white/95 backdrop-blur-xl border border-slate-200 rounded-3xl p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-250">
          <div className="flex items-start justify-between pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className={`p-2 rounded-2xl ${
                selectedLocation.type === 'BUILDING' ? 'bg-indigo-100 text-indigo-600' :
                selectedLocation.type === 'AUDITORIUM' ? 'bg-purple-100 text-purple-600' :
                selectedLocation.type === 'GARDEN' ? 'bg-emerald-100 text-emerald-600' :
                selectedLocation.type === 'PLAYGROUND' ? 'bg-green-100 text-green-600' :
                selectedLocation.type === 'PARKING' ? 'bg-sky-100 text-sky-600' :
                selectedLocation.type === 'LIBRARY' ? 'bg-amber-100 text-amber-600' :
                selectedLocation.type === 'GATE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
              }`}>
                {selectedLocation.type === 'BUILDING' && <Building2 size={20} />}
                {selectedLocation.type === 'AUDITORIUM' && <Sparkles size={20} />}
                {selectedLocation.type === 'GARDEN' && <TreePine size={20} />}
                {selectedLocation.type === 'PLAYGROUND' && <Trophy size={20} />}
                {selectedLocation.type === 'PARKING' && <Car size={20} />}
                {selectedLocation.type === 'LIBRARY' && <BookOpen size={20} />}
                {selectedLocation.type === 'GATE' && <DoorOpen size={20} />}
                {selectedLocation.type === 'CAFETERIA' && <Coffee size={20} />}
                {!['BUILDING','AUDITORIUM','GARDEN','PLAYGROUND','PARKING','LIBRARY','GATE','CAFETERIA'].includes(selectedLocation.type) && <Building2 size={20} />}
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-sm leading-tight">{selectedLocation.name}</h3>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                  {selectedLocation.building_number ? `Building ${selectedLocation.building_number}` : selectedLocation.type || 'Campus Facility'}
                </span>
              </div>
            </div>
            <button 
              type="button" 
              onClick={() => setSelectedLocId(null)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <p className="text-xs text-slate-600 font-medium mt-2 leading-relaxed">
            {selectedLocation.description || 'Smart Campus Landmark.'}
          </p>

          {/* Academic Building details */}
          {selectedLocation.type === 'BUILDING' && (
            <div className="grid grid-cols-3 gap-2 mt-3 bg-slate-50 p-2 rounded-2xl border border-slate-100 text-center">
              <div>
                <div className="text-[9px] font-bold text-slate-400 uppercase">Rooms</div>
                <div className="text-xs font-black text-slate-800">{selectedLocation.classrooms_count || 24}</div>
              </div>
              <div>
                <div className="text-[9px] font-bold text-slate-400 uppercase">Labs</div>
                <div className="text-xs font-black text-slate-800">{selectedLocation.labs_count || 8}</div>
              </div>
              <div>
                <div className="text-[9px] font-bold text-slate-400 uppercase">Available</div>
                <div className="text-xs font-black text-emerald-600">{selectedLocation.available_rooms_count || 6}</div>
              </div>
            </div>
          )}

          {/* Auditorium details */}
          {selectedLocation.type === 'AUDITORIUM' && (
            <div className="mt-3 bg-purple-50/80 p-2.5 rounded-2xl border border-purple-100 text-xs space-y-1">
              <div className="flex justify-between items-center text-purple-900 font-bold">
                <span>Capacity:</span>
                <span className="font-black">500 Seats</span>
              </div>
              <div className="flex justify-between items-center text-purple-700 text-[11px]">
                <span>Status:</span>
                <span className="bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded-full text-[10px]">🟢 AVAILABLE</span>
              </div>
            </div>
          )}

          {/* Parking details */}
          {selectedLocation.type === 'PARKING' && (
            <div className="mt-3 bg-sky-50 p-2.5 rounded-2xl border border-sky-100 flex items-center justify-between text-xs">
              <div>
                <span className="text-[9px] uppercase font-bold text-sky-600 block">Spaces Available</span>
                <span className="text-sm font-black text-sky-900">{selectedLocation.available_spaces || 142} / {selectedLocation.total_spaces || 200}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700">
                🟢 Available
              </span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 mt-3.5">
            <button
              type="button"
              onClick={() => handleNavigateClick(selectedLocation.id)}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <Navigation2 size={13} /> Navigate Here
            </button>
            {selectedLocation.type === 'BUILDING' && (
              <a
                href="/student/classrooms"
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center transition-colors"
              >
                Find Room
              </a>
            )}
            {selectedLocation.type === 'AUDITORIUM' && (
              <a
                href="/student/auditorium"
                className="bg-purple-100 hover:bg-purple-200 text-purple-700 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center transition-colors"
              >
                Schedule
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
