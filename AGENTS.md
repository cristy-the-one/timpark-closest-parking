# DOX framework

- DOX is highly performant AGENTS.md hierarchy installed here
- Agent must follow DOX instructions across any edits

## Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable docs must stay understandable from the nearest applicable AGENTS.md plus every parent AGENTS.md above it

## Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path, read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide rules
7. If docs conflict, the closer doc controls local work details, but no child doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session before editing.

## Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child index changes. Update child docs when parent changes alter local rules. Remove stale or contradictory text immediately. Small edits that do not change behavior or contracts may leave docs unchanged, but the DOX pass still must happen.

## Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences, durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX Index
- Each parent explains what its direct children cover and what stays owned by the parent
- The closer a doc is to the work, the more specific and practical it must be

## Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user instructions; if there are no specific standards or instructions yet, leave it empty
- Verification must reflect an existing check; if no verification framework exists yet, leave it empty and update it when one exists

Default section order:
- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

## Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for risks that no longer exist

## Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

## User Preferences

When the user requests a durable behavior change, record it here or in the relevant child AGENTS.md

**Process note (user directive, 2026-06-13):** The implementation plan at `docs/superpowers/plans/2026-06-13-timpark-closest-parking-plan.md` (and matching design spec) described a zones.json + Leaflet "closest parking" variant. The user stopped that Grok session before completion. The current project state (SVG-based tappable map, point-to-line candidate ranking, fully offline bundle via timpark_data.js, no external CDNs or zones.json at runtime) is due to Codex and is 90% functional. Small known rendering issue with the labels of the candidate streets: each char has a white outline (stroke + paint-order), and labels are rendered overlapping (textPath placement on close/short road segments causes glyphs to pile up), so the actual text of the name of the street ends up not legible. Relevant code and all documentation (including the stopped plan/spec) must remain in the git repo; do not delete or untrack them.

## Child DOX Index

Scanned 2026-06-13 (DOX closeout after user-halted prior Grok plan session; current SVG implementation state by Codex). Root AGENTS.md owns project-wide contracts + DOX process. No child AGENTS.md files are present.

### Ownership & Structure
- `/` (root): Dependency-free static Timpark street-zone finder. Owned by this AGENTS.md.
  - `index.html`: Semantic mobile UI with the tappable SVG map, controls, results, methodology, and attribution.
  - `styles.css`: Responsive layout, SVG road styling, zone colors, controls, and result cards.
  - `app.js`: SVG rendering/pan/zoom, WGS84 projection, point-to-line distance, confidence ranking, ambiguity logic, GPS, CSV validation, and results.
  - `data/timpark_zone_streets.csv`: Bundled Timpark street/index catalog.
  - `data/timpark_osm_roads.raw.geojson`: Immutable pre-cleanup matched extraction.
  - `data/timpark_osm_roads.geojson`: Cleaned runtime OSM geometry and audited Timpark mappings.
  - `data/timisoara_boundary.geojson`: OSM administrative boundary used to exclude surrounding settlements.
  - `data/timpark_zone_anchors.json`: Official Timpark polygon/marker coordinates used to reject same-name roads far from their index.
  - `data/timisoara_named_roads.osm`: Source OSM named-road snapshot for the reference layer.
  - `data/timisoara_reference_roads.geojson`: Muted full-road SVG reference layer.
  - `data/rejected_map_features.json`: Audit log of outside-boundary and implausible mapping records.
  - `data/timpark_data.js`: Generated classic-script runtime bundle for direct `file://` operation.
  - `build-data-bundle.mjs`: Dependency-free maintainer command that regenerates `data/timpark_data.js` from the CSV and GeoJSON sources.
  - `clean-map-data.mjs`: Applies the municipal boundary and mapping-cardinality rules before bundling.
  - `build-reference-map.mjs`: Builds the municipal named-road reference layer from the OSM XML snapshot.
  - `README.md`: User-facing usage, features, limitations, a11y notes.
  - `DATA.md`: Maintainer doc (data extraction from Anexa 3 PDF, zone meanings, exact update workflow for future Anexas).
  - `docs/superpowers/`: Plans + specs (implementation plan, design doc). Reference only; not runtime.
  - `.git/`: History (tracked changes only; untracked design/AGENTS items ignored per .gitignore patterns).

### Local Contracts (relevant to edits)
- Edits to app.js / index.html / styles.css must preserve the static, dependency-free runtime and the tap/GPS-to-ranked-road workflow.
- Runtime must not require Python, a backend, CDN libraries, map tiles, or desktop-only behavior.
- Double-clicking `index.html` under `file://` must load all runtime data without `fetch()` or browser security workarounds.
- The SVG map and result layout must remain usable at 320–400 px phone widths.
- SVG projection must preserve real-world local metre proportions; longitude degrees must be corrected by latitude before rendering.
- Geometry decisions must stay auditable through distance, OSM way ID/class, Timpark indexes, and name score.
- Runtime GeoJSON must exclude surrounding-settlement copies and mappings with more than 12 Timpark names or indexes.
- Colored roads must remain spatially close to their official Timpark index anchors; the full OSM road network belongs only in the muted toggleable reference layer.
- Only current parking candidates receive map labels; labels must follow road geometry (via textPath on the longest matching feature for the name), remain upright, and retain a compact readable screen size while zooming. Labels use white stroke outline (via CSS stroke + paint-order: stroke fill) for contrast over roads.
- Selecting a map point should focus the SVG view around that point so candidate labels are readable without oversized typography.
- Known gap at 90% state (Codex delivery): candidate street labels can have overlapping glyphs (textPath on short segments or spatially close candidates causes chars to render on top of each other), making the street name text illegible in some views. This violates the readability contract above until fixed.
- All meaningful changes require DOX pass (re-scan, update nearest owning AGENTS.md + Child Index) before close.
- Verification for UI/JS changes: JavaScript syntax check, GeoJSON/CSV contract check, phone viewport browser render, real map tap, no horizontal overflow, and no console errors. Label rendering must be spot-checked for legibility of candidate street names (no overlapping glyphs, white outline present but not obscuring).

### Work Guidance
- Prefer browser-native APIs and simple JavaScript over adding dependencies.
- Treat the CSV, GeoJSON, and generated JavaScript runtime bundle as one versioned data release and document refreshes in DATA.md.
- Re-read this AGENTS.md before touching core files.

### Verification
- Existing: `node --check app.js`, `git diff --check`, data contract inspection, and a headless 390×844 browser interaction test using the direct `file://` URL.
- Browser verification must render more than 2,000 SVG road paths, tap a known mapped coordinate, produce result cards, report no console errors, and keep document width equal to viewport width.
- DOX: update index on changes; run existing verification.

No nested child AGENTS.md created (project remains simple flat static files; no sub-boundaries warranting separate contracts yet). Rebuild index on next structural change.
