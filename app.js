const MAP_WIDTH = 1000;
const MAP_HEIGHT = 720;
const EARTH_RADIUS_M = 6371008.8;
const DEFAULT_RADIUS_M = 80;
const MAX_RESULTS = 5;

const ZONE = {
  V: { name: "Verde", color: "#27ae60" },
  R: { name: "Roșie", color: "#c0392b" },
  G: { name: "Galbenă", color: "#f39c12" },
  A: { name: "Albastră", color: "#2980b9" }
};

const ROAD_CLASS_WEIGHT = {
  motorway: 18, trunk: 16, primary: 14, secondary: 12, tertiary: 10,
  residential: 6, service: 4, living_street: 4, unclassified: 5, pedestrian: 3
};

const state = {
  data: null,
  streetRows: [],
  referenceFeatures: [],
  features: [],
  bounds: null,
  projection: null,
  viewBox: { x: 0, y: 0, width: MAP_WIDTH, height: MAP_HEIGHT },
  pointer: null,
  moved: false,
  selected: null,
  candidates: [],
  candidateIds: new Set(),
  destination: null
};

const svg = document.getElementById("street-map");
const referenceRoadLayer = document.getElementById("reference-road-layer");
const roadLayer = document.getElementById("road-layer");
const candidateLabelLayer = document.getElementById("candidate-label-layer");
const selectionLayer = document.getElementById("selection-layer");
const destinationLayer = document.getElementById("destination-layer");
const mapWrap = document.getElementById("map-wrap");
const statusEl = document.getElementById("map-status");
const resultsEl = document.getElementById("results");
const summaryEl = document.getElementById("decision-summary");
const coordinateEl = document.getElementById("coordinate-label");
const copyStatusEl = document.getElementById("copy-status");

function zonePrefixes(indexes) {
  return [...new Set((indexes || []).map(index => index.charAt(0)).filter(prefix => ZONE[prefix]))];
}

function zoneColor(prefixes) {
  return prefixes.length === 1 ? ZONE[prefixes[0]].color : "#7c3aed";
}

function calculateBounds(features) {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (const feature of features) {
    for (const [lon, lat] of feature.geometry.coordinates) {
      west = Math.min(west, lon); east = Math.max(east, lon);
      south = Math.min(south, lat); north = Math.max(north, lat);
    }
  }
  const lonPad = (east - west) * 0.035;
  const latPad = (north - south) * 0.035;
  return { west: west - lonPad, east: east + lonPad, south: south - latPad, north: north + latPad };
}

function configureProjection(bounds) {
  const referenceLatitude = (bounds.south + bounds.north) / 2;
  const longitudeMeters = EARTH_RADIUS_M * Math.cos(referenceLatitude * Math.PI / 180) * Math.PI / 180;
  const latitudeMeters = EARTH_RADIUS_M * Math.PI / 180;
  const widthMeters = (bounds.east - bounds.west) * longitudeMeters;
  const heightMeters = (bounds.north - bounds.south) * latitudeMeters;
  const scale = Math.min(MAP_WIDTH / widthMeters, MAP_HEIGHT / heightMeters);
  const drawnWidth = widthMeters * scale;
  const drawnHeight = heightMeters * scale;
  return {
    longitudeMeters,
    latitudeMeters,
    scale,
    offsetX: (MAP_WIDTH - drawnWidth) / 2,
    offsetY: (MAP_HEIGHT - drawnHeight) / 2
  };
}

function project(lon, lat) {
  const { west, north } = state.bounds;
  const { longitudeMeters, latitudeMeters, scale, offsetX, offsetY } = state.projection;
  return {
    x: offsetX + (lon - west) * longitudeMeters * scale,
    y: offsetY + (north - lat) * latitudeMeters * scale
  };
}

function unproject(x, y) {
  const { west, north } = state.bounds;
  const { longitudeMeters, latitudeMeters, scale, offsetX, offsetY } = state.projection;
  return {
    longitude: west + (x - offsetX) / scale / longitudeMeters,
    latitude: north - (y - offsetY) / scale / latitudeMeters
  };
}

function pathData(coordinates) {
  return coordinates.map(([lon, lat], index) => {
    const point = project(lon, lat);
    return `${index ? "L" : "M"}${point.x.toFixed(1)},${point.y.toFixed(1)}`;
  }).join(" ");
}

function renderRoads() {
  const fragment = document.createDocumentFragment();
  state.features.forEach((feature, index) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const prefixes = zonePrefixes(feature.properties.indexes);
    path.setAttribute("d", pathData(feature.geometry.coordinates));
    path.setAttribute("class", `road ${prefixes.length === 1 ? `zone-${prefixes[0]}` : "multi-zone"}`);
    path.setAttribute("stroke-width", feature.properties.highway === "primary" ? "2.5" : "1.7");
    path.dataset.featureId = String(index);
    fragment.appendChild(path);
  });
  roadLayer.replaceChildren(fragment);
}

function renderReferenceRoads() {
  const fragment = document.createDocumentFragment();
  state.referenceFeatures.forEach(feature => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData(feature.geometry.coordinates));
    path.setAttribute("class", "reference-road");
    fragment.appendChild(path);
  });
  referenceRoadLayer.replaceChildren(fragment);
}

function setViewBox(next) {
  const minWidth = 10;
  const width = Math.max(minWidth, Math.min(MAP_WIDTH, next.width));
  const height = width * MAP_HEIGHT / MAP_WIDTH;
  const x = Math.max(0, Math.min(MAP_WIDTH - width, next.x));
  const y = Math.max(0, Math.min(MAP_HEIGHT - height, next.y));
  state.viewBox = { x, y, width, height };
  svg.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);
  updateCandidateLabelSizing();
  updateSelectionSizing();
  drawDestination();
}

function zoom(factor, center = null) {
  const current = state.viewBox;
  const cx = center?.x ?? current.x + current.width / 2;
  const cy = center?.y ?? current.y + current.height / 2;
  const width = current.width * factor;
  const height = width * MAP_HEIGHT / MAP_WIDTH;
  setViewBox({ x: cx - width / 2, y: cy - height / 2, width, height });
}

function clientToSvg(clientX, clientY) {
  const point = svg.createSVGPoint();
  point.x = clientX; point.y = clientY;
  return point.matrixTransform(svg.getScreenCTM().inverse());
}

function localXY(lon, lat, refLat) {
  return [
    lon * Math.PI / 180 * EARTH_RADIUS_M * Math.cos(refLat * Math.PI / 180),
    lat * Math.PI / 180 * EARTH_RADIUS_M
  ];
}

function pointSegmentDistance(point, start, end) {
  const [px, py] = localXY(point.longitude, point.latitude, point.latitude);
  const [ax, ay] = localXY(start[0], start[1], point.latitude);
  const [bx, by] = localXY(end[0], end[1], point.latitude);
  const dx = bx - ax, dy = by - ay;
  if (dx === 0 && dy === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function lineDistance(point, coordinates) {
  let best = Infinity;
  for (let i = 0; i < coordinates.length - 1; i += 1) {
    best = Math.min(best, pointSegmentDistance(point, coordinates[i], coordinates[i + 1]));
  }
  return best;
}

function confidence(distance, nameScore, highway, gpsAccuracy) {
  const uncertainty = Math.max(gpsAccuracy, 5);
  const distanceComponent = Math.exp(-distance / Math.max(uncertainty * 2, 20));
  const roadComponent = Math.min((ROAD_CLASS_WEIGHT[highway] || 5) / 14, 1);
  return 0.60 * distanceComponent + 0.30 * nameScore + 0.10 * roadComponent;
}

function findCandidates(point, gpsAccuracy, radius = DEFAULT_RADIUS_M) {
  const grouped = new Map();
  state.features.forEach((feature, featureId) => {
    const props = feature.properties;
    const distance = lineDistance(point, feature.geometry.coordinates);
    if (distance > radius) return;
    const key = `${props.osm_name}|${(props.indexes || []).join(",")}`;
    const item = grouped.get(key);
    if (!item || distance < item.distanceM) {
      grouped.set(key, { featureId, distanceM: distance, ...props });
    }
  });
  return [...grouped.values()]
    .map(item => ({ ...item, confidence: confidence(item.distanceM, item.name_score, item.highway, gpsAccuracy) }))
    .sort((a, b) => b.confidence - a.confidence || a.distanceM - b.distanceM)
    .slice(0, MAX_RESULTS);
}

function isAmbiguous(candidates, gpsAccuracy) {
  if (candidates.length < 2) return false;
  return candidates[1].distanceM <= gpsAccuracy || candidates[0].confidence - candidates[1].confidence < 0.12;
}

function placeSelection(point) {
  const projected = project(point.longitude, point.latitude);
  selectionLayer.innerHTML = `
    <circle class="selection-ring" cx="${projected.x}" cy="${projected.y}"></circle>
    <circle class="selection-dot" cx="${projected.x}" cy="${projected.y}"></circle>`;
  updateSelectionSizing();
}

// Keep the selection marker a constant on-screen size so it does not balloon into
// a giant disk when the map is zoomed in.
function updateSelectionSizing() {
  const unitsPerPixel = state.viewBox.width / (svg.clientWidth || MAP_WIDTH);
  const ring = selectionLayer.querySelector(".selection-ring");
  const dot = selectionLayer.querySelector(".selection-dot");
  if (ring) ring.setAttribute("r", (11 * unitsPerPixel).toFixed(2));
  if (dot) dot.setAttribute("r", (3.5 * unitsPerPixel).toFixed(2));
}

// Drop / clear the teardrop destination pin at a geographic point. The pin's tip
// sits exactly on the coordinate and stays a constant on-screen size on zoom.
function placeDestination(lat, lon) {
  state.destination = { lat, lon };
  drawDestination();
}

function clearDestination() {
  state.destination = null;
  if (destinationLayer) destinationLayer.replaceChildren();
}

function drawDestination() {
  if (!destinationLayer) return;
  if (!state.destination) { destinationLayer.replaceChildren(); return; }
  const point = project(state.destination.lon, state.destination.lat);
  const unitsPerPixel = state.viewBox.width / (svg.clientWidth || MAP_WIDTH);
  const scale = (30 * unitsPerPixel) / 24; // ~30px tall pin, drawn in a 24-unit box
  const tx = point.x - 12 * scale; // pin tip is at (12, 22) in the local box
  const ty = point.y - 22 * scale;
  destinationLayer.innerHTML = `
    <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">
      <path class="destination-pin" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"></path>
      <circle class="destination-hole" cx="12" cy="9" r="2.6"></circle>
    </g>`;
}

// Nearest point (lon/lat) on a candidate's road line to the selected coordinate.
function nearestPointOnFeature(point, coordinates) {
  let best = { lon: point.longitude, lat: point.latitude, distance: Infinity };
  for (let i = 0; i < coordinates.length - 1; i += 1) {
    const candidate = nearestPointOnSegment(point, coordinates[i], coordinates[i + 1]);
    if (candidate.distance < best.distance) best = candidate;
  }
  return best;
}

function nearestPointOnSegment(point, start, end) {
  const [px, py] = localXY(point.longitude, point.latitude, point.latitude);
  const [ax, ay] = localXY(start[0], start[1], point.latitude);
  const [bx, by] = localXY(end[0], end[1], point.latitude);
  const dx = bx - ax, dy = by - ay;
  const t = (dx === 0 && dy === 0) ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  const distance = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  // Interpolate the geographic coordinate by the same parameter (segments are short).
  return { lon: start[0] + (end[0] - start[0]) * t, lat: start[1] + (end[1] - start[1]) * t, distance };
}

function highlightCandidates(candidates) {
  state.candidates = candidates;
  state.candidateIds = new Set(candidates.map(item => item.featureId));
  roadLayer.querySelectorAll(".road").forEach(path => {
    path.classList.toggle("nearby", state.candidateIds.has(Number(path.dataset.featureId)));
  });
  renderCandidateLabels(candidates);
}

function projectedLineLength(coordinates) {
  let length = 0;
  for (let index = 0; index < coordinates.length - 1; index += 1) {
    const start = project(...coordinates[index]);
    const end = project(...coordinates[index + 1]);
    length += Math.hypot(end.x - start.x, end.y - start.y);
  }
  return length;
}

function readableCoordinates(coordinates) {
  const first = project(...coordinates[0]);
  const last = project(...coordinates[coordinates.length - 1]);
  return last.x < first.x ? [...coordinates].reverse() : coordinates;
}

function projectedPoints(coordinates) {
  return coordinates.map(([lon, lat]) => project(lon, lat));
}

// Nearest point on a projected polyline to (sx, sy): its distance and the
// arc-length fraction along the line (0..1), used to anchor the label.
function nearestOnProjected(points, sx, sy) {
  const segments = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const length = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    segments.push(length);
    total += length;
  }
  let best = { distance: Infinity, fraction: 0.5 };
  let accumulated = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const ax = points[i].x, ay = points[i].y;
    const dx = points[i + 1].x - ax, dy = points[i + 1].y - ay;
    const lengthSquared = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((sx - ax) * dx + (sy - ay) * dy) / lengthSquared));
    const distance = Math.hypot(sx - (ax + t * dx), sy - (ay + t * dy));
    if (distance < best.distance) {
      best = { distance, fraction: total ? (accumulated + t * segments[i]) / total : 0.5 };
    }
    accumulated += segments[i];
  }
  return best;
}

// Choose the road geometry to carry a candidate's label: among same-name
// segments, prefer the longest one that still passes close to the selection,
// so the label sits near where the user tapped and has room for the text.
function labelFeatureForCandidate(candidate, selection) {
  const candidateIndexes = new Set(candidate.indexes || []);
  const matches = state.features
    .filter(feature =>
      feature.properties.osm_name === candidate.osm_name &&
      (feature.properties.indexes || []).some(index => candidateIndexes.has(index)))
    .map(feature => {
      const points = projectedPoints(feature.geometry.coordinates);
      return {
        feature,
        points,
        length: projectedLineLength(feature.geometry.coordinates),
        distance: selection ? nearestOnProjected(points, selection.x, selection.y).distance : 0
      };
    });

  if (!matches.length) {
    const fallback = state.features[candidate.featureId];
    return fallback ? { feature: fallback, points: projectedPoints(fallback.geometry.coordinates) } : null;
  }

  // Prefer the closest segment that is actually long enough to carry the name
  // (dense intersections split streets into short ways the label would overflow);
  // fall back to the longest available when nothing fits.
  const needed = candidate.osm_name.length * candidateFontSize() * 0.55;
  const longEnough = matches.filter(match => match.length >= needed);
  const pool = longEnough.length ? longEnough : matches;
  pool.sort((a, b) => a.distance - b.distance || b.length - a.length);
  return pool[0];
}

// Live geometry for each rendered label, used to re-place/rotate on zoom.
let candidateLabels = [];

function renderCandidateLabels(candidates) {
  candidateLabelLayer.replaceChildren();
  candidateLabels = [];
  const labelledNames = new Set();
  const fragment = document.createDocumentFragment();

  const selection = state.selected ? project(state.selected.longitude, state.selected.latitude) : null;

  candidates.forEach(candidate => {
    if (labelledNames.has(candidate.osm_name)) return;
    const chosen = labelFeatureForCandidate(candidate, selection);
    if (!chosen || !chosen.feature) return;
    const coordinates = readableCoordinates(chosen.feature.geometry.coordinates);
    labelledNames.add(candidate.osm_name);

    const points = projectedPoints(coordinates);
    const segments = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i += 1) {
      const length = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
      segments.push(length);
      total += length;
    }
    const fraction = selection ? nearestOnProjected(points, selection.x, selection.y).fraction : 0.5;

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("class", "candidate-label");
    text.setAttribute("text-anchor", "middle");
    text.textContent = candidate.osm_name;
    fragment.append(text);
    candidateLabels.push({ el: text, points, segments, total, fraction });
  });

  candidateLabelLayer.appendChild(fragment);
  updateCandidateLabelSizing();
}

// On-screen label size in user units: kept at a constant ~10px regardless of zoom.
function candidateFontSize() {
  const clientWidth = svg.clientWidth || MAP_WIDTH;
  const unitsPerPixel = state.viewBox.width / clientWidth;
  return Math.max(9, Math.min(13, clientWidth / 34)) * unitsPerPixel;
}

function updateCandidateLabelSizing() {
  if (!candidateLabelLayer || !svg.clientWidth || !candidateLabels.length) return;
  const fontSize = candidateFontSize();
  // Keep the readability halo a small, constant fraction of the glyph height so it
  // never swells into the letters.
  const haloWidth = fontSize * 0.16;
  candidateLabels.forEach(entry => {
    entry.el.setAttribute("font-size", fontSize.toFixed(2));
    entry.el.style.strokeWidth = `${haloWidth.toFixed(2)}px`;
    placeStraightLabel(entry, fontSize);
  });
  resolveLabelCollisions();
}

// Point at a given arc length along a projected polyline.
function pointAtArc(points, segments, total, targetArc) {
  if (points.length < 2) return points[0];
  const arc = Math.max(0, Math.min(total, targetArc));
  let accumulated = 0;
  for (let i = 0; i < segments.length; i += 1) {
    if (accumulated + segments[i] >= arc || i === segments.length - 1) {
      const t = segments[i] ? (arc - accumulated) / segments[i] : 0;
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * t,
        y: points[i].y + (points[i + 1].y - points[i].y) * t
      };
    }
    accumulated += segments[i];
  }
  return points[points.length - 1];
}

// Draw the label as straight text rotated to the street's general bearing over the
// span the text covers — instead of snaking it along every curve of the road.
function placeStraightLabel(entry, fontSize) {
  const { el, points, segments, total } = entry;
  let textLength = 0;
  try { textLength = el.getComputedTextLength(); } catch { /* not measurable yet */ }
  if (!textLength) textLength = el.textContent.length * fontSize * 0.55;

  const half = total > 0 ? Math.min(textLength / 2, total / 2) : 0;
  const anchorArc = entry.fraction * total;
  const centerArc = Math.max(half, Math.min(total - half, anchorArc));
  const a = pointAtArc(points, segments, total, centerArc - half);
  const b = pointAtArc(points, segments, total, centerArc + half);
  const center = pointAtArc(points, segments, total, centerArc);

  let degrees = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  if (degrees > 90) degrees -= 180;
  else if (degrees < -90) degrees += 180;

  el.setAttribute("x", "0");
  el.setAttribute("y", "0");
  el.setAttribute("dy", (-fontSize * 0.35).toFixed(2)); // lift the text just off the road line
  el.setAttribute("transform", `translate(${center.x.toFixed(2)} ${center.y.toFixed(2)}) rotate(${degrees.toFixed(2)})`);
}

// Hide lower-ranked labels that would overlap a higher-ranked one. Labels are in
// rank order, so the first occupant of a region wins. Uses screen rects so the
// rotation of each label is accounted for.
function resolveLabelCollisions() {
  const labels = candidateLabels.map(entry => entry.el);
  labels.forEach(label => { label.style.display = ""; });
  const placed = [];
  const pad = 2;
  for (const label of labels) {
    let r;
    try { r = label.getBoundingClientRect(); } catch { continue; }
    if (!r.width) continue;
    const rect = { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 };
    const overlaps = placed.some(p =>
      rect.x < p.x + p.w && rect.x + rect.w > p.x && rect.y < p.y + p.h && rect.y + rect.h > p.y);
    if (overlaps) label.style.display = "none";
    else placed.push(rect);
  }
}

function renderCandidates(point, source = "map") {
  const gpsAccuracy = Number(document.getElementById("accuracy-select").value);
  const candidates = findCandidates(point, gpsAccuracy);
  state.selected = point;
  placeSelection(point);
  clearDestination();
  copyStatusEl.textContent = "";
  highlightCandidates(candidates);
  coordinateEl.textContent = `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`;

  if (!candidates.length) {
    candidateLabelLayer.replaceChildren();
    candidateLabels = [];
    summaryEl.textContent = `No bundled Timpark street geometry was found within ${DEFAULT_RADIUS_M} m of this ${source} point.`;
    resultsEl.innerHTML = '<p class="empty-state">Try another point closer to a colored street.</p>';
    return;
  }

  copyStatusEl.textContent = "Tap a result to open it in Google Maps and drop a destination pin.";

  const ambiguous = isAmbiguous(candidates, gpsAccuracy);
  summaryEl.textContent = ambiguous
    ? `Multiple streets are plausible. They are close enough that a ${gpsAccuracy} m location uncertainty cannot reliably choose only one.`
    : `Best match: ${candidates[0].osm_name}, ${Math.round(candidates[0].distanceM)} m from the selected point.`;

  resultsEl.innerHTML = candidates.map((item, index) => {
    const prefixes = zonePrefixes(item.indexes);
    const labels = prefixes.map(prefix => ZONE[prefix].name).join(" / ");
    const indexes = (item.indexes || []).join(", ");
    const timparkNames = (item.timpark_names || []).join(" / ");
    const scorePercent = Math.round(item.name_score * 100);
    const confidencePercent = Math.round(item.confidence * 100);
    return `<article class="result-card" style="--zone-color:${zoneColor(prefixes)}" data-candidate-index="${index}" role="button" tabindex="0" title="Tap to open this point in Google Maps and drop a destination pin">
      <div class="result-top">
        <div><h3>${index + 1}. ${escapeHtml(item.osm_name)}</h3><p>Timpark: ${escapeHtml(timparkNames)}</p></div>
        <span class="distance">${Math.round(item.distanceM)} m</span>
      </div>
      <div class="badges"><span class="badge">${escapeHtml(labels)}</span><span class="badge">${escapeHtml(indexes)}</span></div>
      <div class="evidence">Confidence ${confidencePercent}% · name evidence ${scorePercent}% · OSM ${escapeHtml(item.highway)} · way ${escapeHtml(item.osm_id)}</div>
      <div class="result-action"><span class="copy-icon" aria-hidden="true">📍</span> Open in Google Maps</div>
    </article>`;
  }).join("");
}

// Open Google Maps at the nearest road point for a candidate, and drop the local
// destination pin there. Runs synchronously so the click gesture is preserved
// (mobile browsers block window.open if it happens after an await).
function selectCandidateDestination(index) {
  const candidate = state.candidates[index];
  if (!candidate || !state.selected) return;
  const feature = state.features[candidate.featureId];
  const nearest = feature
    ? nearestPointOnFeature(state.selected, feature.geometry.coordinates)
    : { lat: state.selected.latitude, lon: state.selected.longitude };

  placeDestination(nearest.lat, nearest.lon);
  resultsEl.querySelectorAll(".result-card").forEach(card => {
    card.classList.toggle("is-destination", card.dataset.candidateIndex === String(index));
  });

  const lat = nearest.lat.toFixed(6);
  const lon = nearest.lon.toFixed(6);
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`;
  copyStatusEl.textContent = `Opening Google Maps at ${candidate.osm_name} (${lat}, ${lon})…`;

  // Installed PWA: navigate in place so the Maps universal link hands off to the
  // app without leaving a stranded blank Safari tab behind. Plain browser tab:
  // open a new tab so this app is preserved.
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (standalone) {
    window.location.href = url;
    return;
  }
  const opened = window.open(url, "_blank", "noopener");
  if (!opened) {
    copyStatusEl.innerHTML = `Open in Google Maps: <a href="${url}" target="_blank" rel="noopener">${escapeHtml(candidate.osm_name)} (${lat}, ${lon})</a>`;
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

function pointInsideBounds(point) {
  const b = state.bounds;
  return point.longitude >= b.west && point.longitude <= b.east && point.latitude >= b.south && point.latitude <= b.north;
}

// Pixels-per-user-unit for the current viewBox width, accounting for the SVG's
// xMidYMid-meet letterboxing inside the (possibly differently shaped) element.
function fitScale(rect, width) {
  const height = width * MAP_HEIGHT / MAP_WIDTH;
  return Math.min(rect.width / width, rect.height / height);
}

function wireMapInteraction() {
  svg.tabIndex = 0;
  const pointers = new Map(); // pointerId -> { x, y } in client pixels
  let mode = "none";          // "none" | "pan" | "pinch"
  let moved = false;          // a drag/pinch happened, so this is not a tap
  let pan = null;             // { cx, cy, view, scale }
  let pinch = null;           // { startDist, anchorWorld, rect, startWidth }

  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  function startPan(client) {
    const rect = svg.getBoundingClientRect();
    pan = { cx: client.x, cy: client.y, view: { ...state.viewBox }, scale: fitScale(rect, state.viewBox.width) };
    mode = "pan";
  }

  function startPinch() {
    const [a, b] = [...pointers.values()];
    const mid = midpoint(a, b);
    pinch = {
      startDist: Math.max(1, distance(a, b)),
      anchorWorld: clientToSvg(mid.x, mid.y),
      rect: svg.getBoundingClientRect(),
      startWidth: state.viewBox.width
    };
    mode = "pinch";
    moved = true;
  }

  svg.addEventListener("pointerdown", event => {
    try { svg.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      moved = false;
      startPan({ x: event.clientX, y: event.clientY });
    } else if (pointers.size === 2) {
      startPinch();
    }
  });

  svg.addEventListener("pointermove", event => {
    const tracked = pointers.get(event.pointerId);
    if (!tracked) return;
    tracked.x = event.clientX;
    tracked.y = event.clientY;

    if (mode === "pinch" && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const mid = midpoint(a, b);
      const newWidth = pinch.startWidth * (pinch.startDist / Math.max(1, distance(a, b)));
      const height = newWidth * MAP_HEIGHT / MAP_WIDTH;
      const scale = Math.min(pinch.rect.width / newWidth, pinch.rect.height / height);
      const offsetX = (pinch.rect.width - newWidth * scale) / 2;
      const offsetY = (pinch.rect.height - height * scale) / 2;
      // Keep the world point that was under the fingers anchored under them.
      setViewBox({
        x: pinch.anchorWorld.x - (mid.x - pinch.rect.left - offsetX) / scale,
        y: pinch.anchorWorld.y - (mid.y - pinch.rect.top - offsetY) / scale,
        width: newWidth
      });
      return;
    }

    if (mode === "pan" && pointers.size === 1) {
      const dx = event.clientX - pan.cx;
      const dy = event.clientY - pan.cy;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) setViewBox({ x: pan.view.x - dx / pan.scale, y: pan.view.y - dy / pan.scale, width: pan.view.width });
    }
  });

  function releasePointer(event, allowTap) {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size === 1) {
      // Dropped from two fingers to one: resume panning without a jump, and keep
      // moved=true so lifting the last finger does not register as a tap.
      const [only] = [...pointers.values()];
      startPan(only);
      moved = true;
    } else if (pointers.size === 0) {
      const wasTap = allowTap && mode === "pan" && !moved;
      mode = "none";
      if (wasTap) {
        const point = clientToSvg(event.clientX, event.clientY);
        const location = unproject(point.x, point.y);
        zoomToPoint(project(location.longitude, location.latitude));
        renderCandidates(location, "map");
      }
    }
  }

  svg.addEventListener("pointerup", event => releasePointer(event, true));
  svg.addEventListener("pointercancel", event => releasePointer(event, false));

  svg.addEventListener("wheel", event => {
    event.preventDefault();
    zoom(event.deltaY > 0 ? 1.18 : 0.84, clientToSvg(event.clientX, event.clientY));
  }, { passive: false });
}

function wireControls() {
  resultsEl.addEventListener("click", event => {
    const card = event.target.closest(".result-card");
    if (card) selectCandidateDestination(Number(card.dataset.candidateIndex));
  });
  resultsEl.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target.closest(".result-card");
    if (!card) return;
    event.preventDefault();
    selectCandidateDestination(Number(card.dataset.candidateIndex));
  });
  document.getElementById("zoom-in").addEventListener("click", () => zoom(0.72));
  document.getElementById("zoom-out").addEventListener("click", () => zoom(1.35));
  document.getElementById("reset-map").addEventListener("click", () => setViewBox({ x: 0, y: 0, width: MAP_WIDTH, height: MAP_HEIGHT }));
  document.getElementById("reference-layer-toggle").addEventListener("change", event => {
    referenceRoadLayer.classList.toggle("is-hidden", !event.target.checked);
  });
  document.getElementById("accuracy-select").addEventListener("change", () => {
    if (state.selected) renderCandidates(state.selected, "selected");
  });
  const locationBtn = document.getElementById("location-btn");
  locationBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      summaryEl.textContent = "This browser does not provide GPS location. Tap the map instead.";
      return;
    }
    summaryEl.textContent = "Requesting your GPS location…";
    locationBtn.classList.add("is-busy");
    navigator.geolocation.getCurrentPosition(position => {
      locationBtn.classList.remove("is-busy");
      const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      document.getElementById("accuracy-select").value = closestAccuracy(position.coords.accuracy);
      if (!pointInsideBounds(point)) {
        summaryEl.textContent = "Your location is outside the bundled Timișoara map. Tap the map to test a point inside the city.";
        return;
      }
      const projected = project(point.longitude, point.latitude);
      zoomToPoint(projected);
      renderCandidates(point, "GPS");
    }, error => {
      locationBtn.classList.remove("is-busy");
      summaryEl.textContent = error.code === 1
        ? "Location permission was denied. Tap the map or enable location access in browser settings."
        : "The GPS location could not be read. Tap the map instead.";
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}

function closestAccuracy(value) {
  const options = [5, 10, 20, 35];
  return String(options.reduce((best, candidate) => Math.abs(candidate - value) < Math.abs(best - value) ? candidate : best));
}

function zoomToPoint(point) {
  // Frame the candidate search neighbourhood so its street labels are large and
  // separated enough to read. Only ever zoom in, never back out.
  const radiusUnits = DEFAULT_RADIUS_M * state.projection.scale;
  const target = Math.max(12, Math.min(120, radiusUnits * 3));
  const width = Math.min(target, state.viewBox.width);
  setViewBox({ x: point.x - width / 2, y: point.y - width * MAP_HEIGHT / MAP_WIDTH / 2, width });
}

async function init() {
  try {
    if (!window.TIMParkData?.map?.features || !window.TIMParkData?.referenceMap?.features || !Array.isArray(window.TIMParkData.streets)) {
      throw new Error("The bundled Timpark data script is missing or invalid.");
    }
    state.data = window.TIMParkData.map;
    state.streetRows = window.TIMParkData.streets;
    state.features = state.data.features || [];
    state.referenceFeatures = window.TIMParkData.referenceMap.features || [];
    state.bounds = calculateBounds(state.referenceFeatures);
    state.projection = configureProjection(state.bounds);
    renderReferenceRoads();
    renderRoads();
    wireMapInteraction();
    wireControls();
    mapWrap.classList.remove("is-loading");
    const uniqueNames = new Set(state.features.flatMap(feature => feature.properties.timpark_names || []));
    const catalogNames = new Set(state.streetRows.map(row => row.street).filter(Boolean));
    statusEl.textContent = `${catalogNames.size} catalog names · ${uniqueNames.size} mapped variants · ${state.features.length} Timpark segments`;
  } catch (error) {
    console.error(error);
    mapWrap.classList.remove("is-loading");
    statusEl.textContent = "Map data could not be loaded.";
    summaryEl.textContent = "The bundled Timpark data could not be loaded. Keep index.html and the data folder together.";
  }
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(error => console.warn("Service worker registration failed:", error));
  });
}

init();
registerServiceWorker();
