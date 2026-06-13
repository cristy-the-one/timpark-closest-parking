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

## Child DOX Index

Scanned 2026-06-13 (post Task 5 Step 2 polish + combined Step 3 docs). Root AGENTS.md owns project-wide contracts + DOX process. No child AGENTS.md files present along paths (confirmed via recursive dir + grep for "AGENTS.md").

### Ownership & Structure
- `/` (root): Overall project (lightweight static Timpark closest parking finder). Owned by this AGENTS.md.
  - `index.html`: UI skeleton (header, address form, zone pills, #results, map toggle, footer). Tailwind CDN + styles.css link + app.js script.
  - `styles.css`: Custom styles (zone badges, .result-card, responsive map/list, focus/hover polish). No logic.
  - `app.js`: All runtime logic (ZONE_COLORS, TARIFFS, haversine, geocode, loadZones, filterAndRank, renderResults + wrapper, edge messages, lazy Leaflet, accessibility polish, event wiring). Single source for behavior.
  - `data/zones.json`: Authoritative 312-entry layer (street, zone, spots, lat, lng). Immutable except via documented refresh.
  - `README.md`: User-facing usage, features, limitations, a11y notes.
  - `DATA.md`: Maintainer doc (data extraction from Anexa 3 PDF, zone meanings, exact update workflow for future Anexas).
  - `docs/superpowers/`: Plans + specs (implementation plan, design doc). Reference only; not runtime.
  - `.git/`: History (tracked changes only; untracked design/AGENTS items ignored per .gitignore patterns).

### Local Contracts (relevant to edits)
- Edits to app.js / index.html / styles.css must preserve: static file nature, reuse of existing constants (ZONE_COLORS/TARIFFS), live filter behavior, render paths, no new external deps.
- All meaningful changes require DOX pass (re-scan, update nearest owning AGENTS.md + Child Index) before close.
- Verification for UI/JS changes: manual browser test (phone portrait ~360-400px via devtools, keyboard Tab nav on filters/results/toggle, aria inspection, tariff visibility, re-test live exclusion after resize).
- Commit discipline per plan: specific messages and add lists for Task 5 steps.
- Prefer JS for dynamic a11y/attributes (e.g. applyAccessibilityPolish) over HTML edits.

### Work Guidance
- Follow the approved 2026-06-13 implementation plan task-by-task.
- Use search_replace for precise edits; read before edit.
- For polish (Task 5 Step 2): focus on responsive (JS map resize), a11y (aria on filters group/checkboxes/results/map + focus rings + cards), tariff hints in cards. Minimal surface.
- For docs steps: update README fully + create DATA.md exactly matching plan spec.
- No new files unless plan explicitly requires (DATA.md is one such case). No YAGNI.
- Always run plan-specified git commands after step work.
- Re-read this AGENTS + plan/spec before touching core files.

### Verification
- Existing: manual browser open + console + specific tests in plan (address/Find/Location/zone exclusion/map/edges).
- For a11y/responsive (this level): phone view layout (no horiz scroll, stacks, readable), Tab order (address row → zone pills in sequence → results → map toggle), focus visible, aria attributes present on #zone filters container, checkboxes, #results (aria-live), map btn, cards; tariff text visible in .meta of every card; re-test filters + Find post-resize/keyboard.
- DOX: update index on changes; run existing verification.

No nested child AGENTS.md created (project remains simple flat static files; no sub-boundaries warranting separate contracts yet). Rebuild index on next structural change.