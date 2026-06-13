import fs from "node:fs/promises";

const rawMapPath = new URL("./data/timpark_osm_roads.raw.geojson", import.meta.url);
const mapPath = new URL("./data/timpark_osm_roads.geojson", import.meta.url);
const boundaryPath = new URL("./data/timisoara_boundary.geojson", import.meta.url);
const zoneAnchorsPath = new URL("./data/timpark_zone_anchors.json", import.meta.url);
const MAX_ZONE_ANCHOR_DISTANCE_M = 1800;

function localDistanceMeters(a, b) {
  const referenceLatitude = (a[1] + b[1]) / 2;
  const x = (a[0] - b[0]) * 111320 * Math.cos(referenceLatitude * Math.PI / 180);
  const y = (a[1] - b[1]) * 110574;
  return Math.hypot(x, y);
}

function distanceToZoneAnchors(feature, indexes, zoneAnchors) {
  let best = Infinity;
  for (const index of indexes) {
    for (const anchor of zoneAnchors[index] || []) {
      for (const coordinate of feature.geometry.coordinates) {
        best = Math.min(best, localDistanceMeters(coordinate, anchor));
      }
    }
  }
  return best;
}

function pointInRing([x, y], ring) {
  let inside = false;
  for (let current = 0, previous = ring.length - 1; current < ring.length; previous = current++) {
    const [xi, yi] = ring[current];
    const [xj, yj] = ring[previous];
    const crosses = (yi > y) !== (yj > y)
      && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function pointInPolygon(point, polygon) {
  if (!pointInRing(point, polygon[0])) return false;
  return !polygon.slice(1).some(hole => pointInRing(point, hole));
}

function pointInGeometry(point, geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some(polygon => pointInPolygon(point, polygon));
}

function featureTouchesBoundary(feature, boundary) {
  const coordinates = feature.geometry.coordinates;
  if (coordinates.some(point => pointInGeometry(point, boundary))) return true;

  // Long OSM ways can cross the boundary between sparse nodes. Sample each segment as well.
  for (let index = 0; index < coordinates.length - 1; index += 1) {
    const start = coordinates[index];
    const end = coordinates[index + 1];
    for (const fraction of [0.25, 0.5, 0.75]) {
      const sample = [
        start[0] + (end[0] - start[0]) * fraction,
        start[1] + (end[1] - start[1]) * fraction
      ];
      if (pointInGeometry(sample, boundary)) return true;
    }
  }
  return false;
}

const [map, boundary, zoneAnchors] = await Promise.all([
  fs.readFile(rawMapPath, "utf8").then(JSON.parse),
  fs.readFile(boundaryPath, "utf8").then(JSON.parse),
  fs.readFile(zoneAnchorsPath, "utf8").then(JSON.parse)
]);

const rejected = [];
const features = map.features.filter(feature => {
  const properties = feature.properties || {};
  const names = properties.timpark_names || [];
  const indexes = properties.indexes || [];

  if (names.length > 12 || indexes.length > 12) {
    rejected.push({ reason: "implausible-many-to-one", osm_name: properties.osm_name, osm_id: properties.osm_id, names: names.length, indexes: indexes.length });
    return false;
  }
  if (!featureTouchesBoundary(feature, boundary)) {
    rejected.push({ reason: "outside-timisoara", osm_name: properties.osm_name, osm_id: properties.osm_id, names: names.length, indexes: indexes.length });
    return false;
  }
  const zoneDistance = distanceToZoneAnchors(feature, indexes, zoneAnchors);
  if (zoneDistance > MAX_ZONE_ANCHOR_DISTANCE_M) {
    rejected.push({ reason: "outside-official-zone", osm_name: properties.osm_name, osm_id: properties.osm_id, names: names.length, indexes: indexes.length, zone_distance_m: Math.round(zoneDistance) });
    return false;
  }
  return true;
});

map.metadata = {
  ...(map.metadata || {}),
  cleanup: {
    boundary: "OpenStreetMap relation 6927733 (Timișoara administrative boundary)",
    rule: `Feature must touch the municipal boundary, be within ${MAX_ZONE_ANCHOR_DISTANCE_M} m of an official Timpark anchor for its index, and contain no more than 12 Timpark names/indexes.`,
    rejected_features: rejected.length
  }
};
map.features = features;

await fs.writeFile(mapPath, `${JSON.stringify(map)}\n`, "utf8");
await fs.writeFile(new URL("./data/rejected_map_features.json", import.meta.url), `${JSON.stringify(rejected, null, 2)}\n`, "utf8");

const reasons = Object.groupBy(rejected, item => item.reason);
console.log(JSON.stringify({
  retained: features.length,
  rejected: rejected.length,
  rejectedByReason: Object.fromEntries(Object.entries(reasons).map(([reason, items]) => [reason, items.length]))
}, null, 2));
