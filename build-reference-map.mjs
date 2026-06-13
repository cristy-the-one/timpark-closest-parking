import fs from "node:fs/promises";

const osmPath = new URL("./data/timisoara_named_roads.osm", import.meta.url);
const boundaryPath = new URL("./data/timisoara_boundary.geojson", import.meta.url);
const outputPath = new URL("./data/timisoara_reference_roads.geojson", import.meta.url);

function decodeXml(value) {
  return value.replaceAll("&quot;", '"').replaceAll("&apos;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
}

function pointInRing([x, y], ring) {
  let inside = false;
  for (let current = 0, previous = ring.length - 1; current < ring.length; previous = current++) {
    const [xi, yi] = ring[current], [xj, yj] = ring[previous];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function insideBoundary(point, geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some(polygon => pointInRing(point, polygon[0]) && !polygon.slice(1).some(hole => pointInRing(point, hole)));
}

const [xml, boundary] = await Promise.all([
  fs.readFile(osmPath, "utf8"),
  fs.readFile(boundaryPath, "utf8").then(JSON.parse)
]);

const nodes = new Map();
for (const match of xml.matchAll(/<node\s+id="(\d+)"\s+lat="([^"]+)"\s+lon="([^"]+)"[^>]*\/>/g)) {
  nodes.set(match[1], [Number(match[3]), Number(match[2])]);
}

const features = [];
for (const match of xml.matchAll(/<way\s+id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
  const body = match[2];
  const tags = Object.fromEntries([...body.matchAll(/<tag\s+k="([^"]+)"\s+v="([^"]*)"\s*\/>/g)].map(tag => [decodeXml(tag[1]), decodeXml(tag[2])]));
  if (!tags.highway || !tags.name) continue;
  const coordinates = [...body.matchAll(/<nd\s+ref="(\d+)"\s*\/>/g)].map(node => nodes.get(node[1])).filter(Boolean);
  if (coordinates.length < 2 || !coordinates.some(point => insideBoundary(point, boundary))) continue;
  features.push({
    type: "Feature",
    properties: { osm_id: match[1], name: tags.name, highway: tags.highway },
    geometry: { type: "LineString", coordinates }
  });
}

const collection = {
  type: "FeatureCollection",
  metadata: { source: "OpenStreetMap named highways", boundary: "OSM relation 6927733", license: "ODbL 1.0; © OpenStreetMap contributors" },
  features
};
await fs.writeFile(outputPath, `${JSON.stringify(collection)}\n`, "utf8");
console.log(`Wrote ${features.length} reference road segments.`);
