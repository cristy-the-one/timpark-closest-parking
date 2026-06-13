// app.js - core logic for Timpark Closest Parking Finder (constants + haversine only at this step; full integration in subsequent Task 3 steps).

const ZONE_COLORS = {
  "0": "#27ae60",
  "I": "#c0392b",
  "II": "#f39c12",
  "III": "#2980b9"
};

const TARIFFS = {
  "0": "0.89 €/h (progressive)",
  "I": "0.60 €/h",
  "II": "0.42 €/h",
  "III": "0.30 €/h"
};

/**
 * Calculate great-circle distance between two points on Earth using the haversine formula.
 * Accurate enough for ranking nearby parking segments within a city.
 * @param {number} lat1 - Latitude of point 1 in decimal degrees
 * @param {number} lon1 - Longitude of point 1 in decimal degrees
 * @param {number} lat2 - Latitude of point 2 in decimal degrees
 * @param {number} lon2 - Longitude of point 2 in decimal degrees
 * @returns {number} Distance in kilometers (floating point)
 */
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's mean radius in kilometers
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

let zones = [];

async function geocodeAddress(address) {
  try {
    if (!address || typeof address !== 'string' || address.trim() === '') {
      return null;
    }
    const query = `${address.trim()}, Timișoara, Romania`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ro&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'TimparkClosestParkingFinder/0.1 (educational project; static client-side app)',
        'Accept': 'application/json'
      }
    });
    if (!response.ok) {
      throw new Error(`Nominatim responded with ${response.status}`);
    }
    const results = await response.json();
    if (!Array.isArray(results) || results.length === 0) {
      return null;
    }
    const result = results[0];
    return {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      display_name: result.display_name
    };
  } catch (error) {
    console.error('geocodeAddress error for address:', address, error);
    return null;
  }
}

async function loadZones() {
  try {
    if (zones.length > 0) {
      return zones;
    }
    const response = await fetch('data/zones.json');
    if (!response.ok) {
      throw new Error(`Failed to load zones: ${response.status}`);
    }
    zones = await response.json();
    return zones;
  } catch (error) {
    console.error('loadZones error:', error);
    return [];
  }
}

/**
 * Filter active zones then compute+sort top 5 closest by haversine distance (core logic).
 * Uses global zones (populated via loadZones). Pure, sync, no side-effects/DOM.
 * @param {number} userLat
 * @param {number} userLng
 * @param {string[]} activeZones e.g. ["0","I","II","III"]
 * @returns {Array<{street:string, zone:string, spots:number, lat:number, lng:number, distance:number}>} top 5, sorted asc by distance (km, 3 decimals)
 */
function filterAndRank(userLat, userLng, activeZones) {
  const filtered = zones.filter(z => activeZones.includes(z.zone));
  return filtered
    .map(z => ({
      ...z,
      distance: parseFloat(haversine(userLat, userLng, z.lat, z.lng).toFixed(3))
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5);
}
