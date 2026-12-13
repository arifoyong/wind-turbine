# Wind Turbine · Logistics Explorer

An internal, offline web app for DHL logistics salespeople. It presents a 4–5 MW onshore wind
turbine as a logistics pipeline: what each component is, how it travels, who makes it, and — the
commercial point — which parts move **once** at installation and which come back **repeatedly**
through maintenance and repair.

Not customer-facing. Manufacturer names are account leads, not endorsements.

## Using it

Open the built file — no server, no install, no internet:

```
dist/wind-turbine-explorer.html
```

It opens on the whole machine. Click an assembly (or any row in the list) to go inside it.

- **Machine** — foundation, tower, nacelle, hub, anemometer, service lift, power cables. The tower
  base is cut open to show the control room and transformer.
- **Nacelle** — the drivetrain in the reference order: main shaft, main bearing, gearbox, rotor
  brake, generator, cabinets, yaw drives, hydraulics. The shaft turns, the nacelle yaws, the
  blades pitch.
- **Control room** — control cabinets and transformer, behind the cut in the tower base.

Navigation: left-drag rotates, scroll zooms, right-drag pans, `Escape` or **← Back** returns to
the machine. The wind slider drives the rotor; labels can be toggled.

## Working on it

Requires Node 20+.

```bash
npm install
npm run dev     # http://localhost:3000, rebuilds on save
npm test        # 103 unit tests (Vitest + jsdom)
npm run lint    # content check: schema, sources, scene/anchor validity
npm run build   # lint, then writes dist/wind-turbine-explorer.html
```

`npm run build` refuses to ship if a content record is malformed — an unknown scene, a missing
source URL, a manufacturer id that doesn't resolve, or fewer than 26 parts.

## How it's put together

```
index.html            dev shell; the build inlines it into one file
build.mjs             esbuild bundle → inlined HTML
src/
  data/               26 part records, 74 manufacturers, per-scene anchors
  model/              content schema, validator, filter, lint CLI
  scene/              three.js: machine, hub stage, control room, scenery, stages
  ui/                 table, detail panel, controls, hotspots, stage breadcrumb
  test/               unit tests
docs/                 design spec and implementation plan
draft_picture/        the reference images the visuals were built from
```

**Content lives in source, not a database.** Editing a part means editing `src/data/parts.js` and
rebuilding; there is no runtime data loading, because a browser blocks local file reads from
`file://` — which is exactly how this file gets used.

**One WebGL scene, several stages.** A stage is a camera pose plus a visibility set (three.js
layers) plus its own hotspots, so there is one renderer, not five.

## Caveats

- Component sizes and weights are **indicative ranges** for a 4–5 MW onshore machine, not a spec
  sheet.
- Manufacturer sources are mostly vendor sites; the panel shows each link and the verification
  month (currently 2026-12). Re-verify before reusing this externally.
- Figures and manufacturer names are for training and discussion, not procurement.

## Licence

Internal DHL document. Bundled third-party code: [three.js](https://threejs.org) (MIT).
