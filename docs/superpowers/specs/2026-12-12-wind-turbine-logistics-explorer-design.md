# Wind Turbine Logistics Explorer — Design

**Date:** 2026-12-12
**Status:** approved 2026-12-12
**Owner:** arifoyong
**Artifact:** `dist/wind-turbine-explorer.html` (single self-contained file)

---

## 1. Intent

An **internal enablement tool** for DHL logistics salespeople. It teaches them to see a wind
turbine as a logistics pipeline: what the machine is made of, how each part physically travels,
**who makes it and where**, and — the commercial point — which parts move **once** at install and
which come back **repeatedly** through maintenance and repair.

The recurring MRO stream is the thing salespeople currently overlook. The tool's success
condition is that a salesperson, after five minutes, can name three recurring flows that a wind
customer generates and name a manufacturer in each.

Not customer-facing. Candid framing is allowed: parts are described as freight, and manufacturer
names are presented as **accounts worth knowing**, not as an endorsement.

### Why now

Built from the user's own layout sketch (`draft_picture/draft_01.png`): isometric animated view,
two cutaways, and a parts table.

### Goals

- A salesperson can open one file on a locked-down laptop, offline, with no install.
- The turbine is legible: you can see the drivetrain inside the nacelle and the cabling inside the tower.
- Every part answers four questions: *what is it, where is it, how does it move, how often*.
- Every part carries 3–5 verified manufacturers with origin country and a source.
- Recurrence is a first-class property, not a footnote.

### Non-goals

- Not customer-facing; no DHL service names, pricing, or claims.
- No backend, accounts, analytics, or telemetry.
- Not a supplier database — 3–5 leaders per part, indicative and dated.
- No photoreal 3D or downloaded model assets.
- No authoring UI: content is edited in source and rebuilt.
- Not mobile-first; target is a 1366×768 laptop, degrading to tablet.

### Anti-goals

A tool that looks like a marketing microsite. A turbine that looks like a toy. Names without
sources — a DHL-branded artifact that misnames suppliers is worse than one that names fewer.

---

## 2. Audience and use

Internal sales, pre-call or in a training room, on a laptop, sometimes with no internet. They are
not engineers. Jargon is allowed only where the industry actually uses it (yaw, pitch, MRO,
heavy-lift), and each term gets a plain-language gloss on first use in the detail panel.

Secondary use: a trainer can drive it in front of a room — hence play/pause, explode, and a wind
slider that make motion visible from the back row.

---

## 3. Constraints

- **Offline-first.** No CDN, no web fonts, no remote images. All assets inline in one HTML file.
- **One machine class.** 4–5 MW onshore, ~130 m rotor, ~110 m hub, three-section steel tower. Every
  size, weight and transport story describes that class. Offshore is a later second platform, not a
  footnote to this one.
- **Brand-neutral shell.** Dark technical UI; a restrained accent is fine. No DHL logo or lockup
  (not cleared for use). A visible "Internal use only" marker and a "content verified" date.
- **Content accuracy.** Manufacturer names are verified against a source and the date recorded.
  Typical dimensions and weights are presented as ranges with "indicative" framing.
- **Distribution.** Double-click to open. No terminal, no server, no build tool on the user's machine.

---

## 4. Approaches considered

**A. Built app, shipped as one offline HTML file — chosen.**
Source as small ES modules, bundled by esbuild into a single self-contained `.html`. Keeps a clean,
handover-able codebase while the thing people actually receive is one file that opens anywhere.

**B. Hosted Vite app.** Better day-to-day, always current, a URL to share. Rejected: needs internet
and an owner for the deployment, precisely when a salesperson is on a customer's network or a
factory site.

**C. Flat static folder, no build.** `index.html` + `data.js` + local three.js. Rejected: browsers
block module loading from `file://`, so every user needs a local server. That is where it quietly
dies.

Decision: **A**.

---

## 5. What gets built

### 5.1 Form factor

One full-viewport dark scene. The 3D turbine occupies roughly the left 62%, the parts table the
right 38%. Selecting a part slides a detail panel over the table area; closing it returns to the
table. On widths below ~1100 px the table collapses to a bottom sheet.

```
┌────────────────────────────────────────┬──────────────────────────┐
│ WIND TURBINE · LOGISTICS EXPLORER      │  ALL STR DRV NAC TWR MRO  │
│ Internal use only · verified Dec 2026  │  ┌────────────────────┐  │
│                                        │  │ Component   Role   │  │
│                                        │  │ Gearbox     ...    │  │
│              ◯ ● ● ◯                   │  │ Bearing     ...    │  │
│             ╱ rotor                    │  │ Blade       ...    │  │
│            │  nacelle (cutaway)        │  │ ...                │  │
│            │                           │  └────────────────────┘  │
│            │  tower (cutaway)          │                          │
│          ▁▁▁▁▁▁▁▁                      │  24 parts · 9 recurring  │
│  ▶ ═══●═══ Wind 9 m/s   [Explode] [X-ray]│  [detail panel here]    │
└────────────────────────────────────────┴──────────────────────────┘
```

### 5.2 The 3D scene

Procedural, built from three.js primitives — no downloaded model. This is deliberate: it gives
exact control of the cutaways and keeps the file small. Proportions follow the 4–5 MW onshore class
fixed in 6.3 (~130 m rotor, ~110 m hub), so the model and the numbers in the table describe the same
machine.

- **Ground:** dark plane with a soft radial gradient, subtle grid, contact shadow.
- **Tower:** three tapered cylinder sections with visible flange rings, on a foundation pad.
- **Nacelle:** rounded shell (three-dimensional, not a box), with a spinner cone and hub.
- **Blades:** lofted geometry — several airfoil-ish cross-sections swept along a tapered, twisted
  path, root cylinder at the base. Three blades at 120°, pitchable at the root.
- **Drivetrain internals:** main shaft, main bearing housing, gearbox, generator, converter
  cabinet, transformer, two yaw drives, yaw bearing ring.
- **Nacelle-mounted:** anemometer mast (three cups) and wind vane at the rear.
- **Tower internals:** cable loop, ladder rails, service lift car.
- **Cutaway (X-ray):** the nacelle shell and tower switch to a clipped, inner-face material, so you
  look *inside* rather than through frosted plastic. Implemented with material clipping planes and
  `side: BackSide` on the shell.
- **Explode:** internal parts translate apart along the drivetrain axis, the nacelle shell lifts,
  the tower internals spread. Animated with easing, reversible.
- **Motion:** rotor rpm driven by the wind slider (0–25 m/s, doubled as Beaufort-ish descriptor),
  pitch changes at low/high wind, nacelle yaws toward the wind vector. Play/pause stops the rotor
  without resetting the scene.
- **Selection:** the selected part gets an emissive pulse and its neighbours dim slightly.
- **Hotspots:** a dot at each part's anchor, a short leader line and a label chip. HTML overlay
  driven by projected 3D anchors, occlusion-checked so labels do not float over solid geometry.
  Hovering a hotspot or a table row highlights the counterpart. Labels can be toggled off.
  **Only installed parts carry anchors.** MRO consumables are not bolted to the machine and get
  no dot; they are reached from the table, and each parent assembly's panel lists the recurring
  flows that come out of it.

Camera: orbit + zoom + pan, clamped so you can't go under the ground or into the tower. Two preset
views — *Whole machine* and *Nacelle detail* — plus a reset.

### 5.3 The parts table

Grouped and filterable, with a count line. Two filter axes:

- **Category tabs:** `ALL · STRUCTURE · DRIVETRAIN · NACELLE · TOWER · MRO`. MRO is a peer tab, not a
  footnote — it is the commercial point of the tool.
- **Recurrence chips:** `All · Install once · Recurring · Both`, cross-cutting the tabs, so a
  salesperson can ask "show me everything that comes back" in one click.

Columns: **Component · Role · Moves as · Recurrence**. Rows show colour-coded recurrence badges.
Clicking a row selects the part and opens the detail panel; hovering highlights it in 3D.
Keyboard navigable.

### 5.4 The detail panel

Sections, in order:

1. **Name** + industry aliases (e.g. "Gearbox / speed increaser").
2. **What it does** — 2–3 sentences, plain language.
3. **Where it sits** — position in the machine.
4. **How it moves** — typical dimensions, typical weight, freight mode and equipment, and the
   single sentence that names *the constraint* (why it's hard).
5. **Recurrence** — install-only, or the service cadence and what drives it.
6. **Who makes it** — 3–5 manufacturers with origin country, plus the verification date and sources.
7. **Sources** — labelled links, opened in a new tab.

A footer line on every panel: *Figures are indicative ranges; manufacturers verified [date].*

### 5.5 Controls

Bottom-left overlay: play/pause, wind speed slider with live value, Explode, X-ray, Labels,
preset views, reset. Top-left: title, "Internal use only", verification date. All controls are real
buttons with keyboard access; a `prefers-reduced-motion` setting starts paused and disables camera
easing.

---

## 6. Content model

### 6.1 Categories

`structure` · `drivetrain` · `nacelle` · `tower` · `mro`

### 6.2 Parts (~24 rows)

- **Structure:** foundation & anchor cage; tower sections; blades.
- **Drivetrain:** hub & spinner; pitch drive & pitch bearing; main shaft; main bearing; gearbox;
  generator.
- **Nacelle:** nacelle cover; yaw bearing & yaw drives; anemometer & wind vane; converter /
  power electronics; transformer; hydraulics & cooling.
- **Tower:** power cables & cable loop; service lift; slip ring & control cabinet.
- **MRO:** gear & bearing spare sets; lubricants & greases; power semiconductor spares (IGBT
  modules); blade repair composites; brake pads & friction material; sensors & control spares.

Balance target: at least **eight rows flagged recurring or both**, so the MRO story is visible from
the table alone.

### 6.3 Where the content lives

Plain ES modules under `src/data/`, bundled at build time. Nothing is fetched at runtime: a browser
blocks `fetch()` of a local JSON file from `file://`, so runtime-loaded data would break the very
double-click case this tool exists for. Editing content is editing a module and rebuilding — the
artifact has to be rebuilt to change anything anyway.

- `src/data/platform.js` — the machine class (4–5 MW onshore, ~130 m rotor, ~110 m hub, three-section
  tower) plus unit conventions. Copy references these constants rather than repeating numbers.
- `src/data/players.js` — the manufacturer registry, keyed by id.
- `src/data/parts.js` — the ~24 part records, referencing players by id.

Manufacturers live in **one registry**, not copied into each part. ABB, ZF and Flender each appear in
four or five rows; copying them means the same claim verified repeatedly and drifting apart. One
entry, one source, one date — and the build can prove every `playerId` resolves.

```js
// src/data/players.js
export const players = {
  flender: {
    id: 'flender',
    name: 'Flender (Winergy)',
    country: 'Germany',
    note: 'Gearboxes across several OEM platforms; large installed base.',
    source: { label: 'Flender wind gearboxes', url: 'https://...' },
    verifiedOn: '2026-12',
  },
  // ...
}
```

### 6.4 Record schema

```js
// src/data/parts.js
{
  id: 'gearbox',
  name: 'Gearbox',
  aka: ['Speed increaser'],
  category: 'drivetrain',
  anchor: 'gearbox',          // mesh group in the scene; null for MRO rows
  related: [],                // other part ids this one touches
  role: 'Two to three sentences...',
  location: 'In the nacelle, between the main shaft and the generator.',
  recurrence: 'both',         // 'install' | 'recurring' | 'both'
  cadence: 'Planned swaps and rebuilds...',   // null when install-only
  logistics: {
    typicalSize: '~2–3 m long, 1.5–2 m diameter',
    typicalWeight: '~15–40 t',
    movesAs: 'Heavy-lift / break-bulk, sea or road',
    equipment: 'Low-bed trailer, crane at both ends',
    constraint: 'Weight and centre of gravity — it needs a crane, not a forklift.'
  },
  playerIds: ['flender', 'zf', 'eickhoff'],
  sources: [ { label: '...', url: 'https://...' } ],  // size / weight / cadence claims
  verifiedOn: '2026-12'
}
```

MRO-only rows take `anchor: null` and point at the assemblies they come from:

```js
{
  id: 'bearing-spares',
  name: 'Bearing spare sets',
  category: 'mro',
  anchor: null,
  related: ['main-bearing', 'pitch-bearing'],
  recurrence: 'recurring',
  playerIds: ['skf', 'schaeffler', 'timken'],
  // ...
}
```

Every record must satisfy the lint check (section 8.2) before a build is considered good.

### 6.5 Candidate manufacturers to verify

Starting points only — each must be confirmed against a source before it ships.

| Area | Candidates |
|---|---|
| Foundation / anchor cages | Peikko, BWE, MT Højgaard, OEM in-house |
| Towers | CS Wind, Welcon, Windar, GRI, Bladt, Dajin, Vestas, Siemens Gamesa, Enercon |
| Blades | LM Wind Power, TPI Composites, Siemens Gamesa, Vestas, Nordex, Sinoma, Zhongfu |
| Gearboxes | Flender/Winergy, ZF, Eickhoff, Nanjing High Speed, Chongqing |
| Generators | ABB, Nidec/SSB, Siemens Gamesa, WEG, Wolong, Hitachi |
| Bearings | SKF, Schaeffler, Timken, NSK, Liebherr, thyssenkrupp rothe erde |
| Yaw / pitch drives | Bonfiglioli, Liebherr, Nabtesco, ZF, Flender |
| Anemometry | Thies Clima, Vaisala, NRG Systems, Ammonit, Lufft |
| Converters | ABB, Ingeteam, The Switch, Danfoss, Siemens Gamesa |
| Transformers | ABB, Siemens Energy, Hitachi Energy, SGB, CG Power |
| Cables | Prysmian, Nexans, NKT, Helukabel, LEONI |
| Service lifts | Alimak (Avanti), Safeworks, Power Climber |
| Lubricants | Shell, ExxonMobil (Mobil), Castrol, Klüber, Fuchs, TotalEnergies |
| Semiconductors | Infineon, ABB, Fuji Electric, Mitsubishi Electric, Semikron/Danfoss, Vishay |
| Blades repair / composites | Gurit, Westlake Epoxy, Sika, 3M, Scott Bader |
| Brakes | Svendborg (Altra), SIME, Antec, KTR |
| Sensors / controls | Bachmann, Beckhoff, Siemens, Phoenix Contact, ifm |
| Slip rings | Schleifring, Moog |

`wind` companies (Vestas, Siemens Gamesa, GE Vernova, Nordex, Enercon, Goldwind, Mingyang,
Envision) are treated as system integrators in an "About the OEMs" note rather than as part rows.

**Verification bar.** A name ships only with a source that ties the company to that component:
the manufacturer's own product or platform page, an annual report, or credible trade press
(Windpower Monthly, Windpower Engineering & Development, Wind Energy Update, a dated press
release). One source is enough for an obvious leader; a contended or minority name needs two. If a
name can't be tied to a source, it's dropped — fewer names, correctly placed, is the anti-goal this
serves. The research is done at build time and recorded with a `verifiedOn` date.

---

## 7. Architecture

```
wind-turbine/
  index.html                 template shell (dev + build entry)
  build.mjs                  esbuild bundle → inline → dist/
  package.json               three, esbuild
  src/
    main.js                  wiring, app state
    styles.css
    data/platform.js         machine class + units
    data/parts.js            the ~24 records
    data/players.js          manufacturer registry + sources
    scene/turbine.js         build the machine, expose part groups by anchor id
    scene/cutaway.js         clipping, explode, x-ray transitions
    scene/hotspots.js        projection, leader lines, occlusion
    ui/table.js
    ui/detail.js
    ui/controls.js
    ui/nogl.js               WebGL-unavailable fallback
    lint.mjs                 content + schema check
  dist/wind-turbine-explorer.html
  docs/superpowers/specs/
```

State lives in one small store: `{ selectedId, category, recurrence, windSpeed, playing, exploded,
xray, labelsOn, view }`. UI modules subscribe; the scene reads. No framework, plain DOM, CSS custom
properties for the palette.

**No-WebGL path.** If a context can't be created, the 3D area is replaced by a short message and a
static still of the machine; the table and every detail panel keep working. The content is the
product, so losing the renderer must not lose the content.

**Build:**
- `npm run dev` — esbuild serve + watch, opens on localhost.
- `npm run build` — bundle, inline JS and CSS into `index.html`, write
  `dist/wind-turbine-explorer.html`, fail on lint errors.
- Single-file output target under ~1.2 MB (three.js is the bulk).

---

## 8. Quality bar

### 8.1 Acceptance criteria

1. `dist/wind-turbine-explorer.html` opens from a file path, offline, with no console errors, in
   current Chrome and Edge.
2. Rotor, yaw, explode, x-ray, labels, and both preset views all work; the two cutaways read
   clearly at 1366×768 without zooming.
3. Every installed part has a hotspot and every hotspot opens the correct record. Every MRO row is
   reachable from the table and from at least one parent assembly's panel.
4. Every record passes lint: required fields, a valid category, an `anchor` that resolves or is
   explicitly null, 3–5 `playerIds` that all resolve in the registry, at least one source, a
   `verifiedOn` date.
5. At least 8 rows carry `recurring` or `both`.
6. Selecting a part is visible in both directions (table ↔ 3D) and reversible.
7. Keyboard-only operation of table, filters, and controls; visible focus states.
8. Reduced-motion preference starts paused and suppresses easing.
9. No external network requests when opened offline (verified in the network panel).
10. With WebGL disabled, the table and detail panels remain fully usable and the 3D area explains
    itself.

### 8.2 Lint

`src/lint.mjs` runs in `npm run build` and checks schema, player counts, source presence, category
validity, duplicate ids, and the recurring-row floor. Broken links are checked manually at
verification time, since the build may run offline.

### 8.3 Visual verification

Screenshot the built file at 1366×768 and 1920×1080 in the browser tool, in three states: default,
nacelle cutaway + explode, and a detail panel open. Check label collisions, contrast against the
dark ground, and that no hotspot sits over another part's geometry.

---

## 9. Content risk and how it's handled

- Manufacturer lists age. Every panel and the header carry a verification date; the design assumes
  re-verification before reuse, not perpetual accuracy.
- Weights and dimensions vary by platform. Always expressed as ranges, always labelled indicative,
  never as a spec table.
- Naming a manufacturer is presented as an account lead, with the source visible next to it.
- No DHL service names, no pricing, no volumes, no customer names.

---

## 10. Build order

1. Scaffold, build pipeline, single-file output proven with a placeholder scene.
2. Procedural turbine and camera, verified at both resolutions.
3. Cutaways, explode, motion, hotspots.
4. Table, detail panel, filters, keyboard path.
5. Content: verify and write all 24 records with sources.
6. Lint, screenshots, offline check, polish pass.

---

## 11. Left to the builder

Palette and type (dark technical, restrained accent). Blade lofting detail. Exact label offsets.
Whether the recurrence badge reads as text or a small glyph plus text. Panel transitions. File
naming inside `dist/`. Whether to add an "About the OEMs" note panel — recommended, not required.
