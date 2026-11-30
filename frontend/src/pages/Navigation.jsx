import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { navigationApi } from '../services/navigationApi';
import { NavigationForm } from '../components/NavigationForm';
import { RouteResult } from '../components/RouteResult';
import { MapContainer } from '../components/MapContainer';
import { useLocation } from 'react-router-dom';
import { useGeolocation } from '../hooks/useGeolocation';
import { findNearestNode, isOffRoute } from '../utils/geometry';

export function NavigationPage() {
  const [locations, setLocations] = useState([]);
  const [edges, setEdges] = useState([]);
  const [routeData, setRouteData] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Navigation State Model: IDLE -> NAVIGATING -> ARRIVED
  const [navState, setNavState] = useState('IDLE');
  const [manualSourceId, setManualSourceId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [sourceRoom, setSourceRoom] = useState(null);
  const [destinationRoom, setDestinationRoom] = useState(null);
  
  const { token } = useAuth();
  const locationState = useLocation();
  const initialDestination = locationState.state?.destinationId || '';
  const initialTargetRoom = locationState.state?.targetRoom || locationState.state?.room || null;
  
  const geoState = useGeolocation();
  
  // Ref to hold current state values for the interval without triggering re-renders
  const stateRef = useRef({ navState, routeData, destinationId, manualSourceId, geoState, sourceRoom, destinationRoom });
  
  useEffect(() => {
    stateRef.current = { navState, routeData, destinationId, manualSourceId, geoState, sourceRoom, destinationRoom };
  }, [navState, routeData, destinationId, manualSourceId, geoState, sourceRoom, destinationRoom]);

  useEffect(() => {
    Promise.all([
      navigationApi.getLocations(token),
      navigationApi.getEdges(token),
      navigationApi.getRooms(token).catch(err => {
        console.warn("Campus rooms load notice:", err);
        return [];
      })
    ])
    .then(([locs, edgs, rms]) => {
      setLocations(locs);
      setEdges(edgs);
      setRooms(rms);
      setError(null);

      // Auto-start route calculation if coming from "Navigate Here" or search with targetRoom
      if (initialDestination) {
        const defaultStart = locs.find(l => l.type === 'GATE' || l.location_type === 'GATE') || locs[0];
        if (defaultStart && defaultStart.id !== initialDestination) {
          handleStartNavigationWithLocs(defaultStart.id, initialDestination, null, initialTargetRoom, locs);
        }
      }
    })
    .catch(err => {
      console.warn("Campus map load notice:", err);
    })
    .finally(() => setLoading(false));
  }, [token]);

  const handleStartNavigationWithLocs = async (sourceId, destId, sRoom = null, dRoom = null, locList = locations) => {
    setError(null);
    setRouteData(null);
    setLoading(true);
    setManualSourceId(sourceId);
    setDestinationId(destId);
    setSourceRoom(sRoom);
    setDestinationRoom(dRoom);
    setNavState('NAVIGATING');

    try {
      let activeSourceId = sourceId;
      if (geoState.svgCoords && geoState.svgCoords.insideCampus) {
        const nearest = findNearestNode(geoState.svgCoords, locList);
        if (nearest && nearest.node) {
          activeSourceId = nearest.node.id;
        }
      }

      const data = await navigationApi.getRoute(activeSourceId, destId, token, sRoom, dRoom);
      setRouteData(data);
    } catch (err) {
      setError(err.message);
      setNavState('IDLE');
    } finally {
      setLoading(false);
    }
  };

  const handleStartNavigation = async (sourceId, destId, sRoom = null, dRoom = null) => {
    handleStartNavigationWithLocs(sourceId, destId, sRoom, dRoom, locations);
  };

  const handleStopNavigation = () => {
    setNavState('IDLE');
    setRouteData(null);
  };

  // Dynamic Rerouting & Off-Route Detection Loop
  useEffect(() => {
    const interval = setInterval(async () => {
      const current = stateRef.current;
      
      if (current.navState === 'NAVIGATING' && current.routeData?.path_ids && current.geoState.svgCoords?.insideCampus) {
        const nearest = findNearestNode(current.geoState.svgCoords, locations);
        
        // 1. Destination Arrival Check (within 1.0 SVG unit of destination)
        const destNode = locations.find(l => l.id === current.destinationId);
        if (destNode && nearest.node && nearest.node.id === destNode.id && nearest.distance < 1.0) {
          setNavState('ARRIVED');
          return;
        }
        
        // 2. Off-Route Detection (greater than 1.5 SVG units off current active path)
        if (isOffRoute(current.geoState.svgCoords, current.routeData.path_ids, locations, 1.5)) {
          // Re-route silently
          try {
            if (nearest && nearest.node) {
               const newRoute = await navigationApi.getRoute(nearest.node.id, current.destinationId, token);
               setRouteData(newRoute);
            }
          } catch(e) {
            console.error("Reroute failed", e);
          }
        }
      }
    }, 3000); // Check every 3 seconds to avoid constant API spam
    
    return () => clearInterval(interval);
  }, [locations, token]);

  return (
    <div className="max-w-7xl mx-auto h-full flex flex-col">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Campus Navigation</h1>
          <p className="text-gray-500 text-sm md:text-base">Find the fastest and most accessible routes across campus.</p>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col lg:flex-row h-full min-h-[600px]">
        
        {/* Left Side: Controls & Results */}
        <div className="w-full lg:w-[400px] border-r border-gray-200 bg-gray-50 flex flex-col h-full shrink-0">
          <div className="p-6 overflow-y-auto">
            {error && (
              <div className="mb-6 bg-red-50 text-red-700 p-4 rounded-xl text-sm font-medium border border-red-100">
                {error}
              </div>
            )}

            {locations.length === 0 && loading ? (
              <div className="py-12 flex justify-center">
                <div className="animate-pulse flex flex-col items-center">
                  <div className="h-10 w-10 bg-blue-100 rounded-full mb-4"></div>
                  <div className="h-4 w-32 bg-gray-200 rounded"></div>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <NavigationForm 
                    locations={locations} 
                    rooms={rooms}
                    onStartNavigation={handleStartNavigation}
                    onStopNavigation={handleStopNavigation}
                    loading={loading}
                    initialDestination={initialDestination}
                    targetRoom={destinationRoom || initialTargetRoom}
                    buildingName={locationState.state?.buildingName}
                    navState={navState}
                    geoState={geoState}
                  />
                </div>
                
                <div className="border-t border-gray-200 pt-8">
                  {navState === 'ARRIVED' ? (
                    <div className="bg-green-50 text-green-700 p-6 rounded-xl border border-green-200 text-center shadow-sm">
                      <h3 className="font-extrabold text-xl mb-2">Destination Reached!</h3>
                      <p className="font-medium text-sm">You have successfully arrived at your destination.</p>
                      <button onClick={handleStopNavigation} className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 w-full transition-all">New Route</button>
                    </div>
                  ) : (
                    <RouteResult routeData={routeData} locations={locations} edges={edges} />
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Side: Map */}
        <div className="w-full flex-1 bg-[#f8f9fa] relative min-h-[450px] lg:min-h-0">
          {locations.length > 0 && !loading && (
            <MapContainer 
              locations={locations} 
              edges={edges} 
              routeData={routeData} 
              geoState={geoState}
              manualSourceId={manualSourceId}
              destinationId={destinationId}
              targetRoom={destinationRoom || initialTargetRoom}
              sourceRoom={sourceRoom}
              buildingName={locationState.state?.buildingName}
              onStartNavigateTo={(destId) => {
                const defaultStart = manualSourceId || locations.find(l => l.type === 'GATE' || l.location_type === 'GATE')?.id || locations[0]?.id;
                handleStartNavigation(defaultStart, destId);
              }}
              onSelectLocation={(loc) => {
                setDestinationId(loc.id);
                setDestinationRoom(null);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
