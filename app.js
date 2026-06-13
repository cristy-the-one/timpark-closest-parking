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
