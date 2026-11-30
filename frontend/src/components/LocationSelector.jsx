import React from 'react';

export function LocationSelector({ 
  label, 
  value, 
  onChange, 
  locations = [], 
  rooms = [], 
  placeholder = "Select location or classroom..." 
}) {
  // Separate academic buildings vs other campus facilities
  const academicBuildings = locations.filter(l => l.type === 'BUILDING' || l.location_type === 'BUILDING');
  const campusFacilities = locations.filter(l => l.type !== 'BUILDING' && l.location_type !== 'BUILDING' && l.type !== 'OTHER');

  // Group rooms by building
  const roomsByBuilding = {
    1: { name: "Building 1 — DESG Building", rooms: [] },
    2: { name: "Building 2 — CSE (AIDS)", rooms: [] },
    3: { name: "Building 3 — CSE (AI)", rooms: [] },
    4: { name: "Building 4 — CSE (AI&ML)", rooms: [] }
  };

  rooms.forEach(r => {
    const bNum = r.building_number;
    if (roomsByBuilding[bNum]) {
      roomsByBuilding[bNum].rooms.push(r);
    }
  });

  // Find currently selected room metadata if any
  let selectedRoomMeta = null;
  if (typeof value === 'string' && value.startsWith('room:')) {
    const rName = value.replace('room:', '');
    selectedRoomMeta = rooms.find(r => r.room === rName) || null;
  }

  const handleSelectChange = (e) => {
    const rawVal = e.target.value;
    if (rawVal.startsWith('room:')) {
      const roomNum = rawVal.replace('room:', '');
      const roomObj = rooms.find(r => r.room === roomNum);
      const locId = roomObj ? roomObj.location_id : null;
      onChange(rawVal, {
        type: 'room',
        room: roomNum,
        locationId: locId,
        buildingNumber: roomObj?.building_number,
        buildingName: roomObj?.building_name,
        floor: roomObj?.floor,
        classNumber: roomObj?.class_number
      });
    } else {
      const locId = Number(rawVal.replace('loc:', ''));
      const locObj = locations.find(l => l.id === locId);
      onChange(rawVal, {
        type: 'location',
        room: null,
        locationId: locId,
        buildingNumber: locObj?.building_number,
        buildingName: locObj?.name
      });
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
          {label}
        </label>
        {selectedRoomMeta && (
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            {selectedRoomMeta.floor_label} • {selectedRoomMeta.class_label}
          </span>
        )}
      </div>

      <div className="relative">
        <select 
          value={value}
          onChange={handleSelectChange}
          className="w-full bg-white border border-slate-200 hover:border-blue-400 focus:border-blue-500 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 outline-none transition-all appearance-none shadow-sm cursor-pointer pr-10"
        >
          <option value="" disabled className="text-slate-400 font-medium">{placeholder}</option>
          
          {/* 1. Main Campus Landmarks & Facilities */}
          <optgroup label="📍 Campus Landmarks & Entrances" className="font-black text-slate-900 bg-slate-100">
            {campusFacilities.map(loc => (
              <option key={`loc-${loc.id}`} value={`loc:${loc.id}`} className="font-semibold text-slate-700 bg-white">
                {loc.name} {loc.type ? `(${loc.type.toLowerCase()})` : ''}
              </option>
            ))}
          </optgroup>

          {/* 2. Academic Buildings (General Building Target) */}
          <optgroup label="🏢 Academic Buildings (Full Building)" className="font-black text-slate-900 bg-slate-100">
            {academicBuildings.map(loc => (
              <option key={`bldg-${loc.id}`} value={`loc:${loc.id}`} className="font-semibold text-slate-700 bg-white">
                {loc.name}
              </option>
            ))}
          </optgroup>

          {/* 3. Classrooms grouped by Building */}
          {Object.entries(roomsByBuilding).map(([bNum, bData]) => (
            bData.rooms.length > 0 && (
              <optgroup 
                key={`bldg-rooms-${bNum}`} 
                label={`🚪 ${bData.name} — Classrooms`} 
                className="font-black text-indigo-950 bg-indigo-50/60"
              >
                {bData.rooms.map(r => (
                  <option 
                    key={`room-${r.room}`} 
                    value={`room:${r.room}`} 
                    className="font-medium text-slate-800 bg-white pl-4"
                  >
                    Room {r.room} (Floor {r.floor}, Class {r.class_number})
                  </option>
                ))}
              </optgroup>
            )
          ))}
        </select>
        
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
          </svg>
        </div>
      </div>
    </div>
  );
}

