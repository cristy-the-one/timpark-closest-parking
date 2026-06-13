# Timpark Closest Parking Finder – Design Document

**Date:** 2026-06-13  
**Project location:** `d:/projects/timpark-closest-parking`  
**Status:** Design approved by user (all sections)

## Goal

Create a lightweight, fully static, interactive single-page web application that, given any address in Timișoara, computes and displays the top 5 closest on-street parking segments from the official Timpark tariff zone layer.

The solution must:
- Be based directly on the interactive map at https://www.timpark.ro/harta/ (reverse-engineered/extracted via the authoritative Anexa 3 "Definire zone tarifare" PDF containing ~312 street/segment entries).
- Clearly designate the "color" range (tariff zone) for each result using the official colors used on physical signs and the harta map.
- Support excluding specific colors/zones from the top-5 results (live filtering).
- Prioritize a fast, minimal, text-results-centered UI (list is primary) with an optional/toggleable map.
- Be easy to use on mobile, embeddable, and require zero build step or dependencies to run (open `index.html` directly or host the folder statically).

## Key Requirements (User Decisions)

- **Style (C):** Lightweight & focused utility. Fast minimal UI centered on the text results (top-5 list with color designations, distances, key info). Map is nice-to-have/optional/toggleable. Optimized for quick mobile use or embedding, low visual complexity.
- **Data scope (A):** Full fidelity — use the complete set of ~312 entries from the extracted Anexa 3 layer (no pruning to a subset).
- **Delivery format (B):** Small multi-file static (no build): `index.html` + `data/zones.json` + `app.js` + minimal `styles.css`. Everything works by opening `index.html`.
- **New feature:** Ability to exclude specific "colors" (tariff zones) from the proposed top choices. Implemented as live checkboxes that instantly re-rank the results from the full layer.

## Architecture

- **Pure static client-side application.** No backend, no server, no npm build, no external runtime dependencies beyond two CDNs (Tailwind Play for styling + Leaflet when the optional map is activated).
- **Data lives in one file:** `data/zones.json` is the single source of truth (the extracted layer).
- **All computation in the browser:** Geocoding (one Nominatim call), haversine distance, filtering by active zones, sorting, rendering.
- **Progressive enhancement for the map:** Leaflet is lazy-loaded only if the user opens the map toggle.
- **Zone exclusion is a first-class filter:** Applied before every top-5 calculation. Changing checkboxes instantly re-filters the 312 entries and re-ranks using the current user position.

## Folder Structure (Final)

```
timpark-closest-parking/
├── index.html
├── styles.css
├── app.js
├── data/
│   └── zones.json          # Full ~312 entries with pre-geocoded lat/lng
├── README.md
├── DATA.md                 # Extraction story + how to update for future Anexas
└── docs/
    └── superpowers/
        └── specs/
            └── 2026-06-13-timpark-closest-parking-design.md   # This document
```

## Data Model

### zones.json (the extracted layer)

Array of objects, one per street/segment from the Anexa 3 PDF:

```json
[
  {
    "street": "1 Decembrie 1918, Blvd.",
    "zone": "II",
    "spots": 40,
    "lat": 45.758,
    "lng": 21.235
  },
  {
    "street": "Huniade, Iancu, Piaţa",
    "zone": "I",
    "spots": 10,
    "lat": 45.752,
    "lng": 21.228
  }
  // ... total ~312 entries
]
```

- `street`: Exact name from the PDF (some boulevards have multiple entries for different zones).
- `zone`: "0" | "I" | "II" | "III"
- `spots`: Number of parking spots for that segment (from PDF).
- `lat` / `lng`: Pre-computed approximate center coordinates (street-level, obtained via public geocoding of "street, Timișoara, Romania"). Accuracy is sufficient for "closest 5" ranking.

**Color / Zone Mapping (official, matching signs and harta map):**
- 0 → Verde (green, progressive) — `#27ae60`
- I → Roșie (red) — `#c0392b`
- II → Galbenă (yellow) — `#f39c12`
- III → Albastră (blue) — `#2980b9`

A small static lookup in `app.js` also provides approximate current tariff hints (e.g. "≈ 2.50 lei/h") with a clear note that users must verify on timpark.ro for the latest rates.

The full 312-entry JSON will be generated once during creation (from the extracted PDF text + batch geocoding) and committed as-is.

## UI Layout & Content (Section 2 Details)

**Primary experience is the text list.** Map is secondary and toggleable.

**Top section (sticky on mobile):**
- Title + short subtitle explaining the source.
- Address input + "Find top 5" button + "Use my location" button.

**Zone exclusion controls (always visible, right below input):**
- Label: "Include zones (uncheck to exclude from results):"
- Four colored checkboxes/pills in a row (wrap on small screens):
  - ☑ Verde (0) [green]
  - ☑ Roșie (I) [red]
  - ☑ Galbenă (II) [yellow]
  - ☑ Albastră (III) [blue]
- Changing any checkbox instantly re-filters and re-ranks the top 5 using the current user position. No page reload or extra button.

**Results header:**
"Top 5 closest among selected zones (X of 312 segments)"

**Each result card (vertical list, mobile-friendly):**
- Colored zone badge (pill) matching the exact hex above, with text "Zona I - Roșie"
- Street name (exact)
- Spot count
- Distance in meters/km + estimated walk time (5 km/h pace)
- Approximate tariff hint (static)
- "Open in Google Maps" link (constructs a directions URL for the street + ", Timișoara")

**Map (collapsed by default):**
- "Show map" / "Hide map" toggle.
- When open: Leaflet map (OSM tiles) with user pin + up to 5 colored markers.
- Markers only for currently included zones and the current top-5 results.
- Click list item ↔ map marker sync (highlight + pan/popup).

**Responsive & complexity notes:**
- Single-column primary flow.
- Filters and list are the focus; map is visual aid only.
- Low visual complexity: clean cards, colored pills for instant recognition of "color range".

**Text mockup of core UI (post-search with one zone excluded):**

```
Timpark Closest Parking (full official layer)

Address in Timișoara:
[ Piata Victoriei, Timisoara ] [Find top 5] [Use my location]

Include zones (uncheck to exclude from results):
☑ Verde (0)   ☑ Roșie (I)   ☐ Galbenă (II)   ☑ Albastră (III)

Top 5 closest among selected zones (3 of 312 segments)

1. [Roșie (I) red pill]
   1 Decembrie 1918, Blvd. (segment)
   38 spots
   180 m (≈ 2 min walk)
   ≈ 2.50 lei/h (confirm on timpark.ro)
   [Open in Google Maps]

2. [Albastră (III) blue pill]
   ...

[Show map]
```

## Interaction Flow, Geocoding & Edge Cases (Section 3 Details)

**Main flows:**
- Load → zones.json loaded, all zones checked, no results yet.
- Find (typed address) → one Nominatim forward geocode → store user lat/lng → filter by active zones → haversine sort → render top 5 + update header.
- Filter change (any checkbox) → re-filter the in-memory 312 entries → re-sort using existing user position → instant list + map update. No new geocode.
- Use my location → browser geolocation → reverse geocode for display address → use precise lat/lng for distances → same top-5 logic.
- Map toggle → lazy-load Leaflet CDN only on first open. Render current top-5 markers (respecting active zones). Bidirectional click sync with list.

**Geocoding:**
- Forward: `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=...%20Timișoara`
- Reverse (location button): `/reverse?format=json&lat=...&lon=...`
- Polite headers (User-Agent) and respect for 1 req/sec policy.
- Store resolved user position in memory for the session so zone filters can re-rank without extra API calls.

**Error / Edge handling (graceful, no crashes):**
- Empty address → "Please enter an address."
- Geocode no results → "Could not find that address. Try a more specific one or use 'Use my location'."
- All zones unchecked → "Please select at least one zone."
- No segments after filter (rare) → appropriate message.
- Location permission denied → clear message + fall back to manual address.
- Distant address (>30 km) → still compute, but add note "This address appears far from central Timișoara."
- Network error → retry-friendly message.

**Performance:**
- 312 items = trivial JS sort/filter on every interaction.
- Only one Nominatim call per explicit "Find" or "Use my location".
- Map and Leaflet are 100% optional and deferred.

## Documentation & Maintenance

**README.md** (user-facing):
- How to open (`index.html` directly or host the folder).
- Quick usage (type address, use location, exclude zones via checkboxes).
- What the data represents (link to source Anexa 3 and harta).
- Limitations (approximate coords, no real-time availability, Nominatim policy).

**DATA.md** (maintainer-facing):
- Full story of how the layer was extracted (Anexa 3 PDF text + the harta page context).
- Exact color meanings and tariff zone rules.
- How the ~312 entries were turned into `zones.json` (including geocoding method).
- Step-by-step instructions to update when Timpark releases a new Anexa PDF:
  1. Extract new street/zone/spots table (PDF → text).
  2. Re-run (or manually assist) geocoding for the new list.
  3. Replace `data/zones.json`.
  4. Update date in UI/footer and DATA.md.
- Note on coordinate accuracy (street-level is sufficient and matches the nature of the official layer).

## Success Criteria

- The page opens instantly from the static folder and works on modern desktop + mobile browsers.
- Given a valid Timișoara address, it reliably returns the 5 closest segments from the *currently selected zones*, with clear color badges and useful info (distance, spots, tariff hint).
- Zone exclusion is obvious, live, and correctly narrows the results without requiring a new address search.
- Optional map provides visual context but does not dominate the experience.
- All edge cases produce helpful, non-breaking messages.
- Documentation (README + DATA.md) is sufficient for a future maintainer to update the layer when new official data is published.
- The delivered artifact matches the user's explicit request for a lightweight, full-fidelity, color-aware closest-parking utility based on the timpark.ro/harta/ layer.

## Limitations (Explicitly Documented)

- Coordinates are approximate (street centers), not individual parking bays.
- No real-time occupancy or dynamic pricing.
- Depends on Nominatim availability and rate limits for address lookup (one call per search).
- Tariff hints are static snapshots; official rates can change.
- The map is a simple Leaflet view — not a full recreation of the original interactive harta.
- Works best for addresses inside or near Timișoara; distant queries still function but may be less practically useful.

## Open Items / Decisions Made

- All major decisions captured in the sections above and approved by the user.
- No remaining open questions at time of writing.

---

**Design complete and approved.**  
Next step per process: self-review this document, then ask the user to review the written spec before transitioning to the implementation plan (via writing-plans skill).