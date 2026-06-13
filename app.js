// app.js - core logic for Timpark Closest Parking Finder (constants + haversine only at this step; full integration in subsequent Task 3 steps).

const ZONE_COLORS = {
  "0": "#27ae60",
  "I": "#c0392b",
  "II": "#f39c12",
  "III": "#2980b9"
};

const TARIFFS = {
  "0": "0.89 lei/h (progressive)",
  "I": "0.60 lei/h",
  "II": "0.42 lei/h",
  "III": "0.30 lei/h"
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

// Task 4 map state (declared early to avoid TDZ in render wrapper + sync paths; populated on demand)
let mapInstance = null;
let lastTop5 = [];
let markersLayer = null;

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
    card.setAttribute('role', 'article');
    const zone = item.zone;
    const zoneLabelMap = { "0": "Verde (0)", "I": "Roșie (I)", "II": "Galbenă (II)", "III": "Albastră (III)" };
    const zoneLabel = zoneLabelMap[zone] || `Zona ${zone}`;
    const distM = Math.round((item.distance || 0) * 1000);
    const walkMin = Math.max(1, Math.round(distM / (5000 / 60)));
    const tariffStr = TARIFFS[zone] ? `≈ ${TARIFFS[zone]} — confirm on timpark.ro` : '';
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
    card.setAttribute('aria-label', `${zoneLabel} on ${item.street}: ${item.spots} spots, about ${distM} meters away`);
    container.appendChild(card);
  });
}

// Task 4 Step 2 wrapper (inserted after renderResults def, before later code): 
// ensures lastTop5 + conditional updateMap + card handlers on EVERY renderResults call 
// (from initial, zone filters, Find, location) without modifying prior function bodies.
const _origRenderResults = renderResults;
renderResults = function(list) {
  _origRenderResults(list);
  lastTop5 = Array.isArray(list) ? list.slice() : [];
  if (typeof attachCardClickHandlers === 'function') attachCardClickHandlers();
  if (typeof isMapVisible === 'function' && isMapVisible() && mapInstance) {
    if (typeof updateMap === 'function') updateMap(lastTop5, { lat: currentUserLat, lng: currentUserLng });
  }
};

function attachZoneListeners() {
  const checkboxes = document.querySelectorAll('input[id^="zone-"]');
  checkboxes.forEach(cb => {
    cb.addEventListener('change', onZoneFilterChange);
  });
}

function onZoneFilterChange() {
  const activeZones = getActiveZones();
  if (activeZones.length === 0) {
    showAllZonesOffMessage();
    updateResultsHeader(activeZones);
    return;
  }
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
  if (activeZones.length === 0) {
    showAllZonesOffMessage();
    updateResultsHeader(activeZones);
    _callPolishAndResponsive();
    return;
  }
  const top5 = filterAndRank(currentUserLat, currentUserLng, activeZones);
  renderResults(top5);
  updateResultsHeader(activeZones);
  _callPolishAndResponsive();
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
        resultsContainer.innerHTML = '<div class="text-sm text-red-600">Could not find that address. Try a more specific one or use \'Use my location\'.</div>';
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
    if (activeZones.length === 0) {
      showAllZonesOffMessage();
      updateResultsHeader(activeZones);
      // Ensure zone filter listeners remain attached (supports re-use after new search)
      attachZoneListeners();
      return;
    }
    const top5 = filterAndRank(currentUserLat, currentUserLng, activeZones);
    renderResults(top5);
    updateResultsHeader(activeZones);

    // Ensure zone filter listeners remain attached (supports re-use after new search)
    attachZoneListeners();
    _callPolishAndResponsive();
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
        if (activeZones.length === 0) {
          showAllZonesOffMessage();
          updateResultsHeader(activeZones);
          attachZoneListeners();
          return;
        }
        const top5 = filterAndRank(currentUserLat, currentUserLng, activeZones);
        renderResults(top5);
        updateResultsHeader(activeZones);

        attachZoneListeners();
        _callPolishAndResponsive();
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
  // Polish after wiring (for buttons etc)
  _callPolishAndResponsive();
}

// Wire the Step 5 handlers (alongside the existing bootstrap which already handles initRenderAndListeners).
// This supports both DOMContentLoaded and post-load / injection scenarios.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', wireFindAndLocationHandlers);
} else {
  wireFindAndLocationHandlers();
}

// --- Task 4 Step 2: lazy Leaflet init + updateMap (appended only; prior fns not edited except render wrapper inserted earlier for hooks) ---
// Uses existing: ZONE_COLORS, currentUserLat/Lng, getActiveZones, filterAndRank, renderResults (via wrapper), onZoneFilterChange path etc.
// CDN: unpkg leaflet@1.9.4 . Lazy load only on first Show map. Sync both ways + filter updates.

function loadLeaflet() {
  return new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }
    // Inject Leaflet CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
    // Inject script, wait for load
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error('Leaflet CDN load failed'));
    document.head.appendChild(script);
  });
}

function isMapVisible() {
  const mapDiv = document.getElementById('map');
  if (!mapDiv) return false;
  return !mapDiv.classList.contains('hidden') && mapDiv.style.display !== 'none';
}

function initMap() {
  if (mapInstance) return;
  const container = document.getElementById('map');
  if (!container) return;
  // Center on current (or default) user pos
  const lat = (typeof currentUserLat === 'number') ? currentUserLat : 45.753;
  const lng = (typeof currentUserLng === 'number') ? currentUserLng : 21.225;
  mapInstance = L.map('map', {
    zoomControl: true
  }).setView([lat, lng], 15);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(mapInstance);
  // Layer group for easy clear of user+result markers (tiles stay)
  markersLayer = L.layerGroup().addTo(mapInstance);
  // Fix sizing after container becomes visible
  setTimeout(() => {
    if (mapInstance) mapInstance.invalidateSize();
  }, 60);
}

function updateMap(top5, userPos) {
  if (!mapInstance || !markersLayer || !window.L) return;
  markersLayer.clearLayers();
  // User pin (distinct default marker)
  if (userPos && typeof userPos.lat === 'number' && typeof userPos.lng === 'number') {
    const u = L.marker([userPos.lat, userPos.lng]).addTo(markersLayer);
    u.bindPopup('<strong>Your location</strong>');
  }
  // Up to 5 colored circle markers using ZONE_COLORS
  (top5 || []).forEach((item) => {
    if (typeof item.lat !== 'number' || typeof item.lng !== 'number') return;
    const fill = ZONE_COLORS[item.zone] || '#64748b';
    const cm = L.circleMarker([item.lat, item.lng], {
      radius: 8,
      fillColor: fill,
      color: '#fff',
      weight: 2,
      fillOpacity: 0.9
    }).addTo(markersLayer);
    cm.item = item; // store for click sync
    const d = (item.distance != null) ? ` • ~${Math.round(item.distance * 1000)} m` : '';
    cm.bindPopup(`${item.street || 'Parking'}<br>Zone ${item.zone}${d}`);
    cm.on('click', () => {
      highlightResultCard(item);
    });
  });
}

function highlightResultCard(item) {
  // clear previous highlight rings
  document.querySelectorAll('#results .result-card').forEach(c => {
    c.classList.remove('ring-2', 'ring-offset-2', 'ring-slate-400');
  });
  const cards = document.querySelectorAll('#results .result-card');
  for (const card of cards) {
    const s = card.querySelector('.street');
    if (s && item.street && s.textContent.trim() === item.street.trim()) {
      card.classList.add('ring-2', 'ring-offset-2', 'ring-slate-400');
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setTimeout(() => card.classList.remove('ring-2', 'ring-offset-2', 'ring-slate-400'), 1600);
      break;
    }
  }
}

function attachCardClickHandlers() {
  const cards = document.querySelectorAll('#results .result-card');
  cards.forEach(card => {
    if (card.dataset.mapSynced === '1') return;
    card.dataset.mapSynced = '1';
    card.addEventListener('click', () => {
      if (!isMapVisible() || !mapInstance || !markersLayer) return;
      const s = card.querySelector('.street');
      const street = s ? s.textContent.trim() : '';
      if (!street) return;
      let match = null;
      markersLayer.eachLayer(l => {
        if (l.item && l.item.street && l.item.street.trim() === street) {
          match = l;
        }
      });
      if (match) {
        mapInstance.flyTo([match.item.lat, match.item.lng], 16, { duration: 0.4 });
        match.openPopup();
      }
    });
  });
}

function computeCurrentTop5() {
  try {
    const active = getActiveZones();
    return filterAndRank(currentUserLat, currentUserLng, active);
  } catch (e) {
    return [];
  }
}

async function handleMapToggle() {
  const btn = document.getElementById('toggle-map');
  const mapDiv = document.getElementById('map');
  if (!btn || !mapDiv) return;
  const hidden = mapDiv.classList.contains('hidden') || mapDiv.style.display === 'none';
  if (hidden) {
    // Show path
    mapDiv.classList.remove('hidden');
    mapDiv.style.display = 'block';
    btn.textContent = 'Hide map';
    btn.setAttribute('aria-expanded', 'true');
    mapDiv.setAttribute('aria-label', 'Interactive map showing your location and the top parking options');
    const needsInit = !mapInstance;
    if (needsInit) {
      // Clear only the static placeholder on first init
      mapDiv.innerHTML = '';
    }
    try {
      if (!window.L) {
        await loadLeaflet();
      }
      if (needsInit) {
        initMap();
      } else {
        setTimeout(() => { if (mapInstance) mapInstance.invalidateSize(); }, 10);
      }
      const pos = { lat: currentUserLat, lng: currentUserLng };
      const list = (lastTop5 && lastTop5.length) ? lastTop5 : computeCurrentTop5();
      updateMap(list, pos);
    } catch (err) {
      console.error('Map init error:', err);
      mapDiv.innerHTML = '<div class="p-4 text-sm text-red-600">Could not load map (CDN issue?). Try again later.</div>';
    }
  } else {
    // Hide
    mapDiv.classList.add('hidden');
    mapDiv.style.display = 'none';
    btn.textContent = 'Show map';
    btn.setAttribute('aria-expanded', 'false');
    mapDiv.removeAttribute('aria-label');
  }
}

function wireMapToggle() {
  const btn = document.getElementById('toggle-map');
  if (!btn) {
    console.warn('Task 4: #toggle-map button not found');
    return;
  }
  // Avoid duplicate listeners on re-wire
  btn.removeEventListener('click', handleMapToggle);
  btn.addEventListener('click', handleMapToggle);
  // Accessibility baseline for toggle
  if (!btn.hasAttribute('aria-expanded')) {
    btn.setAttribute('aria-expanded', 'false');
  }
  btn.setAttribute('aria-controls', 'map');
}

// Map wiring bootstrap (supports injection and direct load, alongside Step 5)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    wireMapToggle();
    _callPolishAndResponsive();
    // ensure lastTop5 populated for map if initial render used plain before wrapper (defensive)
    setTimeout(() => {
      if ((!lastTop5 || lastTop5.length === 0) && typeof computeCurrentTop5 === 'function') {
        lastTop5 = computeCurrentTop5();
      }
    }, 120);
  });
} else {
  wireMapToggle();
  _callPolishAndResponsive();
  setTimeout(() => {
    if ((!lastTop5 || lastTop5.length === 0) && typeof computeCurrentTop5 === 'function') {
      lastTop5 = computeCurrentTop5();
    }
  }, 60);
}

// --- Task 5 Step 1: Edge case handling and messages (appended per plan; no prior bodies altered except safe minimal guards in onZone/init/Find/Location paths to hook the all-zones-off case + map sync; empty/geocode/location messages already present and made consistent) ---
function showAllZonesOffMessage() {
  const container = document.getElementById('results');
  if (container) {
    container.innerHTML = '<div class="text-sm text-slate-500">Please select at least one zone to see results.</div>';
  }
  lastTop5 = [];
  if (typeof isMapVisible === 'function' && isMapVisible() && mapInstance && typeof updateMap === 'function') {
    updateMap([], { lat: currentUserLat, lng: currentUserLng });
  }
  // Ensure polish (live region etc.) remains in effect after direct innerHTML message paths
  if (typeof _callPolishAndResponsive === 'function') _callPolishAndResponsive();
}

// --- Task 5 Step 2: Final polish (mobile, accessibility, tariff hints) ---
// applyAccessibilityPolish: sets ARIA for filters (group + labelled label + individual checkbox labels), results live region,
// map toggle (controls/expanded) + map container label, focus-visible rings on key controls, card semantics (done in render too).
// Idempotent; safe to call multiple times. Also sets up one-time responsive resize handler for map.
function applyAccessibilityPolish() {
  // 1. Zone filter group + label (role=group, aria-labelledby; id on the text label)
  const zoneFilterLabel = Array.from(document.querySelectorAll('label')).find(l =>
    l.textContent && l.textContent.includes('Include zones')
  );
  if (zoneFilterLabel) {
    zoneFilterLabel.id = 'zone-filters-label';
    const pillsContainer = zoneFilterLabel.nextElementSibling;
    if (pillsContainer && pillsContainer.classList && pillsContainer.classList.contains('flex')) {
      pillsContainer.setAttribute('role', 'group');
      pillsContainer.setAttribute('aria-labelledby', 'zone-filters-label');
    }
  }

  // 2. Individual zone checkboxes: explicit aria-label with color/meaning for SR
  const zoneLabelMap = { "0": "Verde (0) green", "I": "Roșie (I) red", "II": "Galbenă (II) yellow", "III": "Albastră (III) blue" };
  const zoneCbs = document.querySelectorAll('input[id^="zone-"]');
  zoneCbs.forEach(cb => {
    const z = cb.value;
    const nice = zoneLabelMap[z] || z;
    if (!cb.hasAttribute('aria-label')) {
      cb.setAttribute('aria-label', `Include zone ${nice} (uncheck to exclude from results)`);
    }
  });

  // 3. Results container: live region for dynamic updates (filter/Find changes announce to SR)
  const resultsEl = document.getElementById('results');
  if (resultsEl) {
    resultsEl.setAttribute('aria-live', 'polite');
    resultsEl.setAttribute('aria-atomic', 'false');
    // Optional region role for context
    if (!resultsEl.hasAttribute('role')) {
      resultsEl.setAttribute('role', 'region');
      resultsEl.setAttribute('aria-label', 'Top 5 closest parking results');
    }
  }

  // 4. Map toggle button baseline (controls + expanded) + focus styles; map gets label on show (in handler)
  const mapBtn = document.getElementById('toggle-map');
  if (mapBtn) {
    if (!mapBtn.hasAttribute('aria-controls')) {
      mapBtn.setAttribute('aria-controls', 'map');
    }
    if (!mapBtn.hasAttribute('aria-expanded')) {
      mapBtn.setAttribute('aria-expanded', 'false');
    }
    // Ensure visible focus ring (augments existing Tailwind + CSS)
    if (!mapBtn.className.includes('focus-visible:ring')) {
      mapBtn.classList.add('focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-offset-2', 'focus-visible:ring-blue-500');
    }
  }

  // 5. Key buttons + inputs: add focus-visible for keyboard nav visibility (address input already has some)
  const keyControls = document.querySelectorAll('#find-btn, #location-btn, #toggle-map, input[id^="zone-"]');
  keyControls.forEach(el => {
    if (!el.className.includes('focus-visible:ring')) {
      el.classList.add('focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-offset-2', 'focus-visible:ring-blue-500');
    }
  });

  // 6. Ensure logical tab order is native (address, Find, Use location, zone pills/checkboxes, results links, map toggle). No tabindex hacks.
}

let _resizeHandlerAttached = false;
function setupResponsiveEnhancements() {
  // JS-driven responsive: ensure Leaflet map resizes correctly on viewport changes (phone rotate, desktop resize)
  if (_resizeHandlerAttached) return;
  _resizeHandlerAttached = true;
  window.addEventListener('resize', () => {
    if (typeof mapInstance !== 'undefined' && mapInstance && typeof isMapVisible === 'function' && isMapVisible()) {
      try {
        mapInstance.invalidateSize();
      } catch (e) { /* ignore */ }
    }
  });
}

// Call polish + responsive setup from existing bootstrap points (after DOM ready elements exist)
function _callPolishAndResponsive() {
  if (typeof applyAccessibilityPolish === 'function') {
    applyAccessibilityPolish();
  }
  if (typeof setupResponsiveEnhancements === 'function') {
    setupResponsiveEnhancements();
  }
}
