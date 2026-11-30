import { useState, useEffect, useRef } from 'react';

// Derived campus boundary representing VIT Vellore (Approximate)
export const CAMPUS_BOUNDS = {
  northLat: 12.9750,
  southLat: 12.9650,
  westLng: 79.1500,
  eastLng: 79.1650,
  svgMinX: 0,
  svgMaxX: 10,
  svgMinY: 0,
  svgMaxY: 10
};

/**
 * Maps GPS latitude and longitude to the internal SVG coordinate system.
 */
export function gpsToSvg(lat, lng) {
  // Check if outside campus boundary
  if (
    lat > CAMPUS_BOUNDS.northLat ||
    lat < CAMPUS_BOUNDS.southLat ||
    lng < CAMPUS_BOUNDS.westLng ||
    lng > CAMPUS_BOUNDS.eastLng
  ) {
    return { insideCampus: false, x: null, y: null };
  }

  // Latitude decreases as you go South (maps to increasing Y in SVG)
  const latRatio = (CAMPUS_BOUNDS.northLat - lat) / (CAMPUS_BOUNDS.northLat - CAMPUS_BOUNDS.southLat);
  const y = CAMPUS_BOUNDS.svgMinY + latRatio * (CAMPUS_BOUNDS.svgMaxY - CAMPUS_BOUNDS.svgMinY);

  // Longitude increases as you go East (maps to increasing X in SVG)
  const lngRatio = (lng - CAMPUS_BOUNDS.westLng) / (CAMPUS_BOUNDS.eastLng - CAMPUS_BOUNDS.westLng);
  const x = CAMPUS_BOUNDS.svgMinX + lngRatio * (CAMPUS_BOUNDS.svgMaxX - CAMPUS_BOUNDS.svgMinX);

  return { insideCampus: true, x, y };
}

export function useGeolocation(options = { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }) {
  const [locationState, setLocationState] = useState({
    location: null, // { lat, lng, heading, speed, accuracy }
    svgCoords: null, // { x, y, insideCampus }
    error: null,
    loading: true,
    permissionState: 'prompt', // 'granted', 'denied', 'prompt'
  });

  const watchId = useRef(null);

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setLocationState(prev => ({ ...prev, error: 'Geolocation not supported by browser', loading: false }));
      return;
    }

    const checkPermission = async () => {
      try {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        setLocationState(prev => ({ ...prev, permissionState: result.state }));
        result.onchange = () => {
          setLocationState(prev => ({ ...prev, permissionState: result.state }));
        };
      } catch (e) {
        // Fallback for browsers that don't support permissions API properly
      }
    };
    checkPermission();

    const handleSuccess = (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      
      const svgRes = gpsToSvg(lat, lng);

      setLocationState({
        location: {
          lat,
          lng,
          heading: position.coords.heading,
          speed: position.coords.speed,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        },
        svgCoords: svgRes,
        error: null,
        loading: false,
        permissionState: 'granted'
      });
    };

    const handleError = (error) => {
      let errorMessage = 'Unknown error';
      switch (error.code) {
        case 1: errorMessage = 'Permission denied'; break;
        case 2: errorMessage = 'Position unavailable'; break;
        case 3: errorMessage = 'Timeout'; break;
      }
      setLocationState(prev => ({ ...prev, error: errorMessage, loading: false }));
    };

    // Start watching position
    watchId.current = navigator.geolocation.watchPosition(handleSuccess, handleError, options);

    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  return locationState;
}
