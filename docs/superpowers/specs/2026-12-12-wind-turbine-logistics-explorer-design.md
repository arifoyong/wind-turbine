# Wind Turbine Logistics Explorer — Design

**Date:** 2026-12-12 · **revised:** 2026-12-13
**Status:** awaiting approval of revision 2
**Owner:** arifoyong
**Artifact:** `dist/wind-turbine-explorer.html` (single self-contained file)

---

## 1. Intent

An **internal enablement tool** for DHL logistics salespeople. It teaches them to see a wind
turbine as a logistics pipeline: what the machine is made of, how each part physically travels,
**who makes it and where**, and — the commercial point — which parts move **once** at install and
which come back **repeatedly** through maintenance and repair.

Not customer-facing. Manufacturer names are presented as accounts worth knowing, not endorsements.

### Why revision 2

Revision 1 showed the whole machine and let the user explode it and turn the skin translucent.
That asked a salesperson to assemble the inside of a nacelle in their head. Revision 2 replaces
that with **stages**: the machine outside, then the nacelle, the control room, the tower and the
hub as places you go *into*. Each stage is a scene with its own camera, its own hotspots and its
own parts. Nothing is exploded and nothing is see-through; you simply stand inside.

### Goals

- One file, offline, opens by double-click.
- Exterior view reads instantly: five labelled assemblies, nothing else.
- Every stage answers *what is this, where is it, how does it move, how often*.
- Recurrence is a first-class property; the MRO story survives the restructure.
- Motion teaches: the shaft turns, the nacelle yaws, the blades pitch.

### Non-goals

- Not customer-facing; no DHL service names, pricing, volumes or customer names.
- No backend, accounts or telemetry.
- Not a supplier database: 3–5 leaders per part, sourced and dated.
- No photoreal assets; procedural geometry only.
- No exploded view, no x-ray, no free-form camera presets. Those are removed by design.

---

## 2. Audience and use

Internal sales, pre-call or in a training room, on a laptop, sometimes with no internet. They are
not engineers. The tool must survive being driven by someone who has never opened it before:
five things to click outside, a way back from every stage, and no hidden gestures.

---

## 3. Constraints

- **Offline-first.** No CDN, no web fonts, no remote images; all assets inline.
- **One machine class.** 4–5 MW onshore, ~130 m rotor, ~110 m hub, three-section tower.
- **One WebGL context.** Stages are camera positions plus visibility, not five renderers.
- **Units:** metric, ranges prefixed `~`, labelled indicative.
- **Copy:** "Internal use only" and the two disclaimers stay in the header.
- **Target:** 1366×768 laptop first; tablet width must stay usable.
- **Accessibility:** full keyboard path, visible focus, `prefers-reduced-motion` respected.
- **Content integrity:** a manufacturer ships only with a source and a `verifiedOn` date.

---

## 4. Approaches considered (revision 2)

**A. One scene, five stages — chosen.** A single three.js scene holds the exterior, the nacelle
interior, the control room, the tower interior and the hub interior. A stage is a camera pose plus
a visibility set plus a hotspot set. Switching is a camera flight and a fade.

- *Trades off:* all geometry lives in memory at once (fine: a few thousand triangles) and stage
  switching must be disciplined about what is visible.

**B. Five scenes with five renderers.** Cleaner separation, but five WebGL contexts on a laptop
is exactly where browsers start evicting contexts, and the single-file budget doubles.

**C. Overlay illustration for interiors.** Cheap, but the whole point is spatial understanding;
a static drawing would not teach the layout.

Decision: **A**.

---

## 5. What gets built

### 5.1 Stages

| Stage | Camera stands | Shows | Hotspots |
|---|---|---|---|
| **Exterior** (default) | Outside, isometric | Foundation, tower, nacelle shell, hub + blades, anemometer | 5 |
| **Nacelle** | Inside, beside the drivetrain | Main shaft, main bearing, gearbox, rotor brake, generator, control panel, yaw drives, slip ring, hydraulics & cooling | 9 |
| **Control room** | Inside the base, at floor level | Control cabinets, transformer, power semiconductors | 2 + MRO links |
| **Tower** | Inside the hollow tower | Service lift, cable loop | 2 |
| **Hub** | Inside the spinner | Hub casting, pitch mechanism, blade roots | 2 |

The exterior is the only stage reachable on load. Every other stage is reached by clicking its
assembly in the exterior — or by clicking any part row in the table, which routes to that part's
stage.

### 5.2 Navigation

- **Enter:** click a hotspot on the model, or a row in the table.
- **Leave:** a breadcrumb at the top of the scene — `Machine › Nacelle` — where `Machine` returns
  to the exterior; `Escape` does the same; a visible `Back` button repeats it.
- **Never a dead end:** the breadcrumb and Back are present in every interior stage.
- **No presets.** The old *Whole machine* / *Nacelle detail* / *Explode* / *X-ray* controls are
  removed. Stage switching replaces them.
- **Camera:** orbit, **zoom** (wheel, pinch, and `+` / `−` buttons) and **pan** (right-drag or
  two-finger drag), clamped so the camera cannot go under the ground or into the tower skin.

### 5.3 The exterior stage

- Isometric view of the whole machine on its grass site with tree clusters and a blue sky.
- Exactly **five bubbles**: Foundation, Structure (tower), Nacelle, Hub & blades, Anemometer &
  wind vane. No internal part is labelled here.
- Clicking Foundation → control room. Structure → tower interior. Nacelle → nacelle interior.
  Hub & blades → hub interior. Anemometer → detail panel only; it has no interior.
- Hovering a bubble lifts it and dims nothing else; selecting one highlights the assembly.

### 5.4 The nacelle stage

- The camera sits inside the nacelle, looking along the drivetrain: main shaft nearest the hub,
  then the main bearing, gearbox, rotor brake, generator, and the cabinets behind.
- The nacelle shell is not drawn in this stage; the floor, ribs, walkway and handrails are.
- **Animation:** the main shaft, gearbox input and high-speed shaft turn at the wind speed; the
  nacelle yaws slowly back and forth within ±8° so the yaw drives visibly work. Both are driven by
  the same wind slider and pause with play/pause.
- Hotspots: main shaft, main bearing, gearbox, rotor brake, generator, control panel, yaw drives,
  slip ring, hydraulics & cooling.

### 5.5 The control room stage

- A room inside the foundation at the tower base: concrete walls, a floor, a door, cable trays
  overhead, and three banks of equipment — control cabinets, LV distribution, and the transformer
  with its radiator.
- Hotspots: control cabinets and transformer; the power-semiconductor and sensor MRO rows are linked from the panel.
- The two MRO rows for semiconductors and sensors are reachable here as well as from the table.

### 5.6 The tower stage

- Camera inside the hollow tower, looking up: guide rails, the service lift car part-way up, the
  cable loop hanging free, and the ladder.
- Hotspots: service lift and power cables.
- The lift car animates slowly up and down; the cable loop sways a few centimetres.

### 5.7 The hub stage

- Camera inside the spinner looking out at the blade roots: the cast hub, three pitch bearings and
  three pitch drives.
- **Animation:** the three blades pitch together through a slow cycle (0° → 25° → 0°), so the
  pitch mechanism is visible as motion rather than described.
- Hotspots: the hub casting and the pitch mechanism; the blade roots are visible geometry.

### 5.8 The parts table

Unchanged in structure, with one addition: the table follows the stage. On the exterior it lists
the five assemblies; inside a stage it lists that stage's parts; an `All` filter still shows the
whole 26. Selecting any row enters its stage and opens its panel.

### 5.9 The detail panel

Unchanged: what it does, where it sits, how it moves (size, weight, mode, equipment, constraint),
recurrence, manufacturers with sources, and — for assemblies — the recurring flows that come out
of them, as buttons that open those MRO records.

### 5.10 Controls

Bottom-left strip: play/pause, wind speed, labels, yaw nudge, zoom `+`/`−`, reset view, and — in
interior stages — Back. Nothing else. Keyboard: space, `e`? (removed), `l`, `+`, `−`, `Esc`.

---

## 6. Content model

### 6.1 Scenes

`exterior` · `nacelle` · `control-room` · `tower` · `hub`

### 6.2 Parts (26)

- **Exterior (5):** foundation, tower sections, nacelle cover, hub & spinner, anemometer & wind vane.
- **Nacelle (9):** main shaft, main bearing, gearbox, rotor brake, generator, converter / control
  panel, yaw system, slip ring, hydraulics & cooling.
- **Control room (2):** control cabinets, transformer.
- **Tower (2):** service lift, power cables.
- **Hub (2):** pitch mechanism, blades.
- **MRO (6):** gear & bearing spare sets, lubricants, power semiconductor spares, blade repair
  composites, brake pads, sensor & control spares.

One record is new — **rotor brake** — and the converter record moves into the nacelle as the
control panel. The control room's semiconductor story is told by the existing MRO rows, linked
from the panel rather than duplicated as parts. `lint` moves from 24 to 26 parts.

### 6.3 Where the content lives

Unchanged: ES modules under `src/data/`, bundled at build time, no runtime fetch.

### 6.4 Record schema

```js
{
  id: 'gearbox',
  name: 'Gearbox',
  category: 'drivetrain',
  scene: 'nacelle',            // which stage shows it
  anchor: 'gearbox',           // anchor id, unique within the scene
  related: ['main-shaft'],
  role: '…', location: '…',
  recurrence: 'both', cadence: '…',
  logistics: { typicalSize, typicalWeight, movesAs, equipment, constraint },
  playerIds: ['flender', 'zf', 'eickhoff'],
  sources: [ { label, url } ],
  verifiedOn: '2026-12'
}
```

`ANCHORS` becomes a per-scene map; the validator checks that each anchor exists in its own scene
and that no two parts share one. MRO rows keep `anchor: null` and point at parent parts.

### 6.5 Candidate manufacturers and the verification bar

Unchanged from revision 1.

---

## 7. Architecture

```
src/
  data/parts.js           26 records, each with scene + anchor
  data/anchors.js         per-scene anchor ids
  scene/stages.js         stage definitions: camera pose, visibility, hotspots
  scene/machine.js        exterior + nacelle + tower + hub geometry, per-scene groups
  scene/control-room.js   the room under the tower base
  scene/scenery.js        grass, trees, sky
  scene/viewport.js       renderer, lights, orbit/pan/zoom, frame loop
  scene/cutaway.js        removed (no x-ray, no explode)
  scene/highlight.js      per-stage part highlight
  scene/motion.js         shaft, yaw, pitch, lift
  ui/stage-nav.js         breadcrumb + back
  ui/hotspots.js          per-stage hotspots
  ui/table.js, detail.js, controls.js, nogl.js
```

State gains `stage`; `exploded` and `xray` are deleted. The store still de-dupes identical sets.

---

## 8. Quality bar

### 8.1 Acceptance criteria

1. The built file opens from `file://`, offline, no console errors, in Chrome and Edge.
2. On load the exterior shows exactly five hotspots and no internal labels.
3. Each of the five exterior assemblies enters its stage (anemometer opens the panel only).
4. Every interior stage has a breadcrumb and Back, and `Escape` returns to the exterior.
5. Zoom and pan work in every stage; the camera cannot go below ground or inside the tower skin.
6. Nacelle stage: shaft turns with the wind slider; nacelle yaws visibly; pause stops both.
7. Hub stage: blades pitch through a visible cycle.
8. Tower stage: lift moves; cable loop is present.
9. Every part is reachable from the table, and the table follows the stage.
10. All 26 records pass lint: scene valid, anchor valid for that scene, 3–5 resolvable players,
    a source and a `verifiedOn` date.
11. At least 8 rows carry `recurring` or `both`.
12. Keyboard-only operation of stages, table, filters and controls; visible focus.
13. Reduced motion starts paused, skips camera flights and suppresses easing.
14. With WebGL unavailable the table and panels still work and the scene explains itself.
15. Selecting a part is visible in both directions (table ↔ 3D) within its stage.

### 8.2 Lint

Schema, scene/anchor validity, player counts, source presence, category validity, duplicate ids,
recurring floor, and exactly 26 parts.

### 8.3 Visual verification

Screenshot the built file at 1366×768 and 1920×1080 in each stage: exterior, nacelle, control
room, tower, hub — plus one detail panel open and one exploded? (no: explode removed). Check
labels do not collide, hotspots sit on their parts, and each interior is readable without zooming.

---

## 9. Content risk

Unchanged: manufacturer lists age, figures are ranges, sources are visible, no DHL service names.

---

## 10. Build order

1. Stage model + navigation + per-scene anchors; delete explode/x-ray/presets.
2. Exterior: five hotspots, zoom/pan, stage entry.
3. Nacelle stage geometry + shaft/yaw motion.
4. Control room stage.
5. Tower stage + lift animation.
6. Hub stage + pitch animation.
7. Content: add rotor brake and control panel; add `scene` to all records; re-source.
8. Table-follows-stage, accessibility, screenshots, release.

---

## 11. Left to the builder

Exact camera poses per stage, palette and type, hotspot label offsets, the visual language of the
control room, whether the ladder gets a hotspot, and the pacing of the pitch and lift cycles.
