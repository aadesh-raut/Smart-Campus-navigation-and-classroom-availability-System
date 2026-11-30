import { useState, useEffect, useRef } from 'react';
import { LocationSelector } from './LocationSelector';
import { 
  Navigation, ArrowDownUp, MapPinOff, LocateFixed, StopCircle, 
  Search, X, Building2, UserCheck, DoorOpen, Sparkles, Car, BookOpen, Trophy, TreePine
} from 'lucide-react';
import { navigationApi } from '../services/navigationApi';
import { useAuth } from '../context/AuthContext';

export function NavigationForm({ 
  locations = [], 
  rooms = [],
  onStartNavigation, 
  onStopNavigation, 
  loading, 
  initialDestination, 
  targetRoom: initialTargetRoom, 
  buildingName: initialBuildingName, 
  navState, 
  geoState 
}) {
  const [sourceValue, setSourceValue] = useState('');
  const [sourceId, setSourceId] = useState(null);
  const [sourceRoom, setSourceRoom] = useState(null);
  const [sourceMeta, setSourceMeta] = useState(null);

  const [destValue, setDestValue] = useState('');
  const [destinationId, setDestinationId] = useState(null);
  const [destinationRoom, setDestinationRoom] = useState(initialTargetRoom || null);
  const [destMeta, setDestMeta] = useState(null);

  const activeTargetRoom = destinationRoom || initialTargetRoom;
  const activeBuildingName = destMeta?.buildingName || initialBuildingName;

  // Campus Search Bar State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const { token } = useAuth();
  const searchTimeoutRef = useRef(null);

  // Initialize Destination from props if provided
  useEffect(() => {
    if (initialTargetRoom) {
      setDestValue(`room:${initialTargetRoom}`);
      setDestinationRoom(initialTargetRoom);
      const roomObj = rooms.find(r => r.room === initialTargetRoom);
      if (roomObj) {
        setDestinationId(roomObj.location_id);
        setDestMeta({
          floor: roomObj.floor,
          classNumber: roomObj.class_number,
          buildingName: roomObj.building_name
        });
      } else if (initialDestination) {
        setDestinationId(Number(initialDestination));
      }
    } else if (initialDestination) {
      setDestValue(`loc:${initialDestination}`);
      setDestinationId(Number(initialDestination));
      setDestinationRoom(null);
      const locObj = locations.find(l => l.id === Number(initialDestination));
      if (locObj) {
        setDestMeta({ buildingName: locObj.name });
      }
    }
  }, [initialDestination, initialTargetRoom, rooms, locations]);

  // Default starting point: Main Gate (loc:1)
  useEffect(() => {
    if (locations && locations.length > 0 && !sourceValue) {
      const defaultStart = locations.find(l => l.type === 'GATE' || l.location_type === 'GATE') || locations[0];
      if (defaultStart) {
        setSourceValue(`loc:${defaultStart.id}`);
        setSourceId(defaultStart.id);
        setSourceRoom(null);
        setSourceMeta({ buildingName: defaultStart.name });
      }
    }
  }, [locations, sourceValue]);

  // Live campus search with debounce
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    if (!val || !val.trim()) {
      setSearchResults(null);
      setShowSearchResults(false);
      return;
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await navigationApi.searchCampus(val, token);
        setSearchResults(results);
        setShowSearchResults(true);
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);
  };

  const handleSelectSearchResult = (type, item) => {
    setShowSearchResults(false);
    if (type === 'location') {
      setDestValue(`loc:${item.id}`);
      setDestinationId(item.id);
      setDestinationRoom(null);
      setDestMeta({ buildingName: item.name });
      setSearchQuery(item.name);
      if (sourceId && sourceId !== item.id) {
        onStartNavigation(sourceId, item.id, sourceRoom, null);
      }
    } else if (type === 'room') {
      setDestValue(`room:${item.room}`);
      setDestinationId(item.location_id);
      setDestinationRoom(item.room);
      setDestMeta({
        floor: item.floor,
        classNumber: item.class_number || item.room.slice(2),
        buildingName: item.building
      });
      setSearchQuery(`Room ${item.room} (${item.building})`);
      if (sourceId && sourceId !== item.location_id) {
        onStartNavigation(sourceId, item.location_id, sourceRoom, item.room);
      }
    } else if (type === 'faculty') {
      const locId = item.location_id || 4;
      const targetR = item.room || null;
      if (targetR) {
        setDestValue(`room:${targetR}`);
        setDestinationRoom(targetR);
      } else {
        setDestValue(`loc:${locId}`);
        setDestinationRoom(null);
      }
      setDestinationId(locId);
      setSearchQuery(`${item.name} (${item.room ? `Room ${item.room}` : item.department})`);
      if (sourceId && sourceId !== locId) {
        onStartNavigation(sourceId, locId, sourceRoom, targetR);
      }
    }
  };

  const handleSourceChange = (val, meta) => {
    setSourceValue(val);
    setSourceId(meta.locationId);
    setSourceRoom(meta.room);
    setSourceMeta(meta);
  };

  const handleDestChange = (val, meta) => {
    setDestValue(val);
    setDestinationId(meta.locationId);
    setDestinationRoom(meta.room);
    setDestMeta(meta);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (sourceId && destinationId) {
      onStartNavigation(sourceId, destinationId, sourceRoom, destinationRoom);
    }
  };

  const handleSwap = () => {
    const tempVal = sourceValue;
    const tempId = sourceId;
    const tempRoom = sourceRoom;
    const tempMeta = sourceMeta;

    setSourceValue(destValue);
    setSourceId(destinationId);
    setSourceRoom(destinationRoom);
    setSourceMeta(destMeta);

    setDestValue(tempVal);
    setDestinationId(tempId);
    setDestinationRoom(tempRoom);
    setDestMeta(tempMeta);
  };

  const renderLiveStatus = () => {
    if (geoState.permissionState === 'denied') {
      return (
        <div className="bg-red-50 p-4 rounded-2xl border border-red-100 flex items-start gap-3 mb-5">
          <MapPinOff className="text-red-500 shrink-0" size={18} />
          <p className="text-xs text-red-700 font-medium leading-relaxed">
            Location permission disabled. You can select your starting point manually using the selector below.
          </p>
        </div>
      );
    }

    if (geoState.svgCoords && !geoState.svgCoords.insideCampus) {
      return (
        <div className="bg-orange-50 p-3.5 rounded-2xl border border-orange-100 flex items-start gap-3 mb-5">
          <MapPinOff className="text-orange-500 shrink-0" size={18} />
          <p className="text-xs text-orange-700 font-medium">GPS location outside campus bounds. Manual starting point is active.</p>
        </div>
      );
    }

    if (geoState.svgCoords && geoState.svgCoords.insideCampus) {
      return (
        <div className="bg-blue-50 p-3.5 rounded-2xl border border-blue-200 mb-5 shadow-sm">
          <div className="flex items-center gap-2 mb-1.5 text-blue-800 font-bold text-xs">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
            </span>
            <span>LIVE CAMPUS POSITION</span>
          </div>
          <ul className="text-[11px] text-blue-700 space-y-0.5 font-medium">
            <li>Status: Inside Campus Grounds</li>
            <li>Accuracy: {geoState.location?.accuracy ? `${Math.round(geoState.location.accuracy)} m` : 'Estimated'}</li>
          </ul>
        </div>
      );
    }

    return null;
  };

  if (navState === 'NAVIGATING') {
    return (
      <div className="flex flex-col h-full">
        {activeTargetRoom && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl mb-4 text-xs font-bold text-emerald-800 flex items-center justify-between shadow-sm">
            <span>🎯 Target Classroom: Room {activeTargetRoom} {destMeta?.floor ? `(Floor ${destMeta.floor}, Class ${destMeta.classNumber})` : ''}</span>
            <span className="text-[11px] text-emerald-600 font-medium">{activeBuildingName}</span>
          </div>
        )}
        {renderLiveStatus()}
        <button 
          type="button"
          onClick={onStopNavigation}
          className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3.5 px-6 rounded-2xl transition-all shadow-md active:scale-[0.98] flex items-center justify-center h-[52px]"
        >
          <StopCircle size={18} className="mr-2" /> Stop Navigation
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      {/* Target Room alert badge */}
      {activeTargetRoom && (
        <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl mb-4 text-xs font-bold text-indigo-900 flex items-center justify-between shadow-sm">
          <span>🎯 Target Classroom: Room {activeTargetRoom} {destMeta?.floor ? `(Floor ${destMeta.floor}, Class ${destMeta.classNumber})` : ''}</span>
          <span className="text-[11px] text-indigo-600 font-medium">{activeBuildingName}</span>
        </div>
      )}

      {renderLiveStatus()}

      {/* 1. UNIVERSAL CAMPUS SEARCH BAR */}
      <div className="relative mb-5">
        <label className="block text-xs font-black text-slate-700 mb-1.5 uppercase tracking-wider flex items-center justify-between">
          <span>Instant Campus Search</span>
          <span className="text-[10px] text-slate-400 font-medium">Building, Room, Faculty</span>
        </label>
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => { if (searchResults) setShowSearchResults(true); }}
            placeholder="Search e.g. CSE-AIML, 3204, Sharad Arena, Parking..."
            className="w-full bg-white border border-slate-200 focus:border-blue-500 rounded-2xl pl-10 pr-9 py-3 text-xs font-semibold text-slate-800 outline-none shadow-sm transition-all"
          />
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setSearchResults(null); setShowSearchResults(false); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Live Search Results Popup Dropdown */}
        {showSearchResults && searchResults && (
          <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2.5 max-h-[320px] overflow-y-auto space-y-2 animate-in fade-in duration-200">
            {/* Locations Category */}
            {searchResults.locations && searchResults.locations.length > 0 && (
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider px-2 block mb-1">
                  Buildings & Grounds
                </span>
                <div className="space-y-1">
                  {searchResults.locations.map(loc => (
                    <button
                      key={`search-loc-${loc.id}`}
                      type="button"
                      onClick={() => handleSelectSearchResult('location', loc)}
                      className="w-full p-2 hover:bg-indigo-50/70 rounded-xl text-left flex items-center justify-between text-xs transition-colors group"
                    >
                      <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-indigo-600 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-800 group-hover:text-indigo-700">{loc.name}</div>
                          <div className="text-[10px] text-slate-400">{loc.description || loc.type}</div>
                        </div>
                      </div>
                      <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded font-bold">Select</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Classrooms Category */}
            {searchResults.rooms && searchResults.rooms.length > 0 && (
              <div className="pt-1.5 border-t border-slate-100">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider px-2 block mb-1">
                  Classrooms
                </span>
                <div className="space-y-1">
                  {searchResults.rooms.map((r, i) => (
                    <button
                      key={`search-room-${i}`}
                      type="button"
                      onClick={() => handleSelectSearchResult('room', r)}
                      className="w-full p-2 hover:bg-emerald-50/70 rounded-xl text-left flex items-center justify-between text-xs transition-colors group"
                    >
                      <div className="flex items-center gap-2">
                        <DoorOpen size={14} className="text-emerald-600 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-800 group-hover:text-emerald-700">Room {r.room}</div>
                          <div className="text-[10px] text-slate-400">{r.building} • Floor {r.floor}</div>
                        </div>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded font-bold">Go to Room</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Faculty Category */}
            {searchResults.faculties && searchResults.faculties.length > 0 && (
              <div className="pt-1.5 border-t border-slate-100">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider px-2 block mb-1">
                  Faculty & Lectures
                </span>
                <div className="space-y-1">
                  {searchResults.faculties.map((f, i) => (
                    <button
                      key={`search-faculty-${i}`}
                      type="button"
                      onClick={() => handleSelectSearchResult('faculty', f)}
                      className="w-full p-2 hover:bg-blue-50/70 rounded-xl text-left flex items-center justify-between text-xs transition-colors group"
                    >
                      <div className="flex items-center gap-2">
                        <UserCheck size={14} className="text-blue-600 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-800 group-hover:text-blue-700">{f.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {f.upcoming_class ? `${f.upcoming_class.subject} (Room ${f.upcoming_class.room})` : f.department}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold">Navigate</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(!searchResults.locations?.length && !searchResults.rooms?.length && !searchResults.faculties?.length) && (
              <div className="p-3 text-center text-xs text-slate-500 font-medium">
                No matching campus location or classroom found.
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. START POINT & DESTINATION SELECTORS */}
      <div className="relative mb-5">
        <div className="space-y-3.5">
          <LocationSelector 
            label="Start Point (Default: Main Gate)"
            placeholder="Choose starting entrance, building, or room..."
            value={sourceValue}
            onChange={handleSourceChange}
            locations={locations.filter(l => l.type !== 'OTHER')}
            rooms={rooms}
          />
          <LocationSelector 
            label="Destination"
            placeholder="Choose campus building or classroom..."
            value={destValue}
            onChange={handleDestChange}
            locations={locations.filter(l => l.type !== 'OTHER')}
            rooms={rooms}
          />
        </div>
        
        <button 
          type="button"
          onClick={handleSwap}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 mt-0.5 bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300 rounded-full p-2 shadow-sm transition-all active:scale-90 z-10"
          title="Swap start & destination"
        >
          <ArrowDownUp size={15} />
        </button>
      </div>

      {/* Selected Room Confirmation Badges */}
      {(sourceRoom || destinationRoom) && (
        <div className="mb-4 p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col gap-2 text-xs">
          {sourceRoom && (
            <div className="flex items-center justify-between text-slate-700">
              <span className="font-semibold text-slate-500 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Start Room:
              </span>
              <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
                Room {sourceRoom} • Floor {sourceMeta?.floor || sourceRoom[1]} (Class {sourceMeta?.classNumber || sourceRoom.slice(2)})
              </span>
            </div>
          )}
          {destinationRoom && (
            <div className="flex items-center justify-between text-slate-700">
              <span className="font-semibold text-slate-500 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span> Target Room:
              </span>
              <span className="font-bold text-blue-900 bg-blue-50/80 px-2.5 py-1 rounded-lg border border-blue-200 shadow-2xs">
                Room {destinationRoom} • Floor {destMeta?.floor || destinationRoom[1]} (Class {destMeta?.classNumber || destinationRoom.slice(2)})
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3. SUBMIT BUTTON */}
      <button 
        type="submit"
        disabled={loading || !sourceId || !destinationId}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-3.5 px-6 rounded-2xl transition-all shadow-md active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center h-[52px]"
      >
        {loading ? (
          <span className="animate-pulse flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
            Computing Campus Route...
          </span>
        ) : (
          <>
            <Navigation size={18} className="mr-2" />
            Calculate Optimal Route
          </>
        )}
      </button>
    </form>
  );
}
