const API_BASE_URL = 'http://localhost:8000/api/navigation';

export const navigationApi = {
  async getLocations(token) {
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    let response = await fetch(`${API_BASE_URL}/locations`, { headers });
    if (!response.ok && response.status === 401) {
      // Retry without stale token as locations are public
      response = await fetch(`${API_BASE_URL}/locations`);
    }
    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Failed to load locations: ${errorData}`);
    }
    return await response.json();
  },

  async getEdges(token) {
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    let response = await fetch(`${API_BASE_URL}/edges`, { headers });
    if (!response.ok && response.status === 401) {
      response = await fetch(`${API_BASE_URL}/edges`);
    }
    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Failed to load edges: ${errorData}`);
    }
    return await response.json();
  },

  async getRooms(token) {
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    let response = await fetch(`${API_BASE_URL}/rooms`, { headers });
    if (!response.ok && response.status === 401) {
      response = await fetch(`${API_BASE_URL}/rooms`);
    }
    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Failed to load rooms: ${errorData}`);
    }
    return await response.json();
  },

  async getRoute(sourceId, destinationId, token, sourceRoom = null, destinationRoom = null) {
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    let url = `${API_BASE_URL}/route?source_id=${sourceId}&destination_id=${destinationId}`;
    if (sourceRoom) url += `&source_room=${encodeURIComponent(sourceRoom)}`;
    if (destinationRoom) url += `&destination_room=${encodeURIComponent(destinationRoom)}`;

    let response = await fetch(url, { headers });
    if (!response.ok && response.status === 401) {
      response = await fetch(url);
    }
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Failed to find route");
    }
    return data;
  },

  async searchCampus(query, token) {
    if (!query) return { locations: [], rooms: [], faculties: [] };
    const response = await fetch(`${API_BASE_URL}/search?q=${encodeURIComponent(query)}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    if (!response.ok) return { locations: [], rooms: [], faculties: [] };
    return await response.json();
  }
};
