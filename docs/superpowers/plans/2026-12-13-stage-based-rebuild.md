# Stage-Based Rebuild — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native chosen earlier in this session). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Replace the single exploded/x-ray view with five navigable stages — exterior, nacelle, control room, tower, hub — each with its own camera, hotspots, parts and motion.

**Architecture:** One three.js scene holding five stage groups, only one visible at a time. A stage is `{ label, parent, camera, parts }`; entering it hides the others, flies the camera and rebuilds the hotspot layer. Content records gain `scene`; anchors become per-scene.

**Tech Stack:** three.js, esbuild, Vitest + jsdom (existing).

**Spec:** `docs/superpowers/specs/2026-12-12-wind-turbine-logistics-explorer-design.md` (revision 2)

## Global Constraints

- One self-contained `dist/wind-turbine-explorer.html`, offline, no external requests.
- 4–5 MW onshore, ~130 m rotor, ~110 m hub; metric ranges prefixed `~`.
- Exactly five exterior hotspots; no internal label on the exterior.
- Every interior stage has breadcrumb + Back; `Escape` returns to the exterior.
- Removed: Explode, X-ray, Whole machine, Nacelle detail. Added: zoom buttons, pan.
- 26 part records; lint enforces scene/anchor validity.
- Disclaimers and "Internal use only" stay in the header.

## Review Focus

- Entering a stage and immediately pressing Back while the camera is still flying → no half-visible geometry, no stuck flight.
- Clicking an MRO row (no anchor) from inside a stage → panel opens, no stage change, no crash.
- Zooming out inside the control room → camera must not pass through the concrete walls or the ground.
- `prefers-reduced-motion` → stage switch is instant, shaft and yaw do not animate, pitch cycle does not run.
- Reloading while deep in a stage is impossible by design; confirm the app always starts on the exterior.

---

### Task 1: Content model gains stages

**Files:** Modify `src/data/anchors.js`, `src/data/parts.js`, `src/model/validate.js`, `src/model/lint-cli.mjs`, `src/test/fixtures.js`, `src/test/validate.test.js`, `src/test/anchors.test.js`

**Interfaces:**
- Produces `SCENES = ['exterior','nacelle','control-room','tower','hub']` and `ANCHORS = { [scene]: string[] }`.
- `validateContent` also checks `part.scene` is a known scene, `anchor` belongs to that scene, and no anchor is used twice within a scene.

- [ ] **Step 1:** Write failing validator tests: unknown scene rejected; anchor from the wrong scene rejected; duplicate anchor in one scene rejected.
- [ ] **Step 2:** Run them; expect failures on the missing rules.
- [ ] **Step 3:** Implement `SCENES`, per-scene `ANCHORS`, the three rules, and update lint to 26 parts.
- [ ] **Step 4:** Add `scene` to every record; add `rotor-brake` (nacelle) and `control-panel` (control-room); add the `cable-spares` MRO row; re-point anchors.
- [ ] **Step 5:** `npm run lint` → `content ok: 26 parts, N recurring`; tests pass.
- [ ] **Step 6:** Commit.

### Task 2: Stage definitions and navigation

**Files:** Create `src/scene/stages.js`, `src/ui/stage-nav.js`; modify `src/store.js`, `src/main.js`, `src/styles.css`; test `src/test/stages.test.js`

**Interfaces:**
- `STAGES` — `{ [id]: { id, label, parent, camera: { position: [x,y,z], target: [x,y,z] }, parts: string[] } }`; `exterior` has `parent: null`.
- `buildStages() -> { [id]: { group: THREE.Group, anchors: Map<string, Object3D> } }`.
- `createStageNav({ onEnter }) -> { element, update(stageId) }` — breadcrumb `Machine › Nacelle` with buttons.
- Store gains `stage: 'exterior'`; `exploded`/`xray` deleted.

- [ ] **Step 1:** Failing test: `STAGES` has five ids, only exterior has no parent, every stage lists ≥3 parts, and every part id exists in `parts`.
- [ ] **Step 2:** Failing test: `createStageNav` renders one breadcrumb button per ancestor plus the current label.
- [ ] **Step 3:** Implement `stages.js` (camera poses from spec §5.3–5.7) and `stage-nav.js`.
- [ ] **Step 4:** Wire main: on `stage` change hide all groups, show one, fly camera, rebuild hotspots, set table parts.
- [ ] **Step 5:** Delete explode/xray/preset wiring and their controls; add zoom `+`/`−`; enable `controls.enablePan`.
- [ ] **Step 6:** Tests + build pass; commit.

### Task 3: Exterior stage

**Files:** Modify `src/scene/machine.js` (rename to exterior scope), `src/ui/hotspots.js`, `src/main.js`

**Interfaces:** `buildExterior() -> { group, anchors }` with anchors `foundation, tower, nacelle-shell, hub, anemometer` only.

- [ ] **Step 1:** Failing test: exterior anchors are exactly those five, and the blades/hub are one hotspot (`hub`).
- [ ] **Step 2:** Move the drivetrain internals out of `machine.js` (they belong to Task 4), leaving shell, rotor, tower, foundation, anemometer.
- [ ] **Step 3:** Implement; five hotspots on screen, no other labels.
- [ ] **Step 4:** Visual check at 1366×768; commit.

### Task 4: Nacelle stage with shaft and yaw motion

**Files:** Create `src/scene/nacelle.js`; modify `src/scene/motion.js`, `src/main.js`; test `src/test/nacelle.test.js`

**Interfaces:** `buildNacelle() -> { group, anchors }` with `main-shaft, main-bearing, gearbox, rotor-brake, generator, control-panel, yaw-drives, slip-ring, cooling`. `stepMotion` keeps `yawTarget`; add `stepYawOscillation(t)` and `stepPitchCycle(t, dt)`.

- [ ] **Step 1:** Failing test: nacelle anchors match the list; shaft and yaw groups exist and are named.
- [ ] **Step 2:** Failing test: `stepPitchCycle` moves pitch 0→25°→0 and stays within bounds; `stepYawOscillation` stays within ±8°.
- [ ] **Step 3:** Move the drivetrain geometry from `machine.js` into `nacelle.js`; add floor, ribs, walkway.
- [ ] **Step 4:** Animate shaft rotation + yaw oscillation in the frame loop, paused by play/pause and reduced motion.
- [ ] **Step 5:** Visual check; commit.

### Task 5: Control room stage

**Files:** Create `src/scene/control-room.js`; test `src/test/control-room.test.js`

**Interfaces:** `buildControlRoom() -> { group, anchors }` with `control-cabinets, lv-distribution, transformer, semiconductors`.

- [ ] **Step 1:** Failing test: four anchors, room floor/walls present, cabinets ≥3 meshes.
- [ ] **Step 2:** Implement: concrete room 7×3×5 m inside the foundation, door, cable trays, cabinet banks, transformer with radiator.
- [ ] **Step 3:** Visual check from the stage camera; commit.

### Task 6: Tower and hub stages

**Files:** Create `src/scene/tower.js`, `src/scene/hub.js`; modify `src/main.js`; test `src/test/tower-hub.test.js`

**Interfaces:** `buildTower() -> { group, anchors }` (`service-lift, power-cables, ladder`); `buildHub() -> { group, anchors }` (`hub, pitch-bearings, pitch-drives, blade-roots`). Motion: lift travel and pitch cycle.

- [ ] **Step 1:** Failing test: anchor sets; lift car has a `userData.travel` range; pitch drives exist ×3.
- [ ] **Step 2:** Implement tower interior (inner tube, rails, lift, cable loop, ladder).
- [ ] **Step 3:** Implement hub interior (cast hub, 3 bearings, 3 drives, 3 blade stubs) and pitch animation.
- [ ] **Step 4:** Visual checks; commit.

### Task 7: Table follows stage, accessibility, release

**Files:** Modify `src/ui/table.js`, `src/main.js`, `src/styles.css`, `src/test/table.test.js`, `src/test/a11y.test.js`

**Interfaces:** `createTable({ parts, ... })` gains `setParts(nextParts)` which replaces the list and re-renders; a `Stage / All` toggle controls which list is shown.

- [ ] **Step 1:** Failing test: `setParts` swaps the rows and resets to the first category; `Stage` toggle limits rows to the stage.
- [ ] **Step 2:** Implement; keyboard path: nav → filters → rows → controls.
- [ ] **Step 3:** Screenshot all five stages at 1366×768 and 1920×1080; fix collisions.
- [ ] **Step 4:** `npm run lint && npx vitest run && npm run build`; commit.

---

## Self-review

- Spec §5.1–5.7 map to Tasks 2–6; §5.8 to Task 7; §5.9 unchanged; §5.10 to Task 2.
- §6.2 (26 parts) to Task 1; §7 file map followed; §8.1 criteria covered by Tasks 2–7 tests plus screenshots.
- Names used consistently: `buildExterior`, `buildNacelle`, `buildControlRoom`, `buildTower`, `buildHub`, `STAGES`, `createStageNav`, `setParts`.
