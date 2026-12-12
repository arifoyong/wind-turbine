# Wind Turbine Logistics Explorer — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single offline HTML file that lets a DHL logistics salesperson explore a 4–5 MW onshore wind turbine in 3D, read every component as freight, and see which parts generate recurring MRO flows.

**Architecture:** Plain ES modules bundled by esbuild into one self-contained `dist/wind-turbine-explorer.html`. No framework: a tiny store drives a DOM table/detail panel and a three.js viewport; content lives in `src/data/*.js` as typed-by-hand records with a shared manufacturer registry.

**Tech Stack:** three.js, esbuild, Vitest (+ jsdom). No runtime dependencies beyond three; nothing fetched at runtime.

**Spec:** `docs/superpowers/specs/2026-12-12-wind-turbine-logistics-explorer-design.md`

## Global Constraints

- **Distribution:** exactly one file, `dist/wind-turbine-explorer.html`, opens by double-click from `file://`, offline. No `<script src>`, no `href="http`, no `url(http`, no `@import`, no `fetch(`, no web fonts, no images.
- **Machine class:** 4–5 MW onshore, rotor ~130 m, hub ~110 m, three-section steel tower. Every size, weight and transport value describes this class.
- **Units:** metric only. Figures are ranges prefixed with `~`, never single values presented as spec.
- **Copy:** "Internal use only" is visible in the header; every detail panel shows `Figures are indicative ranges; manufacturers verified <date>.` No DHL logo, no service names, no pricing, no customer names.
- **Brand-neutral shell:** dark technical UI, restrained accent, system font stack only.
- **Target:** 1366×768 laptop first; must degrade to 1920×1080 and to tablet width.
- **Accessibility:** full keyboard path through tabs, filters, table, panel, controls; visible focus; `prefers-reduced-motion` starts paused.
- **Content integrity:** a manufacturer ships only with a source tying it to that component (`verifiedOn` `YYYY-MM`); unsourced names are dropped.
- **No WebGL** must still leave table and panels usable.

## Review Focus

- **Built file opened from a path with spaces, or copied to another machine** → must render identically: no leftover absolute `/src/...` or `./dist/dev.js` references in the output.
- **Selecting an MRO row (`anchor: null`)** → panel opens correctly and the 3D highlight clears rather than throwing or sticking to the previous part.
- **WebGL unavailable or context lost** → table and panels keep working, scene area explains itself, no console error storm.
- **Wind slider at 0 and at 25 m/s** → rotor stops cleanly at 0 (no divide-by-zero, no NaN in matrices), yaw and pitch stay finite at the top end.
- **Selection changed mid-explode transition** → highlight follows the new part and animation completes without jumping or NaN.

---

### Task 1: Scaffold, single-file build, offline guard

**Files:**
- Create: `package.json`, `index.html`, `build.mjs`, `.gitignore`, `vitest.config.js`
- Create: `src/main.js`, `src/styles.css`
- Test: `src/test/build.test.js`

**Interfaces:**
- Produces: `dist/wind-turbine-explorer.html`; npm scripts `dev`, `build`, `test`, `lint`.

- [ ] **Step 1: Init repo and install toolchain**

```bash
git init
npm init -y
npm i three
npm i -D esbuild vitest jsdom
```

Add `.gitignore` with `node_modules/` and `dist/`. Set `"type": "module"` in `package.json` and these scripts:

```json
"scripts": {
  "dev": "esbuild src/main.js --bundle --sourcemap --outfile=dist/dev.js --watch --serve=3000 --servedir=.",
  "build": "node build.mjs",
  "test": "vitest run",
  "lint": "node src/model/lint-cli.mjs"
}
```

`vitest.config.js` sets `test: { environment: 'jsdom', include: ['src/test/**/*.test.js'] }`.

- [ ] **Step 2: Write the shell and a placeholder entry**

`index.html` contains exactly these two replaceable tags, plus `<main id="app">` and `<div id="scene"></div>`:

```html
<link rel="stylesheet" href="src/styles.css">
<script type="module" src="dist/dev.js"></script>
```

`src/main.js` for now: `document.querySelector('#app').textContent = 'wind turbine';`

`src/styles.css`: reset, `:root` palette custom properties (`--bg:#0b0f14`, `--panel:#131a22`, `--ink:#e8eef5`, `--muted:#8b9aab`, `--accent:#f5c400`), system font stack.

- [ ] **Step 3: Write `build.mjs`**

Build JS (`src/main.js`, bundle, iife, minify, `write:false`) and CSS (`src/styles.css`, bundle, minify, `write:false`) with esbuild. Read `index.html`, replace the `<link>` tag with `<style>…</style>` and the `<script type="module" src="dist/dev.js"></script>` tag with `<script>…</script>`. **Throw** if either tag is not found exactly once. Write `dist/wind-turbine-explorer.html`.

- [ ] **Step 4: Write the failing test**

```js
// src/test/build.test.js
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { describe, it, expect, beforeAll } from 'vitest'

const readSrc = () => {
  const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory()
      ? entry.name === 'test' ? [] : walk(`${dir}/${entry.name}`)
      : entry.name.endsWith('.js') ? [`${dir}/${entry.name}`] : [])
  return walk('src').map(f => readFileSync(f, 'utf8')).join('\n')
}

let html
beforeAll(() => {
  execFileSync('node', ['build.mjs'], { stdio: 'inherit' })
  html = readFileSync('dist/wind-turbine-explorer.html', 'utf8')
})

describe('single-file build', () => {
  it('exists and is one file', () => expect(existsSync('dist/wind-turbine-explorer.html')).toBe(true))
  it('has no external script or stylesheet', () => {
    expect(html).not.toMatch(/<script[^>]+src=/i)
    expect(html).not.toMatch(/<link[^>]+href=/i)
    expect(html).not.toMatch(/url\(https?:/i)
    expect(html).not.toMatch(/@import/i)
  })
  it('has no runtime asset requests in our own code', () => {
    expect(html).not.toMatch(/dist\/dev\.js/)
    expect(readSrc()).not.toMatch(/fetch\(|XMLHttpRequest|new Image\(/)
  })
  it('stays under 1.4 MB', () => expect(html.length).toBeLessThan(1_400_000))
})
```

- [ ] **Step 5: Run it and watch it fail**

Run: `npx vitest run src/test/build.test.js`
Expected: FAIL — `dist/wind-turbine-explorer.html` missing.

- [ ] **Step 6: Build, pass, and confirm the size**

Run: `npm run build && npx vitest run src/test/build.test.js`
Expected: PASS. Record `html.length`; if it exceeds 1.4 MB, drop `--minify` from CSS only as a last resort and report the number — do not raise the limit.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "scaffold single-file build with offline guard"
```

---

### Task 2: Content model, anchors, validators, filter

**Files:**
- Create: `src/data/platform.js`, `src/data/anchors.js`, `src/data/players.js`, `src/data/parts.js` (3 seed records), `src/model/validate.js`, `src/model/filter.js`, `src/model/lint-cli.mjs`, `src/test/fixtures.js`
- Test: `src/test/validate.test.js`, `src/test/filter.test.js`

**Interfaces:**
- Produces:
  - `platform` — `{ label, ratedPowerMW:[4,5], rotorDiameter:130, hubHeight:110, towerSections:3 }`
  - `ANCHOR_IDS` — frozen string array, exactly: `foundation, tower, blade, hub, pitch-drive, main-shaft, main-bearing, gearbox, generator, nacelle-shell, yaw-drives, anemometer, converter, transformer, cooling, cable-loop, service-lift, slip-ring`
  - `players` — `{ [id]: { id, name, country, note, source:{label,url}, verifiedOn } }`
  - `parts` — array of records per spec §6.4
  - `validateContent({ parts, players, minRecurring = 0 }) -> { ok: boolean, errors: string[] }`
  - `filterParts(parts, { category='all', recurrence='all' }) -> Part[]`

- [ ] **Step 1: Write the failing validator test**

```js
// src/test/validate.test.js
import { validateContent } from '../model/validate.js'
import { parts, players } from './fixtures.js'

const clone = () => structuredClone(parts)
const run = (p, o = {}) => validateContent({ parts: p, players, ...o })

it('accepts a good set', () => expect(run(clone()).ok).toBe(true))
it('rejects duplicate ids', () => {
  const p = clone(); p.push({ ...p[0] })
  expect(run(p).errors.join()).toMatch(/duplicate id/)
})
it('rejects an unknown player id', () => {
  const p = clone(); p[0].playerIds = ['nobody', 'nobody2', 'nobody3']
  expect(run(p).errors.join()).toMatch(/unknown player/)
})
it('rejects too few players', () => {
  const p = clone(); p[0].playerIds = p[0].playerIds.slice(0, 2)
  expect(run(p).errors.join()).toMatch(/3–5 players/)
})
it('rejects an unknown anchor', () => {
  const p = clone(); p[0].anchor = 'bogus'
  expect(run(p).errors.join()).toMatch(/anchor/)
})
it('requires MRO rows to have null anchors', () => {
  const p = clone(); const m = p.find(x => x.category === 'mro'); m.anchor = 'gearbox'
  expect(run(p).errors.join()).toMatch(/MRO .*null anchor/)
})
it('requires installed rows to have an anchor', () => {
  const p = clone(); p.find(x => x.category === 'drivetrain').anchor = null
  expect(run(p).errors.join()).toMatch(/anchor/)
})
it('enforces the recurring floor', () => {
  expect(run(clone(), { minRecurring: 99 }).ok).toBe(false)
})
it('rejects a bad verifiedOn', () => {
  const p = clone(); p[0].verifiedOn = 'Dec 2026'
  expect(run(p).errors.join()).toMatch(/verifiedOn/)
})
```

`fixtures.js` exports a `players` registry with six entries (`flender`, `skf`, `abb`, `zf`, `vestas`, `infineon`) and three valid parts (one `install`, one `both`, one `mro` with `anchor:null`).

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/test/validate.test.js`
Expected: FAIL — cannot resolve `../model/validate.js`.

- [ ] **Step 3: Implement `validate.js`**

Rules: `id` unique and `^[a-z0-9-]+$`; `category` in `structure|drivetrain|nacelle|tower|mro`; `recurrence` in `install|recurring|both`; `cadence` required when recurrence is `recurring` or `both`, null when `install`; `anchor` null for `mro` and required (and in `ANCHOR_IDS`) otherwise; `playerIds` length 3–5, all present in `players`; every player has non-empty `country` and `source.url` starting `https://`; part `sources` ≥1 with an `https://` url; `verifiedOn` matches `^\d{4}-\d{2}$`; `related` ids resolve; `logistics` has all five non-empty string fields; count of `recurring|both` ≥ `minRecurring`. Errors are strings prefixed with the part id.

- [ ] **Step 4: Run it and watch it pass**

Run: `npx vitest run src/test/validate.test.js` → PASS

- [ ] **Step 5: Write and pass the filter test**

```js
it('filters by category', () => expect(filterParts(parts, { category: 'mro' }).every(p => p.category === 'mro')).toBe(true))
it('filters by recurrence across categories', () => {
  const r = filterParts(parts, { recurrence: 'recurring' })
  expect(r.length).toBeGreaterThan(0)
  expect(r.every(p => p.recurrence === 'recurring')).toBe(true)
})
it('returns everything for all/all', () => expect(filterParts(parts, {})).toHaveLength(parts.length))
it('combines both axes', () => expect(filterParts(parts, { category: 'mro', recurrence: 'install' })).toHaveLength(0))
```

Run: `npx vitest run src/test/filter.test.js` → FAIL, then implement, then PASS.

- [ ] **Step 6: Add the lint CLI and wire `npm run lint`**

`src/model/lint-cli.mjs` imports the real `parts`/`players`, calls `validateContent({ parts, players, minRecurring: 8 })`, prints one line per error and `exit(1)` if any; otherwise prints `content ok: N parts, M recurring`. `package.json`: `"lint": "node src/model/lint-cli.mjs"`, and change `"build"` to `"node src/model/lint-cli.mjs && node build.mjs"` so a broken record can never reach `dist/`. (`build.test.js` calls `build.mjs` directly, which stays lint-free.)

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "add content model, anchor registry, validators and filters"
```

---

### Task 3: Store, table, filters UI, detail panel

**Files:**
- Create: `src/store.js`, `src/ui/table.js`, `src/ui/detail.js`
- Modify: `src/main.js`, `src/styles.css`
- Test: `src/test/table.test.js`, `src/test/store.test.js`

**Interfaces:**
- Produces:
  - `createStore(initial) -> { get(), set(patch), subscribe(fn) -> unsubscribe }`; `set` merges, notifies synchronous subscribers with `(state, patch)`.
  - `createTable({ parts, onSelect, onHover }) -> { element: HTMLElement, update({ category, recurrence, selectedId }) }`
  - `createDetail({ players }) -> { element: HTMLElement, show(part), hide() }`

- [ ] **Step 1: Write the failing store test**

```js
const s = createStore({ a: 1, b: 2 })
const seen = []
const off = s.subscribe(st => seen.push(st.a))
s.set({ a: 9 }); off(); s.set({ a: 10 })
expect(s.get().b).toBe(2)
expect(seen).toEqual([9])
```

- [ ] **Step 2: Implement `store.js`, run, pass**

Run: `npx vitest run src/test/store.test.js` → FAIL then PASS.

- [ ] **Step 3: Write the failing table test (jsdom)**

```js
import { createTable } from '../ui/table.js'
import { parts } from './fixtures.js'
document.body.innerHTML = ''

it('renders one row per filtered part', () => {
  const t = createTable({ parts, onSelect () {} })
  t.update({ category: 'all', recurrence: 'all', selectedId: null })
  expect(t.element.querySelectorAll('tbody tr')).toHaveLength(parts.length)
})
it('reports the clicked id', () => {
  let got = null
  const t = createTable({ parts, onSelect: id => (got = id) })
  t.update({ category: 'all', recurrence: 'all', selectedId: null })
  t.element.querySelector('tbody tr button').click()
  expect(got).toBe(parts[0].id)
})
it('shows recurrence text, not colour alone', () => {
  const t = createTable({ parts, onSelect () {} })
  t.update({ category: 'all', recurrence: 'all', selectedId: null })
  expect(t.element.textContent).toMatch(/Install once|Recurring|Both/)
})
it('marks the selected row with aria-selected', () => {
  const t = createTable({ parts, onSelect () {} })
  t.update({ category: 'all', recurrence: 'all', selectedId: parts[0].id })
  expect(t.element.querySelector('[aria-selected="true"]')).toBeTruthy()
})
it('filters to the MRO tab', () => {
  const t = createTable({ parts, onSelect () {} })
  t.update({ category: 'mro', recurrence: 'all', selectedId: null })
  expect(t.element.querySelectorAll('tbody tr')).toHaveLength(parts.filter(p => p.category === 'mro').length)
})
```

- [ ] **Step 4: Implement `ui/table.js`**

Structure: `<div class="tabs" role="tablist">` with six buttons (`All`, `Structure`, `Drivetrain`, `Nacelle`, `Tower`, `MRO`, with counts) → `<div class="chips">` four buttons for recurrence → `<table>` with `thead` (Component · Role · Moves as · Recurrence) and `tbody` rows whose first cell holds a `<button class="row-hit">`. Row role is `role="row"`, each hit button carries `aria-selected`. Re-render rows on `update`, keep tab/chip `aria-pressed`. Hover calls `onHover(id | null)`. Keeps a `selectedId` so focus survives re-render: re-focus the row hit for that id.

- [ ] **Step 5: Write the failing detail test, then `ui/detail.js`**

```js
it('renders the logistics fields and the players with countries', () => {
  const d = createDetail({ players })
  d.show(parts[0])
  const txt = d.element.textContent
  expect(txt).toMatch(parts[0].name)
  expect(txt).toMatch(parts[0].logistics.constraint)
  for (const id of parts[0].playerIds) expect(txt).toContain(players[id].country)
})
it('links each source so it opens in a new tab', () => {
  const d = createDetail({ players })
  d.show(parts[0])
  const a = d.element.querySelector('a[href^="https://"]')
  expect(a.target).toBe('_blank')
  expect(a.rel).toMatch(/noopener/)
})
it('hides cleanly', () => {
  const d = createDetail({ players })
  d.show(parts[0]); d.hide()
  expect(d.element.hidden).toBe(true)
})
it('renders an MRO row with its related assemblies and no location claim', () => {
  const mro = parts.find(p => p.category === 'mro')
  const d = createDetail({ players })
  d.show(mro)
  expect(d.element.textContent).toMatch(/recurring flows/i)
})
```

Sections in order: name + aliases · What it does · Where it sits · How it moves (typical size, typical weight, freight mode, equipment, constraint) · Recurrence (badge + cadence) · Who makes it (name, country, note, source link) · Sources · footer note with `verifiedOn`. MRO rows render "Recurring flows from" using `related` part names instead of "Where it sits".

- [ ] **Step 6: Wire `main.js`**

Build `parts`, `filterParts`, store `{ category:'all', recurrence:'all', selectedId:null }`. Table left of the scene for now in a two-column CSS grid; detail panel in the right column, hidden until selection. Selection sets `selectedId`, opens the panel, and toggles `document.body.dataset.selected`.

- [ ] **Step 7: Run all tests and commit**

Run: `npx vitest run` → PASS

```bash
git add -A && git commit -m "add store, parts table with filters, and detail panel"
```

---

### Task 4: Viewport and the machine

**Files:**
- Create: `src/scene/viewport.js`, `src/scene/machine.js`
- Modify: `src/main.js`, `src/styles.css`
- Test: `src/test/machine.test.js`

**Interfaces:**
- Produces:
  - `ANCHOR_IDS` populated in `src/data/anchors.js` (created in Task 2) with: `foundation, tower, blade, hub, pitch-drive, main-shaft, main-bearing, gearbox, generator, nacelle-shell, yaw-drives, anemometer, converter, transformer, cooling, cable-loop, service-lift, slip-ring`.
  - `createViewport(canvas) -> { scene, camera, renderer, controls, onFrame(cb), resize(), dispose() }` — renderer with `alpha:false`, antialias, `powerPreference:'high-performance'`, `outputColorSpace = SRGBColorSpace`; camera `fov 35`, near `1`, far `800`; OrbitControls with `minDistance 20`, `maxDistance 400`, `maxPolarAngle Math.PI*0.49`, damping.
  - `buildMachine() -> { root, anchors: Map<string, THREE.Object3D>, rotor, yaw, shells: { nacelle, tower }, internals: THREE.Object3D[] }`. Every id in `ANCHOR_IDS` exists in `anchors`.

- [ ] **Step 1: Write the failing machine test**

```js
import { buildMachine } from '../scene/machine.js'
import { ANCHOR_IDS } from '../data/anchors.js'

const m = buildMachine()
it('exposes every anchor', () => {
  for (const id of ANCHOR_IDS) expect(m.anchors.has(id)).toBe(true)
})
it('puts anchors under the root', () => {
  for (const id of ANCHOR_IDS) expect(m.root.getObjectById(m.anchors.get(id).id)).toBeTruthy()
})
it('builds a rotor with three blades of non-trivial geometry', () => {
  const blades = m.rotor.children.filter(c => c.name === 'blade')
  expect(blades).toHaveLength(3)
  const pos = blades[0].children[0].geometry.attributes.position
  expect(pos.count).toBeGreaterThan(300)
})
it('keeps the tower taller than the hub height ratio expects', () => {
  const shell = m.anchors.get('tower')
  expect(shell.position.y).toBeGreaterThan(40)
})
```

- [ ] **Step 2: Implement `machine.js` — structure**

Build in metres, 1 unit = 1 m, origin at ground centre. Foundation pad (`r 9`, `h 1.5`) with a chamfered top; tower as **three** tapered `CylinderGeometry` sections (radii 3.2→2.7→2.3→1.9 over 110 m) each with a flange ring torus; nacelle body from a rounded `CapsuleGeometry`-style shell or a scaled sphere-plus-box union ~14 m long, 5 m tall, centred at y=110; spinner cone and hub at the front; three blades at 120° with pitch pivots.

Blade lofting: 12 sections along span 0→62 m; per section `chord` 4.2→0.6 m, `twist` 14°→0°, `thickness` 30%→14%; 16 points per ring on cosine-spaced airfoil-ish arcs; index adjacent rings into a `BufferGeometry`; cap the root; `computeVertexNormals()`. Name the meshes `blade`, `tower-section`, `nacelle-shell` for tests.

Materials: `MeshStandardMaterial` with `roughness .75`, `metalness .15`; shells off-white; blades light grey with a red tip band; tower pale grey. **Each anchor group clones its own material instances** so highlighting one part never bleeds into another; `setPartHighlight` depends on this.

- [ ] **Step 3: Run the machine test, then `viewport.js`**

Run: `npx vitest run src/test/machine.test.js` → PASS (three geometry works headless).

`viewport.js`: create renderer on the canvas, `ACESFilmicToneMapping`, hemisphere light + directional key with shadows (2048 map) + soft fill, ground plane 600×600 with a radial-gradient `CanvasTexture` (procedural, no image file), subtle `GridHelper` 200/40 in low opacity, sky via `scene.background = new THREE.Color('#0b0f14')` and fog `Fog('#0b0f14', 180, 700)`. `onFrame` callbacks receive `{ dt }`; `resize()` reads the container size and sets pixel ratio capped at 2.

- [ ] **Step 4: Mount it in `main.js`**

`#scene` gets a `<canvas>`; on mount, build viewport + machine, add `machine.root`, frame the whole machine (`camera.position.set(120, 95, 150)`, target `(0,70,0)`), start the loop. Guard: if `canvas.getContext('webgl2') || 'webgl'` is null, render the fallback (Task 7) instead of the viewport.

- [ ] **Step 5: Visual check and commit**

Run: `npm run dev`, open `localhost:3000`, confirm the turbine reads as a turbine at 1366×768 (blades not intersecting the tower, nacelle proportionate). Then `git add -A && git commit -m "add viewport and procedural turbine"`.

---

### Task 5: Cutaway, explode, x-ray

**Files:**
- Create: `src/scene/cutaway.js`
- Modify: `src/scene/machine.js` (add internals + shell materials), `src/main.js`
- Test: `src/test/cutaway.test.js`

**Interfaces:**
- Produces:
  - `setXray(machine, on: boolean) -> void` — toggles clipping on shell materials and switches them to `side: THREE.BackSide`; restores originals on `false`.
  - `setExplode(machine, t: number) -> void` — `t` clamped 0..1; each internal group carries `userData.explodeOffset: THREE.Vector3` (axis-aligned metres); position = `base.clone().addScaledVector(offset, t)`; shells also lift per their own offsets.
  - `EXPLODE_TARGETS` — array of anchor ids that move.

- [ ] **Step 1: Write the failing cutaway test**

```js
const m = buildMachine()
const before = m.anchors.get('gearbox').position.clone()

it('explode 0 restores base positions', () => {
  setExplode(m, 1); setExplode(m, 0)
  expect(m.anchors.get('gearbox').position.distanceTo(before)).toBeLessThan(1e-6)
})
it('explode 1 separates the drivetrain along the axis', () => {
  setExplode(m, 1)
  expect(m.anchors.get('gearbox').position.x - before.x).toBeGreaterThan(2)
})
it('clamps out-of-range t', () => {
  setExplode(m, 12); const a = m.anchors.get('generator').position.x
  setExplode(m, 1); expect(m.anchors.get('generator').position.x).toBeCloseTo(a, 6)
})
it('x-ray switches shells to back faces and back', () => {
  const shell = m.anchors.get('nacelle-shell').children[0]
  setXray(m, true); expect(shell.material.side).toBe(THREE.BackSide)
  setXray(m, false); expect(shell.material.side).toBe(THREE.FrontSide)
})
it('x-ray sets a clipping plane and clears it', () => {
  const shell = m.anchors.get('nacelle-shell').children[0]
  setXray(m, true); expect(shell.material.clippingPlanes.length).toBe(1)
  setXray(m, false); expect(shell.material.clippingPlanes.length).toBe(0)
})
```

- [ ] **Step 2: Add internals to `machine.js`**

Main shaft (cylinder r .7 × 6 m) with flange, main bearing housing (torus + block), gearbox (box 2.6×2.2×2.2 with three visible ring ribs, plus a planet-carrier cylinder poking out), generator (cylinder r 1.1 × 3.2 m with 24 fin slabs), converter cabinet (box 1.8×2.0×0.8), transformer (box 1.6×1.6×1.0 with fins), two yaw drives (motor cylinder + pinion) at the tower top, yaw bearing ring (torus r 2.4), anemometer mast with three cups and a vane on the nacelle rear, cooling radiator block on the roof, tower-inside cable loop (`TubeGeometry` on a `CatmullRomCurve3`), ladder rails, service lift car. Each gets its anchor id via `anchors.set(...)`; internals also registered in `internals`.

Assign `explodeOffset` per part along +x: main-shaft 4, main-bearing 8, gearbox 16, generator 28; nacelle-shell `(0, 14, 0)`; tower shell `(0,0,0)`; yaw-drives `(0,-6,0)`; cable-loop `(0,0,10)`; service-lift `(0,0,6)`.

- [ ] **Step 3: Implement `cutaway.js`, run tests, pass**

`setXray` stores original `{side, clippingPlanes, opacity}` on `material.userData._orig` the first time it runs. Clip plane normal derived from the nacelle's local +z (camera-facing cut) with constant `0.4`.

- [ ] **Step 4: Wire toggles in `main.js`** with state `{ xray:false, exploded:false }` and a `requestAnimationFrame` tween of `t` over 600 ms with `easeInOutCubic` (skipped when reduced motion → jump to target).

- [ ] **Step 5: Visual check and commit**

Run: `npm run dev`; confirm x-ray shows the gearbox inside the nacelle and explode pulls it out along the shaft. Commit: `git add -A && git commit -m "add cutaway, explode and x-ray"`.

---

### Task 6: Motion and hotspots

**Files:**
- Create: `src/scene/motion.js`, `src/scene/projection.js`, `src/scene/highlight.js`, `src/ui/hotspots.js`
- Modify: `src/main.js`, `src/styles.css`
- Test: `src/test/motion.test.js`, `src/test/projection.test.js`, `src/test/highlight.test.js`

**Interfaces:**
- Produces:
  - `setPartHighlight(machine, id | null) -> void` — emissive pulse on the anchor's meshes, all other parts dimmed to 0.92 opacity-equivalent via material colour multiply; `null` restores every material's original values. Unknown or `null` anchor ids are a safe no-op.
  - `stepMotion({ rotorAngle, yawAngle, pitchAngle }, dt, { windSpeed, playing }) -> same shape` — pure; clamps `windSpeed` to 0..25; `rpm = 0` at 0, ramps to `~12 rpm` at 12 m/s, holds; yaw target `= 0` (wind always along the machine axis for the model) with a rate limit; pitch 0° below 12 m/s, up to 25° at 25 m/s.
  - `projectAnchor(worldVec3, camera, width, height) -> { x, y, visible, depth }` — uses `Vector3.project`; `visible` false when `z > 1` or outside the unit square.
  - `createHotspotLayer({ container, camera, getSize, parts, onSelect, onHover }) -> { element, update(anchors, selectedId), setLabels(on), destroy() }` — leader line via an inline `<svg>` overlay, one `<button>` per anchor with `aria-label` = the part's name (looked up from `parts` by `anchor` id).

- [ ] **Step 1: Write the failing motion test**

```js
it('does not rotate when stopped', () => {
  const s = stepMotion({ rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }, 0.016, { windSpeed: 12, playing: false })
  expect(s.rotorAngle).toBe(0)
})
it('rotates at zero wind without NaN', () => {
  const s = stepMotion({ rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }, 0.016, { windSpeed: 0, playing: true })
  expect(Number.isFinite(s.rotorAngle)).toBe(true)
  expect(s.rotorAngle).toBe(0)
})
it('accelerates with wind and stays finite at the top', () => {
  const slow = stepMotion({ rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }, 1, { windSpeed: 6, playing: true })
  const fast = stepMotion({ rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }, 1, { windSpeed: 12, playing: true })
  expect(fast.rotorAngle).toBeGreaterThan(slow.rotorAngle)
  const top = stepMotion({ rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }, 1, { windSpeed: 25, playing: true })
  expect(Number.isFinite(top.rotorAngle)).toBe(true)
  expect(top.pitchAngle).toBeGreaterThan(0)
})
```

- [ ] **Step 2: Run it, implement `motion.js`, pass**

Run: `npx vitest run src/test/motion.test.js`.

- [ ] **Step 3: Write and pass the projection test**

```js
const cam = new THREE.PerspectiveCamera(35, 16 / 9, 1, 800)
cam.position.set(0, 0, 100); cam.lookAt(0, 0, 0); cam.updateMatrixWorld()
it('projects the look-at point to the centre', () => {
  const p = projectAnchor(new THREE.Vector3(0, 0, 0), cam, 1600, 900)
  expect(p.x).toBeCloseTo(800, 0); expect(p.y).toBeCloseTo(450, 0); expect(p.visible).toBe(true)
})
it('hides points behind the camera', () => {
  const p = projectAnchor(new THREE.Vector3(0, 0, 200), cam, 1600, 900)
  expect(p.visible).toBe(false)
})
```

- [ ] **Step 4: Build `ui/hotspots.js`** — one button per anchor in `ANCHOR_IDS` order, positioned from `projectAnchor`; the SVG line runs from the dot to a label chip offset stored per id (a small map: `{ gearbox: [34,-18], generator: [40,10], blade: [-60,-40], ... }`) and leaves space for the label; occlusion via one `Raycaster` from camera to anchor tested against `machine.internals` and shells, run at most every 80 ms, cached. Hovering sets `onHover`, clicking `onSelect`; clicking an MRO row hides all hotspots' selected state.

- [ ] **Step 5: Wire selection sync**

`selectedId` → `setPartHighlight(id)` and hotspot `aria-pressed`. Selection of an `anchor: null` part clears the highlight and leaves hotspots unselected. Hovering a table row pulses the same way without selecting.

- [ ] **Step 6: Write failing highlight tests, then implement `highlight.js`**

```js
it('clearing selection restores emissive settings', () => {
  setPartHighlight(m, 'gearbox'); setPartHighlight(m, null)
  for (const mesh of m.anchors.get('gearbox').children) expect(mesh.material.emissiveIntensity ?? 0).toBeLessThanOrEqual(0.001)
})
it('highlighting a null anchor id is a no-op', () => {
  expect(() => setPartHighlight(m, null)).not.toThrow()
})
it('selection moved mid-explode stays finite and moves the highlight', () => {
  setExplode(m, 0.5)
  expect(() => { setPartHighlight(m, 'gearbox'); setExplode(m, 1); setPartHighlight(m, 'generator') }).not.toThrow()
  expect(Number.isFinite(m.anchors.get('generator').position.x)).toBe(true)
  expect(m.anchors.get('gearbox').children.every(c => (c.material.emissiveIntensity ?? 0) <= 0.001)).toBe(true)
})
```

Run: `npx vitest run src/test/highlight.test.js` → FAIL, then implement, then PASS.

- [ ] **Step 7: Run all tests, visual check, commit**

`npm run dev` → rotor turns, hotspots land on parts, selecting an MRO row from the table does not break the scene. Commit: `git add -A && git commit -m "add motion, hotspots and selection sync"`.

---

### Task 7: Controls, presets, no-WebGL, reduced motion

**Files:**
- Create: `src/ui/controls.js`, `src/ui/nogl.js`
- Modify: `src/main.js`, `src/styles.css`, `index.html`
- Test: `src/test/controls.test.js`

**Interfaces:**
- Produces:
  - `createControls({ onPlay, onWind, onExplode, onXray, onLabels, onView, onReset }) -> { element, update(state) }`
  - `renderNoWebgl(container, { reason })` — message plus the table still mounted elsewhere.

- [ ] **Step 1: Write the failing controls test**

```js
it('reports wind changes', () => {
  let v = null
  const c = createControls({ onWind: n => (v = n) })
  const r = c.element.querySelector('input[type=range]')
  r.value = '9'; r.dispatchEvent(new Event('input'))
  expect(v).toBe(9)
})
it('reports play toggle with aria-pressed', () => {
  let p = null
  const c = createControls({ onPlay: x => (p = x) })
  c.update({ playing: true })
  const b = c.element.querySelector('[data-act="play"]')
  expect(b.getAttribute('aria-pressed')).toBe('true')
  b.click(); expect(p).toBe(false)
})
it('respects reduced motion by starting paused', () => {
  window.matchMedia = () => ({ matches: true, addEventListener () {} })
  expect(createControls({}).element.dataset.reducedMotion).toBe('true')
})
```

- [ ] **Step 2: Implement, run, pass**

Controls overlay: play/pause, wind range 0–25 with live `9 m/s` label and a descriptor (`calm`, `breeze`, `strong`, `gale`), Explode, X-ray, Labels, view presets (`Whole machine`, `Nacelle detail`), reset. All are real `<button>`/`<input>` with `aria-pressed`. Keyboard: `space` toggles play when the canvas is focused, `e` explode, `x` x-ray, `l` labels.

- [ ] **Step 3: Implement the no-WebGL path**

`renderNoWebgl` mounts a panel over `#scene` with: heading "3D view unavailable on this machine", one line naming the likely cause (hardware acceleration off), and a static inline SVG side-elevation of the turbine with three callouts (nacelle, tower, foundations). Table and detail remain mounted and fully usable.

- [ ] **Step 4: Verify manually with WebGL off**

Run `npm run dev` in a browser with WebGL disabled (chrome://flags or a context that fails); confirm the table selects and the panel opens. Commit: `git add -A && git commit -m "add controls, presets and no-webgl fallback"`.

---

### Task 8: Content — structure and drivetrain

**Files:**
- Modify: `src/data/players.js`, `src/data/parts.js`

**Interfaces:**
- Consumes: `validateContent`, `parts`, `players`, `ANCHOR_IDS`, `platform`.
- Produces: 9 complete records — `foundation`, `tower-sections`, `blades`, `hub-spinner`, `pitch-system`, `main-shaft`, `main-bearing`, `gearbox`, `generator`.

- [ ] **Step 1: Research and record manufacturers**

For each part, use `websearch`/`webfetch` to confirm 3–5 manufacturers. A name ships only with a URL where the company is tied to that component on a 4–5 MW onshore platform: manufacturer product/platform page, annual report, or dated trade press. Write each into `players.js` once, with `country` and `source`. If two sources are needed (contended name), add the second to the part's `sources`.

- [ ] **Step 2: Write the nine records**

Follow spec §6.4 exactly. Anchors: `foundation`, `tower`, `blade`, `hub`, `pitch-drive`, `main-shaft`, `main-bearing`, `gearbox`, `generator`. Recurrence: `foundation` install, `tower-sections` install, `blades` both (repair/replacement), `hub-spinner` install, `pitch-system` both, `main-shaft` install, `main-bearing` both, `gearbox` both, `generator` both. Ranges describe the 4–5 MW class (e.g. blade `~60–65 m`, `~15–20 t`; gearbox `~15–30 t`; generator `~6–10 t`; tower section `~20–30 m`, `~40–70 t`). Each `logistics.constraint` names one physical reason the move is hard.

- [ ] **Step 3: Lint and test**

Run: `npm run lint` → expect errors only for the recurring floor until Task 9 (report the count), and `npx vitest run src/test/validate.test.js` → PASS.

- [ ] **Step 4: Commit**

`git add -A && git commit -m "add structure and drivetrain content with sources"`

---

### Task 9: Content — nacelle, tower, MRO

**Files:**
- Modify: `src/data/players.js`, `src/data/parts.js`

**Interfaces:**
- Produces: 15 records — `nacelle-cover`, `yaw-system`, `anemometry`, `converter`, `transformer`, `hydraulics-cooling`, `power-cables`, `service-lift`, `slip-ring`, `gear-bearing-spares`, `lubricants`, `semiconductor-spares`, `blade-repair`, `brake-pads`, `sensor-spares`.

- [ ] **Step 1: Research manufacturers** — same bar as Task 8. For MRO rows, the manufacturer is the parts supplier (bearings, lubricants, semiconductors, composites, brakes, sensors), not the OEM.

- [ ] **Step 2: Write the fifteen records**

Anchors: `nacelle-shell`, `yaw-drives`, `anemometer`, `converter`, `transformer`, `cooling`, `cable-loop`, `service-lift`, `slip-ring`; the six MRO rows take `anchor: null` and `related` pointing at their parent assemblies. Recurrence: `nacelle-cover` install, `yaw-system` both, `anemometry` recurring, `converter` both, `transformer` install, `hydraulics-cooling` both, `power-cables` both, `service-lift` install, `slip-ring` recurring, all six MRO `recurring` with a `cadence`. MRO copy states what drives the interval (inspection regime, failure mode, consumable life) without inventing numbers.

- [ ] **Step 3: Lint until clean**

Run: `npm run lint` → `content ok: 24 parts, N recurring` with N ≥ 8. Then `npx vitest run` → PASS.

- [ ] **Step 4: Spot-check the registry**

For five random `playerIds`, open the stored URL and confirm the company–component link is on the page. Fix or replace any that fail.

- [ ] **Step 5: Commit**

`git add -A && git commit -m "add nacelle, tower and MRO content with sources"`

---

### Task 10: Accessibility, visual verification, release

**Files:**
- Modify: `src/ui/*.js`, `src/styles.css`, `src/main.js`
- Test: `src/test/a11y.test.js`

**Interfaces:**
- Consumes: everything above. Produces the shippable `dist/wind-turbine-explorer.html`.

- [ ] **Step 1: Write the failing a11y test**

```js
it('tab controls expose roles and pressed state', () => {
  const t = createTable({ parts, onSelect () {} })
  t.update({ category: 'all', recurrence: 'all', selectedId: null })
  expect(t.element.querySelector('[role=tablist]')).toBeTruthy()
  expect(t.element.querySelectorAll('[role=tab]').length).toBe(6)
})
it('every hotspot button has an accessible name', () => {
  const m = buildMachine()
  const cam = new THREE.PerspectiveCamera(35, 16 / 9, 1, 800)
  cam.position.set(100, 80, 140); cam.lookAt(0, 70, 0); cam.updateMatrixWorld()
  const layer = createHotspotLayer({
    container: document.body, camera: cam, parts,
    getSize: () => ({ width: 1600, height: 900 }), onSelect () {},
  })
  layer.update(m.anchors, null)
  const buttons = layer.element.querySelectorAll('button')
  expect(buttons.length).toBe(ANCHOR_IDS.length)
  for (const b of buttons) expect(b.getAttribute('aria-label') || b.textContent).toBeTruthy()
  layer.element.remove()
})
it('the detail panel is a labelled region', () => {
  const d = createDetail({ players }); d.show(parts[0])
  expect(d.element.getAttribute('aria-label')).toBeTruthy()
})
```

- [ ] **Step 2: Fix what the test exposes, then verify keyboard-only**

Tab order: tabs → chips → table rows → controls → panel close. `Escape` closes the panel and returns focus to the row that opened it. Focus ring: 2 px accent outline with 2 px offset, never removed.

- [ ] **Step 3: Screenshot the built file at 1366×768 and 1920×1080**

Open `dist/wind-turbine-explorer.html` through the browser tool (file path) in three states: default, x-ray + explode, detail panel open. Check: labels don't collide, hotspot dots sit on their parts, contrast holds against the ground, nothing is clipped. Fix and repeat.

- [ ] **Step 4: Verify the two risky states**

Wind slider at 0 (rotor frozen, no NaN in console) and at 25 (finite transforms). Select an MRO row directly after selecting the gearbox (highlight clears, no stale pulse).

- [ ] **Step 5: Final build and commit**

```bash
npm run lint && npx vitest run && npm run build
git add -A && git commit -m "accessibility pass, visual verification and release build"
```
