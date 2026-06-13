# Runtime Data Contract

## Street catalog

`data/timpark_zone_streets.csv` contains:

- `index`: Timpark group index (`G1`–`G12`, `R1`–`R6`, `V1`–`V6`, `A1`–`A12`).
- `street`: street text collected from the public Timpark map sidebar.

The index prefix determines the color: `G` yellow, `R` red, `V` green, and `A` blue.

## Offline map

`data/timpark_osm_roads.raw.geojson` is the immutable matched extraction. `data/timpark_osm_roads.geojson` is the cleaned runtime geometry source. Every retained feature is an OSM `LineString` with:

- `osm_id`, `osm_name`, and `highway`
- `timpark_names`
- `indexes` and `color_labels`
- `name_score`, retained as audit evidence

The GeoJSON metadata records the OpenStreetMap/Overpass source, extraction bounds, generation time, license, and matching threshold.

`data/timisoara_boundary.geojson` contains OSM administrative relation `6927733`. `clean-map-data.mjs` uses it to remove matched road copies in surrounding settlements. It also rejects implausible many-to-one mappings, such as a generic `Strada V` feature carrying hundreds of unrelated Timpark names. Rejected records are retained in `data/rejected_map_features.json` for audit.

`data/timisoara_reference_roads.geojson` is built from `data/timisoara_named_roads.osm`. It contains all named OSM highway ways touching the municipal boundary and is rendered below Timpark roads at low opacity. `build-reference-map.mjs` regenerates this layer.

For colored Timpark candidates, `clean-map-data.mjs` also requires each feature to be within 1,800 metres of the official Timpark polygon/marker for one of its indexes, stored in `data/timpark_zone_anchors.json`. This removes same-name roads in adjacent neighborhoods or settlements, including the incorrect southern `Strada Daliei` copy.

## Browser bundle

`data/timpark_data.js` is a generated classic JavaScript bundle that assigns the CSV rows and GeoJSON object to `window.TIMParkData`. `index.html` loads it before `app.js`, allowing the complete app to run when opened directly through `file://` without using `fetch()`.

The CSV, raw GeoJSON, boundary, cleaned GeoJSON, and rejection report form the auditable data chain. Regenerate the JavaScript bundle whenever the cleaned source changes; do not edit generated files by hand.

Run `node build-reference-map.mjs`, `node clean-map-data.mjs`, and then `node build-data-bundle.mjs` from the repository root after regenerating source OSM or Timpark data.

## Browser decision logic

1. Convert the selected SVG point back to WGS84 longitude/latitude.
2. Calculate the shortest local-metre distance to each line segment.
3. Keep roads within the configured search radius.
4. Deduplicate OSM road/index combinations.
5. Rank with 60% geometric proximity, 30% Timpark-to-OSM name evidence, and 10% OSM road class.
6. Mark multiple candidates as ambiguous when the runner-up is within GPS accuracy or within 0.12 confidence of the best result.

The SVG projection converts longitude and latitude differences to local metres at Timișoara’s midpoint latitude before fitting them into the viewport. This prevents geographic geometry from being stretched to the SVG’s rectangular dimensions.

The implementation is in `app.js`; no preprocessing occurs on the user’s device.

## Refresh workflow

When Timpark or OSM data changes, regenerate the source files and browser bundle together, then verify:

- every CSV index uses an allowed prefix;
- every GeoJSON feature is a `LineString` with at least two coordinates;
- every feature has one or more Timpark indexes;
- no retained feature has more than 12 Timpark names or indexes;
- every retained feature touches the OSM Timișoara administrative boundary;
- known single-road and intersection coordinates return expected ranked choices;
- the phone viewport has no horizontal overflow.

Do not manually edit GeoJSON coordinates without recording the source and reason.
