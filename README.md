# Timpark Street Zone Finder

A dependency-free static mobile web app for checking which Timpark streets are near a selected GPS coordinate in Timișoara.

## What it does

- Renders the bundled Timpark/OpenStreetMap road geometry as a responsive SVG.
- Provides a toggleable muted layer of 5,556 named OSM streets beneath the colored Timpark candidates for geographic inspection.
- Uses a map tap or browser GPS position as the query coordinate.
- Calculates shortest point-to-road distance entirely in browser JavaScript.
- Ranks nearby options using distance, audited street-name match quality, and OSM road class.
- Reports ambiguity at intersections or when alternatives are inside the selected GPS accuracy.
- Displays the Timpark color group and indexes such as `G1`, `R3`, `V2`, or `A10`.
- Labels only the currently ranked candidate streets directly along their road geometry.

## Runtime

The app uses only `index.html`, `styles.css`, `app.js`, and files in `data/`. It has no Python, backend, framework, map-tile, geocoding, or CDN dependency at runtime.

You can double-click `index.html` and use the full map under `file://`. The runtime data is loaded through the local classic script `data/timpark_data.js`, avoiding browser restrictions on `fetch()` from local files. Static hosting also works.

## Install as an app (offline)

When served over HTTPS (for example GitHub Pages), the app is a Progressive Web App. A service worker (`sw.js`) precaches the shell and all data, so after the first online visit it loads instantly and works with no connection.

- iPhone (Safari): open the URL, then Share → **Add to Home Screen**.
- Android (Chrome): use the **Install app** prompt or the menu.

To regenerate icons after editing the marker design, run `node build-icons.mjs`. After changing any cached file, bump `CACHE_VERSION` in `sw.js` so clients pick up the update.

## Data

- `data/timpark_zone_streets.csv`: Timpark street/index catalog collected from the public Timpark map.
- `data/timpark_osm_roads.raw.geojson`: original matched extraction retained for audit and repeatable cleanup.
- `data/timpark_osm_roads.geojson`: boundary-filtered runtime road lines with Timpark names, indexes, colors, OSM way IDs, road classes, and name-match evidence.
- `data/timisoara_reference_roads.geojson`: full named OSM street network used as the muted offline reference layer.
- `data/timpark_data.js`: generated browser bundle containing both datasets for direct `file://` use.

The current bundle contains 319 catalog rows, 291 distinct catalog names, 260 mapped name variants, 2,315 cleaned Timpark line segments, and 5,556 reference-road segments.

After regenerating source map data, run `node clean-map-data.mjs` and then `node build-data-bundle.mjs`.

## Interaction

1. Tap the SVG map to place a coordinate.
2. Use `+`, `−`, and drag to inspect dense areas.
3. Adjust GPS accuracy when appropriate.
4. Review every ranked candidate and its distance/evidence.
5. Optionally use browser GPS; location access generally requires HTTPS in production.

## Important limitation

The result means “near a mapped Timpark street.” It does not prove that the point lies inside a legal parking bay or tariff polygon. Physical signs and official Timpark information remain authoritative.

OpenStreetMap data is © OpenStreetMap contributors and available under ODbL 1.0.
