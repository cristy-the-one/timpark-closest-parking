# Timpark Data Layer — DATA.md

This document explains the origin of `data/zones.json` (the 312-entry full-fidelity layer), the meaning of the tariff zones/colors, and the exact process to update the data when Timpark publishes a new Anexa PDF.

## Data Source
- Official: Timpark S.A. "Anexa 3 - Definire zone tarifare" (part of the public documentation accompanying the interactive map at https://www.timpark.ro/harta/).
- The JSON contains one object per street/segment entry extracted from the PDF table:
  - `street`: exact name as published (some boulevards/places have multiple rows for different zones).
  - `zone`: "0" | "I" | "II" | "III"
  - `spots`: number of parking spots declared for that segment.
  - `lat` / `lng`: approximate decimal degrees (WGS84) of the street/segment center in Timișoara.
- Total: 312 entries (no pruning; full layer fidelity).
- Coordinates were obtained via batch public geocoding ("<street>, Timișoara, Romania") using a Nominatim-compatible service at data creation time. Street-level accuracy is by design sufficient for "closest 5" ranking and distance ordering within the city. Individual parking bay precision is neither claimed nor required.

The raw layer was reverse-engineered from the timpark.ro/harta/ public map + the authoritative PDF table (no scraping of private data).

## Zone / Color / Tariff Meanings (Official)
These match the physical street signs and the colors used on the official Timpark map:

- **0 — Verde (green)**: Progressive tariff zone (highest rate band; often central/high-demand). Color `#27ae60`.
- **I — Roșie (red)**: Standard red zone. Color `#c0392b`.
- **II — Galbenă (yellow/amber)**: Standard yellow zone. Color `#f39c12`.
- **III — Albastră (blue)**: Standard blue zone (lowest of the four). Color `#2980b9`.

In the UI:
- Zone pills and badges use the exact hex values above (with dark text on yellow for contrast).
- Tariff hints shown per result are static approximations drawn from public rate tables at the time of implementation (values stored in `app.js` TARIFFS). All hints include the explicit reminder "— confirm on timpark.ro" because rates are subject to change by the operator.

Zone exclusion in the app filters the full 312 before haversine ranking, exactly as described in the design.

## How the Initial zones.json Was Produced
1. Extracted the complete street/zone/spots table from the published Anexa 3 PDF (text or tabular copy).
2. For each unique row, performed forward geocoding of the street name + ", Timișoara, Romania" (public Nominatim/OpenStreetMap endpoint, polite headers, one request per entry or small batches).
3. Stored the returned lat/lng (rounded to 3 decimals in the committed file) alongside the original fields.
4. Validated row count == 312 and that all four zones are represented.
5. Committed `data/zones.json` verbatim (no post-processing, no deduping of streets that legitimately appear in >1 zone).

See git history for the initial addition commit and any later data refreshes.

## How to Update When a New Anexa Is Released
Timpark periodically updates the tariff layer (new streets, changed spot counts, re-zonings, or rate bands). To keep the tool accurate:

1. **Obtain the new PDF**: Download the latest "Anexa 3 - Definire zone tarifare" (or equivalent) from timpark.ro (usually linked from the harta page or legal/transparent documents section). The PDF contains the authoritative table.

2. **Extract the table**:
   - Copy the rows into a structured format (CSV, spreadsheet, or direct text).
   - Columns needed: street/segment name, zone (0/I/II/III), number of spots.
   - Preserve exact street wording (including "Blvd.", "Piata", "Aleea", "- tarif progresiv" suffixes, etc.).
   - Note any new entries or removals. Aim for exact parity with the published count.

3. **Re-geocode**:
   - For every row, geocode `street + ", Timișoara, Romania"` using the same public service (Nominatim or equivalent).
   - Use the same polite User-Agent and rate limiting (≤1 req/sec).
   - Record lat/lng to ~3-6 decimal places. If a geocode fails or returns a poor result, fall back to a nearby known point or manual map inspection (e.g. from the official harta) and document the choice.
   - Keep the same output schema as the existing zones.json.

4. **Replace the data file**:
   - Overwrite `data/zones.json` with the new array (valid JSON, UTF-8).
   - Verify length and that `zone` values are only the four allowed strings.
   - Optionally run a quick local test: open index.html, search a known central point (Piata Victoriei), confirm expected zones appear/excluded correctly.

5. **Update metadata**:
   - Bump any "data as of" date references in `index.html` footer, README, and this file.
   - Update this DATA.md with the new Anexa date/version and extraction notes.
   - Commit with a message like: `data: refresh zones.json from <new Anexa date> (312 entries, re-geocoded)`.

6. **Test matrix** (minimum):
   - Central address with all zones → top 5 sensible order + correct badges.
   - Exclude one zone (e.g. uncheck II) → no yellow results in list or map.
   - All zones off → polite message, no crash.
   - Distant address (>25 km) → still works, may show warning context in future.
   - Map toggle + marker sync + filter live update while map open.
   - Mobile viewport + keyboard tab through filters and results.

## Coordinate Accuracy & Caveats
- Street-center approximation is intentional and matches the granularity of the source PDF (which describes segments, not bays).
- For production routing apps a more precise layer (with per-bay or kerb-line geometry) would be needed; this tool is deliberately a lightweight closest-segment finder.
- Geocoding quality can vary slightly by service and over time (street renames, construction). Always validate a few central and peripheral results manually against the official harta after a refresh.

## Versioning
The `zones.json` file is the single source of truth. The app (app.js) has no hardcoded list — it fetches the JSON at runtime. Therefore updating data requires only replacing the file (plus docs).

Contact / maintenance note: This is a static educational utility. For official real-time data and current tariffs always refer directly to https://www.timpark.ro/ and the physical signage.

Last data refresh notes will be recorded in git commits and updates to this file.
