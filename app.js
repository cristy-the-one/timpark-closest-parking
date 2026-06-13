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
  candidateIds: new Set()
};

const svg = document.getElementById("street-map");
const referenceRoadLayer = document.getElementById("reference-road-layer");
const roadLayer = document.getElementById("road-layer");
const candidateLabelLayer = document.getElementById("candidate-label-layer");
const selectionLayer = document.getElementById("selection-layer");
const mapWrap = document.getElementById("map-wrap");
const statusEl = document.getElementById("map-status");
const resultsEl = document.getElementById("results");
const summaryEl = document.getElementById("decision-summary");
const coordinateEl = document.getElementById("coordinate-label");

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
  const minWidth = 120;
  const width = Math.max(minWidth, Math.min(MAP_WIDTH, next.width));
  const height = width * MAP_HEIGHT / MAP_WIDTH;
  const x = Math.max(0, Math.min(MAP_WIDTH - width, next.x));
  const y = Math.max(0, Math.min(MAP_HEIGHT - height, next.y));
  state.viewBox = { x, y, width, height };
  svg.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);
  updateCandidateLabelSizing();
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
  const scale = state.viewBox.width / MAP_WIDTH;
  selectionLayer.innerHTML = `
    <circle class="selection-ring" cx="${projected.x}" cy="${projected.y}" r="${Math.max(5, 9 * scale)}"></circle>
    <circle class="selection-dot" cx="${projected.x}" cy="${projected.y}" r="${Math.max(2.2, 3.5 * scale)}"></circle>`;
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

function labelFeatureForCandidate(candidate) {
  const candidateIndexes = new Set(candidate.indexes || []);
  let best = state.features[candidate.featureId];
  let bestLength = best ? projectedLineLength(best.geometry.coordinates) : 0;

  state.features.forEach(feature => {
    if (feature.properties.osm_name !== candidate.osm_name) return;
    if (!(feature.properties.indexes || []).some(index => candidateIndexes.has(index))) return;
    const length = projectedLineLength(feature.geometry.coordinates);
    if (length > bestLength) {
      best = feature;
      bestLength = length;
    }
  });
  return best;
}

function renderCandidateLabels(candidates) {
  candidateLabelLayer.replaceChildren();
  const labelledNames = new Set();
  const fragment = document.createDocumentFragment();

  candidates.forEach((candidate, rank) => {
    if (labelledNames.has(candidate.osm_name)) return;
    const feature = labelFeatureForCandidate(candidate);
    if (!feature) return;
    const coordinates = readableCoordinates(feature.geometry.coordinates);
    labelledNames.add(candidate.osm_name);

    const pathId = `candidate-label-path-${candidate.featureId}-${rank}`;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("id", pathId);
    path.setAttribute("class", "candidate-label-path");
    path.setAttribute("d", pathData(coordinates));

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("class", "candidate-label");
    text.dataset.labelLength = String(candidate.osm_name.length);
    const textPath = document.createElementNS("http://www.w3.org/2000/svg", "textPath");
    textPath.setAttribute("href", `#${pathId}`);
    textPath.setAttribute("startOffset", "50%");
    textPath.setAttribute("text-anchor", "middle");
    textPath.textContent = candidate.osm_name;
    text.appendChild(textPath);
    fragment.append(path, text);
  });

  candidateLabelLayer.appendChild(fragment);
  updateCandidateLabelSizing();
}

function updateCandidateLabelSizing() {
  if (!candidateLabelLayer || !svg.clientWidth) return;
  const unitsPerPixel = state.viewBox.width / svg.clientWidth;
  const fontSize = Math.max(9, Math.min(13, svg.clientWidth / 34)) * unitsPerPixel;
  candidateLabelLayer.querySelectorAll(".candidate-label").forEach(label => {
    label.setAttribute("font-size", fontSize.toFixed(2));
    label.setAttribute("dy", (-2.5 * unitsPerPixel).toFixed(2));
    label.style.strokeWidth = `${Math.max(2.2, 3 * unitsPerPixel)}px`;
  });
}

function renderCandidates(point, source = "map") {
  const gpsAccuracy = Number(document.getElementById("accuracy-select").value);
  const candidates = findCandidates(point, gpsAccuracy);
  state.selected = point;
  placeSelection(point);
  highlightCandidates(candidates);
  coordinateEl.textContent = `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`;

  if (!candidates.length) {
    candidateLabelLayer.replaceChildren();
    summaryEl.textContent = `No bundled Timpark street geometry was found within ${DEFAULT_RADIUS_M} m of this ${source} point.`;
    resultsEl.innerHTML = '<p class="empty-state">Try another point closer to a colored street.</p>';
    return;
  }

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
    return `<article class="result-card" style="--zone-color:${zoneColor(prefixes)}">
      <div class="result-top">
        <div><h3>${index + 1}. ${escapeHtml(item.osm_name)}</h3><p>Timpark: ${escapeHtml(timparkNames)}</p></div>
        <span class="distance">${Math.round(item.distanceM)} m</span>
      </div>
      <div class="badges"><span class="badge">${escapeHtml(labels)}</span><span class="badge">${escapeHtml(indexes)}</span></div>
      <div class="evidence">Confidence ${confidencePercent}% · name evidence ${scorePercent}% · OSM ${escapeHtml(item.highway)} · way ${escapeHtml(item.osm_id)}</div>
    </article>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

function pointInsideBounds(point) {
  const b = state.bounds;
  return point.longitude >= b.west && point.longitude <= b.east && point.latitude >= b.south && point.latitude <= b.north;
}

function wireMapInteraction() {
  svg.tabIndex = 0;
  svg.addEventListener("pointerdown", event => {
    svg.setPointerCapture(event.pointerId);
    const point = clientToSvg(event.clientX, event.clientY);
    state.pointer = { id: event.pointerId, x: point.x, y: point.y, view: { ...state.viewBox } };
    state.moved = false;
  });
  svg.addEventListener("pointermove", event => {
    if (!state.pointer || state.pointer.id !== event.pointerId) return;
    const point = clientToSvg(event.clientX, event.clientY);
    const dx = point.x - state.pointer.x, dy = point.y - state.pointer.y;
    if (Math.hypot(dx, dy) > state.viewBox.width * 0.008) state.moved = true;
    if (state.moved) setViewBox({ ...state.pointer.view, x: state.pointer.view.x - dx, y: state.pointer.view.y - dy });
  });
  svg.addEventListener("pointerup", event => {
    if (!state.pointer || state.pointer.id !== event.pointerId) return;
    const point = clientToSvg(event.clientX, event.clientY);
    if (!state.moved) {
      const location = unproject(point.x, point.y);
      zoomToPoint(project(location.longitude, location.latitude));
      renderCandidates(location, "map");
    }
    state.pointer = null;
  });
  svg.addEventListener("pointercancel", () => { state.pointer = null; });
  svg.addEventListener("wheel", event => {
    event.preventDefault();
    zoom(event.deltaY > 0 ? 1.18 : 0.84, clientToSvg(event.clientX, event.clientY));
  }, { passive: false });
}

function wireControls() {
  document.getElementById("zoom-in").addEventListener("click", () => zoom(0.72));
  document.getElementById("zoom-out").addEventListener("click", () => zoom(1.35));
  document.getElementById("reset-map").addEventListener("click", () => setViewBox({ x: 0, y: 0, width: MAP_WIDTH, height: MAP_HEIGHT }));
  document.getElementById("reference-layer-toggle").addEventListener("change", event => {
    referenceRoadLayer.classList.toggle("is-hidden", !event.target.checked);
  });
  document.getElementById("accuracy-select").addEventListener("change", () => {
    if (state.selected) renderCandidates(state.selected, "selected");
  });
  document.getElementById("location-btn").addEventListener("click", () => {
    if (!navigator.geolocation) {
      summaryEl.textContent = "This browser does not provide GPS location. Tap the map instead.";
      return;
    }
    summaryEl.textContent = "Requesting your GPS location…";
    navigator.geolocation.getCurrentPosition(position => {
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
  const width = Math.min(250, state.viewBox.width);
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

init();
