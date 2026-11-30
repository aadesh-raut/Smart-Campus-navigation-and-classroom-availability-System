export function distance(x1, y1, x2, y2) {
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

/**
 * Finds the nearest location to the given SVG coordinates.
 * We can expand this later to snap to edges instead of just nodes if necessary,
 * but this fulfills the nearest valid graph node requirement.
 */
export function findNearestNode(svgCoords, locations) {
  if (!svgCoords || !svgCoords.insideCampus || !locations || locations.length === 0) {
    return null;
  }

  let nearest = null;
  let minDistance = Infinity;

  for (const loc of locations) {
    const dist = distance(svgCoords.x, svgCoords.y, loc.x, loc.y);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = loc;
    }
  }

  return { node: nearest, distance: minDistance };
}

/**
 * Checks if the user's current SVG position is significantly off the given route path.
 * The route path is a list of node IDs.
 */
export function isOffRoute(svgCoords, routePathIds, locations, thresholdSvgUnits = 1.5) {
  if (!svgCoords || !svgCoords.insideCampus || !routePathIds || routePathIds.length < 2) {
    return false;
  }
  
  // Find the minimum distance to any segment of the path
  let minDistanceToPath = Infinity;
  
  for (let i = 0; i < routePathIds.length - 1; i++) {
    const nodeA = locations.find(l => l.id === routePathIds[i]);
    const nodeB = locations.find(l => l.id === routePathIds[i+1]);
    
    if (nodeA && nodeB) {
      const dist = distToSegment(
        { x: svgCoords.x, y: svgCoords.y },
        { x: nodeA.x, y: nodeA.y },
        { x: nodeB.x, y: nodeB.y }
      );
      if (dist < minDistanceToPath) {
        minDistanceToPath = dist;
      }
    }
  }
  
  // If we are further than the threshold from the entire route, we are off route
  return minDistanceToPath > thresholdSvgUnits;
}

function distToSegment(p, v, w) {
  const l2 = distance(v.x, v.y, w.x, w.y) ** 2;
  if (l2 === 0) return distance(p.x, p.y, v.x, v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return distance(p.x, p.y, v.x + t * (w.x - v.x), v.y + t * (w.y - v.y));
}
