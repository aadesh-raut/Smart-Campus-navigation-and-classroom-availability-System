import React from 'react';
import { RouteDetails } from './RouteDetails';
import { RouteOff, ChevronRight } from 'lucide-react';

export function RouteResult({ routeData }) {
  if (!routeData) return null;

  if (!routeData.reachable) {
    return (
      <div className="mt-8 border-t border-gray-200 pt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="bg-orange-50 text-orange-800 p-6 rounded-2xl border border-orange-200 text-center shadow-sm">
          <RouteOff size={40} className="mx-auto mb-3 text-orange-500" />
          <h3 className="text-xl font-bold mb-2">No Available Route</h3>
          <p className="text-orange-700 text-sm">There is no accessible path between these locations due to closed roads, disconnected areas, or ongoing maintenance.</p>
        </div>
      </div>
    );
  }

  const directions = routeData.directions || [
    `Start from ${routeData.source}.`,
    "Follow the central campus promenade.",
    `Arrive and enter ${routeData.destination}.`
  ];

  return (
    <div className="mt-6 border-t border-gray-200 pt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Route Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm mb-5">
        <div className="pb-4 border-b border-slate-100 mb-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Campus Route
          </h4>
          <div className="text-lg font-black text-slate-900 flex items-center gap-1.5 mt-0.5">
            <span>{routeData.source}</span>
            <ChevronRight size={16} className="text-slate-400 shrink-0" />
            <span className="text-blue-600">{routeData.destination}</span>
          </div>
        </div>

        {/* Target & Source Classroom Card (if rooms selected) */}
        {(routeData.target_room_info || routeData.source_room_info) && (
          <div className="mb-4 space-y-2">
            {routeData.source_room_info && (
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                    {routeData.source_room_info.room}
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">
                      Departure Classroom
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      {routeData.source_room_info.building_name}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Floor {routeData.source_room_info.floor} • Class {routeData.source_room_info.class_number}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-white text-emerald-800 font-extrabold text-[11px] rounded-lg border border-emerald-200">
                  Floor {routeData.source_room_info.floor}
                </span>
              </div>
            )}

            {routeData.target_room_info && (
              <div className="bg-blue-50/80 border border-blue-200/90 rounded-2xl p-3.5 flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                    {routeData.target_room_info.room}
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase text-blue-800 tracking-wider">
                      Target Classroom Destination
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {routeData.target_room_info.building_name}
                    </div>
                    <div className="text-xs font-semibold text-blue-700">
                      {routeData.target_room_info.floor_label} • {routeData.target_room_info.class_label}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 bg-blue-600 text-white font-extrabold text-xs rounded-lg shadow-sm">
                    Floor {routeData.target_room_info.floor}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Turn-By-Turn Navigation Directions */}
        <div className="space-y-3 pt-2">
          <h5 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center justify-between">
            <span>Turn-by-Turn Directions</span>
            <span className="text-[10px] text-blue-600 font-bold">{directions.length} steps</span>
          </h5>

          <div className="space-y-2.5 relative pl-4 before:absolute before:inset-0 before:left-2 before:h-full before:w-0.5 before:bg-blue-100">
            {directions.map((step, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === directions.length - 1;
              const isIndoorStep = step.includes('[Indoor') || step.includes('[Arrival') || step.includes('Floor') || step.includes('Room');

              return (
                <div 
                  key={idx} 
                  className={`relative flex items-start gap-2.5 text-xs p-2 rounded-xl transition-all ${
                    isIndoorStep 
                      ? isFirst 
                        ? 'bg-emerald-50/70 border border-emerald-200/80 text-emerald-900' 
                        : isLast 
                          ? 'bg-blue-50/80 border border-blue-200/90 text-blue-950 font-bold' 
                          : 'bg-indigo-50/50 border border-indigo-100 text-slate-800'
                      : 'text-slate-700'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border-2 border-white shadow-sm shrink-0 mt-0.5 flex items-center justify-center text-[9px] font-black ${
                    isFirst ? 'bg-emerald-500 text-white' :
                    isLast ? 'bg-blue-600 text-white' : 'bg-slate-400 text-white'
                  }`}>
                    {idx + 1}
                  </div>
                  <div className="flex-1 leading-relaxed">
                    {step}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Advanced Technical Edge Cost Breakdown */}
      <RouteDetails routeDetails={routeData.route_details} />
    </div>
  );
}
