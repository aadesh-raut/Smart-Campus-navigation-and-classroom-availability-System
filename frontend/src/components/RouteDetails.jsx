import { Info, BarChart2, Activity, ShieldAlert, ArrowRight } from 'lucide-react';

export function RouteDetails({ routeDetails }) {
  if (!routeDetails || routeDetails.length === 0) {
    return null;
  }

  return (
    <details className="group cursor-pointer bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm transition-all hover:shadow-md">
      <summary className="px-6 py-4 flex items-center font-bold text-gray-800 select-none bg-gray-50 group-open:bg-gray-100 transition-colors list-none">
        <Info size={18} className="mr-3 text-blue-600" />
        Advanced Technical Details
        <div className="ml-auto transform transition-transform group-open:rotate-180 text-gray-400">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </div>
      </summary>
      
      <div className="p-6 bg-white space-y-4 max-h-[400px] overflow-y-auto">
        <p className="text-sm text-gray-500 mb-6 flex items-center bg-blue-50 p-3 rounded-lg border border-blue-100">
          <BarChart2 size={16} className="mr-2 text-blue-500" />
          The pathfinding algorithm determines edge costs dynamically.
        </p>
        
        {routeDetails.map((detail, idx) => (
          <div key={idx} className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex flex-col gap-3">
            <div className="font-bold text-gray-800 flex items-center flex-wrap gap-2 text-sm">
              <span className="bg-white px-2 py-1 rounded border shadow-sm">{detail.from}</span> 
              <ArrowRight size={14} className="text-gray-400" />
              <span className="bg-white px-2 py-1 rounded border shadow-sm">{detail.to}</span>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white p-2 rounded-lg border border-gray-100 flex flex-col justify-center">
                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Distance</span>
                <span className="font-mono text-sm font-bold text-gray-700">{detail.distance}m</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-gray-100 flex flex-col justify-center">
                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Crowd</span>
                <span className="font-mono text-sm font-bold text-orange-600 flex items-center">
                  <Activity size={12} className="mr-1" />{detail.factors.crowd.toFixed(1)}x
                </span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-gray-100 flex flex-col justify-center">
                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Accessibility</span>
                <span className="font-mono text-sm font-bold text-purple-600 flex items-center">
                  <ShieldAlert size={12} className="mr-1" />{detail.factors.accessibility.toFixed(1)}x
                </span>
              </div>
              <div className="bg-blue-50 p-2 rounded-lg border border-blue-100 flex flex-col justify-center">
                <span className="text-[10px] uppercase font-bold text-blue-400 tracking-wider">Final Cost</span>
                <span className="font-mono text-sm font-black text-blue-700">{detail.cost.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
