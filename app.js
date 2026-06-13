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

// --- Step 4: renderResults(list) + zone checkbox live listeners (appends only; uses existing ZONE_COLORS, TARIFFS, filterAndRank, loadZones) ---
// Minimal supporting state for live checkbox test in this step (full button-driven user pos in Step 5)
let currentUserLat = 45.753;
let currentUserLng = 21.225;

function getActiveZones() {
  const checkboxes = document.querySelectorAll('input[id^="zone-"]');
  const active = [];
  checkboxes.forEach(cb => {
    if (cb.checked) active.push(cb.value);
  });
  return active;
}

function updateResultsHeader(activeZones) {
  const span = document.querySelector('.mb-6 h2 span');
  if (!span) return;
  const activeCount = zones.filter(z => activeZones.includes(z.zone)).length;
  span.textContent = `(${activeCount} of 312 segments)`;
}

function renderResults(list) {
  const container = document.getElementById('results');
  if (!container) {
    console.warn('No #results container found');
    return;
  }
  container.innerHTML = '';
  if (!Array.isArray(list) || list.length === 0) {
    container.innerHTML = '<div class="text-sm text-slate-500">No results for the selected zones near this location.</div>';
    return;
  }
  list.forEach(item => {
    const card = document.createElement('div');
    card.className = 'result-card';
    const zone = item.zone;
    const zoneLabelMap = { "0": "Verde (0)", "I": "Roșie (I)", "II": "Galbenă (II)", "III": "Albastră (III)" };
    const zoneLabel = zoneLabelMap[zone] || `Zona ${zone}`;
    const distM = Math.round((item.distance || 0) * 1000);
    const walkMin = Math.max(1, Math.round(distM / (5000 / 60)));
    const tariffStr = TARIFFS[zone] ? `≈ ${TARIFFS[zone]} (confirm on timpark.ro)` : '';
    const mapsQuery = encodeURIComponent(`${item.street}, Timișoara`);
    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
    // Use ZONE_COLORS for badge color + .zone-badge class (from styles.css) for padding/border/etc.
    const badgeStyle = `background-color:${ZONE_COLORS[zone]};color:${zone === 'II' ? '#1f2937' : '#ffffff'}`;
    card.innerHTML = `
      <span class="zone-badge" style="${badgeStyle}">${zoneLabel}</span>
      <span class="street">${item.street}</span>
      <div class="meta">${item.spots} spots • ${distM} m (≈ ${walkMin} min walk)</div>
      <div class="meta">${tariffStr}</div>
      <div class="actions">
        <a href="${mapsLink}" target="_blank" rel="noopener noreferrer">Open in Google Maps →</a>
      </div>
    `;
    container.appendChild(card);
  });
}

function attachZoneListeners() {
  const checkboxes = document.querySelectorAll('input[id^="zone-"]');
  checkboxes.forEach(cb => {
    cb.addEventListener('change', onZoneFilterChange);
  });
}

function onZoneFilterChange() {
  const activeZones = getActiveZones();
  const top5 = filterAndRank(currentUserLat, currentUserLng, activeZones);
  renderResults(top5);
  updateResultsHeader(activeZones);
}

// Bootstrap: load zones, attach listeners, do initial render with hardcoded center (for Step 4 checkbox test).
// If <script src="app.js"> added at end of body, or injected, this handles readyState for manual test.
async function initRenderAndListeners() {
  await loadZones();
  attachZoneListeners();
  const activeZones = getActiveZones();
  const top5 = filterAndRank(currentUserLat, currentUserLng, activeZones);
  renderResults(top5);
  updateResultsHeader(activeZones);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRenderAndListeners);
} else {
  initRenderAndListeners();
}

// --- Step 5: "Find top 5" and "Use my location" button handlers (appends only) ---
// Wires against existing #find-btn, #location-btn, #address-input, #results from skeleton.
// Uses all prior globals/fns: geocodeAddress, currentUserLat/Lng, getActiveZones, filterAndRank, renderResults, updateResultsHeader, attachZoneListeners.
// Supports both full <script src> load and console-injection for testing.

function wireFindAndLocationHandlers() {
  const findBtn = document.getElementById('find-btn');
  const locationBtn = document.getElementById('location-btn');
  const addressInput = document.getElementById('address-input');
  const resultsContainer = document.getElementById('results');

  if (!findBtn || !locationBtn || !addressInput) {
    console.warn('Step 5 wiring: required address/find/location elements not found in DOM');
    return;
  }

  // "Find top 5" handler: geocode, store user pos, compute top5 from active zones, render + header, ensure listeners
  findBtn.addEventListener('click', async () => {
    const query = (addressInput.value || '').trim();
    if (!query) {
      if (resultsContainer) {
        resultsContainer.innerHTML = '<div class="text-sm text-slate-500">Please enter an address in Timișoara.</div>';
      } else {
        console.log('No address entered for Find.');
      }
      return;
    }

    const geo = await geocodeAddress(query);
    if (!geo) {
      if (resultsContainer) {
        resultsContainer.innerHTML = '<div class="text-sm text-red-600">Could not geocode that address. Try e.g. "Piata Victoriei" or "Piata Victoriei, Timisoara".</div>';
      }
      console.warn('geocodeAddress returned null for query:', query);
      return;
    }

    // Store user position (core requirement)
    currentUserLat = geo.lat;
    currentUserLng = geo.lng;

    // Update input with resolved display_name for better UX (full name from Nominatim)
    if (geo.display_name) {
      addressInput.value = geo.display_name;
    }

    const activeZones = getActiveZones();
    const top5 = filterAndRank(currentUserLat, currentUserLng, activeZones);
    renderResults(top5);
    updateResultsHeader(activeZones);

    // Ensure zone filter listeners remain attached (supports re-use after new search)
    attachZoneListeners();
  });

  // "Use my location" handler: navigator.geolocation + reverse geocode, then same compute+render path
  locationBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      if (resultsContainer) {
        resultsContainer.innerHTML = '<div class="text-sm text-slate-500">Geolocation is not supported by this browser. Use the address search instead.</div>';
      }
      return;
    }

    if (resultsContainer) {
      resultsContainer.innerHTML = '<div class="text-sm text-slate-500">Getting your current location...</div>';
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        currentUserLat = latitude;
        currentUserLng = longitude;

        // Reverse geocode to get a nice address string for the input (lightweight direct fetch; geocodeAddress is search-only)
        let resolvedAddress = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        try {
          const revUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;
          const revResp = await fetch(revUrl, {
            headers: {
              'User-Agent': 'TimparkClosestParkingFinder/0.1 (educational project; static client-side app)',
              'Accept': 'application/json'
            }
          });
          if (revResp.ok) {
            const revData = await revResp.json();
            if (revData && revData.display_name) {
              resolvedAddress = revData.display_name;
            }
          }
        } catch (revErr) {
          console.error('Reverse geocode (for location) failed:', revErr);
          // keep numeric fallback
        }

        addressInput.value = resolvedAddress;

        const activeZones = getActiveZones();
        const top5 = filterAndRank(currentUserLat, currentUserLng, activeZones);
        renderResults(top5);
        updateResultsHeader(activeZones);

        attachZoneListeners();
      },
      (error) => {
        let msg = 'Could not get your location. ';
        const code = error && error.code;
        if (code === 1) { // PERMISSION_DENIED
          msg += 'Location permission was denied. Allow it in browser settings and try again, or search by address.';
        } else if (code === 2) { // POSITION_UNAVAILABLE
          msg += 'Location information is unavailable.';
        } else if (code === 3) { // TIMEOUT
          msg += 'The request to get location timed out.';
        } else {
          msg += 'An unknown error occurred.';
        }
        if (resultsContainer) {
          resultsContainer.innerHTML = `<div class="text-sm text-slate-500">${msg}</div>`;
        }
        console.error('Geolocation getCurrentPosition error:', error);
      }
    );
  });
}

// Wire the Step 5 handlers (alongside the existing bootstrap which already handles initRenderAndListeners).
// This supports both DOMContentLoaded and post-load / injection scenarios.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', wireFindAndLocationHandlers);
} else {
  wireFindAndLocationHandlers();
}
