# Timpark Closest Parking Finder

Lightweight, fully static single-file web page (index.html + styles.css + app.js + data/zones.json) for finding the top 5 closest on-street parking segments from the official Timpark tariff layer (Anexa 3, ~312 entries) in Timișoara. Supports live exclusion of tariff zones (colors) and an optional Leaflet map.

No build step, no server, no backend required. Works by opening `index.html` directly in any modern browser (or serving the folder statically).

## Features
- Enter any Timișoara address or use browser geolocation ("Use my location").
- Live zone filters (4 colored pills): uncheck to instantly exclude that tariff color from results and re-rank the top 5.
- Results show: zone color badge, street name, spot count, distance + walk time estimate, tariff hint (≈ X lei/h — confirm on timpark.ro), "Open in Google Maps" link.
- Optional "Show map" toggle loads Leaflet on demand (OSM tiles + colored markers for results + your location pin). Bidirectional sync: click card ↔ fly to marker.
- Edge handling: empty address, geocode fail, geolocation errors, all zones off, etc. (messages shown in results area).
- Fully responsive (stacks on phone), keyboard accessible, screen-reader friendly (ARIA on filters group, live results, map controls, etc.).

## How to Use
1. Open `index.html` in your browser.
2. Type an address in Timișoara (e.g. "Piata Victoriei" or "Bulevardul Eroilor") and click **Find top 5**, or click **Use my location**.
3. Results appear as a list of up to 5 closest segments among the selected zones (initially all 4).
4. Uncheck any zone pill (Verde/0, Roșie/I, Galbenă/II, Albastră/III) — the list + map update live without re-searching.
5. Click **Show map** to load an interactive map (first toggle fetches Leaflet CDN). Markers are colored by zone; click cards or markers to sync.
6. Use the Google Maps links in cards for navigation.

Zone exclusion is the key feature: it filters the full 312 before distance ranking using the current user position.

## Data & Tariffs
- Source: full official Timpark "Anexa 3 - Definire zone tarifare" layer (~312 street segments).
- Zones/colors (matching physical signs and timpark.ro/harta):
  - 0 (Verde/green) — progressive tariff
  - I (Roșie/red)
  - II (Galbenă/yellow)
  - III (Albastră/blue)
- Tariff hints in cards are approximate static values (in lei) with explicit note to confirm current rates on timpark.ro (rates can change).
- Coordinates are approximate street-level centers (sufficient for closest-5 ranking); not precise bay locations.

See `DATA.md` for extraction details and update process.

## Limitations
- Coordinates are approximate (street centers from public geocoding), not individual parking spots.
- No real-time occupancy, availability, or dynamic pricing.
- Relies on Nominatim (OpenStreetMap) for geocoding — subject to rate limits and availability (one call per Find/Use location).
- Tariff values are snapshots; always verify live on the official site.
- Map is a simple optional Leaflet view (not a full recreation of the Timpark interactive harta).
- Best for addresses in/near central Timișoara; distant results still compute but may be less useful.
- Static files only — no persistence, accounts, or updates without replacing zones.json.

## Accessibility & Mobile
- Native keyboard navigation (Tab order: address → Find → Use location → 4 zone checkboxes → result links → map toggle).
- Visible focus rings on controls.
- ARIA: labelled filter group (role=group), descriptive aria-labels on zone checkboxes, aria-live polite region on results for live updates, aria-expanded/controls on map toggle, aria-label on visible map, role=article + labels on result cards.
- Responsive: single column, pills wrap, cards stack, map height reduces on very small screens. JS ensures map resizes on orientation/resize changes.
- Test with browser DevTools device mode (e.g. 375px width phone portrait) + Narrator/VoiceOver.

## Development / Running
- Just open `index.html` (file:// is fine for this app).
- For CORS-free geocoding in some setups, use a simple local server: `python -m http.server` or `npx serve`.
- All logic (filterAndRank, haversine, Nominatim calls, render, lazy Leaflet) is in `app.js`.
- To update data: see `DATA.md`.

Data from official Timpark Anexa 3. Educational / utility project.
