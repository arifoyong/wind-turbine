import * as THREE from 'three'
import { parts } from './data/parts.js'
import { players } from './data/players.js'
import { createStore } from './store.js'
import { createTable } from './ui/table.js'
import { createDetail } from './ui/detail.js'
import { createControls } from './ui/controls.js'
import { renderNoWebgl } from './ui/nogl.js'
import { createHotspotLayer } from './ui/hotspots.js'
import { createViewport } from './scene/viewport.js'
import { buildMachine } from './scene/machine.js'
import { setExplode, setXray } from './scene/cutaway.js'
import { setPartHighlight } from './scene/highlight.js'
import { stepMotion } from './scene/motion.js'

const VIEWS = {
  whole: { position: new THREE.Vector3(214, 112, 214), target: new THREE.Vector3(0, 72, 0) },
  nacelle: { position: new THREE.Vector3(52, 115, 14), target: new THREE.Vector3(0, 109.5, 3) },
}

const easeInOutCubic = value =>
  value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2

const reduceMotion =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const sceneEl = document.querySelector('#scene')
const canvas = document.createElement('canvas')

let viewport = null
let machine = null
let hotspotLayer = null
let selectedId = null
let hoveredId = null
let explodeValue = 0
let explodeTarget = 0
let xrayOn = false
let motion = { rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }
const occluders = []
const cameraGoal = { position: new THREE.Vector3(), target: new THREE.Vector3(), active: false }

const store = createStore({
  category: 'all',
  recurrence: 'all',
  selectedId: null,
  hoveredId: null,
  xray: false,
  exploded: false,
  labels: true,
  yawed: false,
  windSpeed: 9,
  playing: !reduceMotion,
})

/* ---- side panel ---- */
const side = document.querySelector('#side')

const table = createTable({
  parts,
  onSelect: id => store.set({ selectedId: id }),
  onHover: id => store.set({ hoveredId: id }),
  onFilter: ({ category, recurrence }) => store.set({ category, recurrence }),
})

const detail = createDetail({
  players,
  parts,
  onSelect: id => store.set({ selectedId: id }),
  onClose: () => closeDetail(),
})

function closeDetail() {
  const id = store.get().selectedId
  store.set({ selectedId: null })
  document.querySelector(`.row-hit[data-id="${id}"]`)?.focus()
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && store.get().selectedId) {
    event.preventDefault()
    closeDetail()
  }
})

side.append(table.element, detail.element)

const latestVerified = Object.values(players)
  .map(player => player.verifiedOn)
  .sort()
  .at(-1)
const verifiedEl = document.querySelector('#verified-on')
if (verifiedEl && latestVerified) verifiedEl.textContent = latestVerified

/* ---- 3D ---- */
try {
  sceneEl.append(canvas)
  viewport = createViewport(canvas)
} catch (error) {
  canvas.remove()
  viewport = null
  renderNoWebgl(sceneEl, { reason: 'This browser could not start WebGL, usually hardware acceleration is off' })
  console.warn('3D view unavailable:', error)
}

if (viewport) {
  machine = buildMachine()
  viewport.scene.add(machine.root)
  viewport.start()
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    renderNoWebgl(sceneEl, {
      reason: 'The graphics context was lost, usually after a driver reset. Reload to restore the 3D view',
    })
  })
  window.addEventListener('resize', viewport.resize)
  if ('ResizeObserver' in window) new ResizeObserver(viewport.resize).observe(sceneEl)

  occluders.push(machine.shells.nacelle, ...machine.shells.tower, ...machine.internals)

  hotspotLayer = createHotspotLayer({
    container: sceneEl,
    camera: viewport.camera,
    parts,
    occluders,
    getSize: () => ({ width: sceneEl.clientWidth, height: sceneEl.clientHeight }),
    onSelect: id => store.set({ selectedId: id }),
    onHover: id => store.set({ hoveredId: id }),
  })

  cameraGoal.position.copy(viewport.camera.position)
  cameraGoal.target.copy(viewport.controls.target)

  viewport.onFrame(dt => {
    const state = store.get()

    motion = stepMotion(motion, dt, {
      windSpeed: state.windSpeed,
      playing: state.playing,
      yawTarget: state.yawed ? Math.PI / 2 : 0,
    })
    machine.rotor.rotation.z = -motion.rotorAngle
    machine.yaw.rotation.y = motion.yawAngle
    for (const blade of machine.rotor.children) {
      if (blade.name !== 'blade') continue
      for (const child of blade.children) {
        if (child.name === 'blade-mesh') child.rotation.y = motion.pitchAngle
      }
    }

    hotspotLayer.update(machine.anchors, selectedId, hoveredId)
    flyCamera(dt)
    fadeBlades(viewport.camera.position.distanceTo(VIEWS.nacelle.target) < 78)

    if (explodeValue !== explodeTarget) {
      const step = reduceMotion ? 1 : dt / 0.6
      explodeValue +=
        Math.sign(explodeTarget - explodeValue) *
        Math.min(Math.abs(explodeTarget - explodeValue), step)
      setExplode(machine, easeInOutCubic(explodeValue))
    }
  })
}

function flyCamera(dt) {
  if (!cameraGoal.active) return
  const camera = viewport.camera
  const blend = reduceMotion ? 1 : 1 - Math.exp(-dt * 6)
  camera.position.lerp(cameraGoal.position, blend)
  viewport.controls.target.lerp(cameraGoal.target, blend)
  if (camera.position.distanceTo(cameraGoal.position) < 0.4) {
    camera.position.copy(cameraGoal.position)
    viewport.controls.target.copy(cameraGoal.target)
    cameraGoal.active = false
  }
  viewport.controls.update()
}

let bladesFaded = false

function fadeBlades(on) {
  if (!machine || on === bladesFaded) return
  bladesFaded = on
  for (const blade of machine.rotor.children) {
    if (blade.name !== 'blade') continue
    for (const child of blade.children) {
      if (child.name !== 'blade-mesh') continue
      child.material.transparent = on
      child.material.opacity = on ? 0.14 : 1
      child.material.depthWrite = !on
      child.material.needsUpdate = true
    }
  }
}

function goToView(name) {
  const view = VIEWS[name] ?? VIEWS.whole
  if (!viewport) return
  cameraGoal.position.copy(view.position)
  cameraGoal.target.copy(view.target)
  cameraGoal.active = true
  if (reduceMotion) flyCamera(1)
}

/* ---- controls ---- */
if (viewport) {
  const controls = createControls({
    onPlay: playing => store.set({ playing }),
    onWind: windSpeed => store.set({ windSpeed }),
    onExplode: exploded => store.set({ exploded }),
    onXray: xray => store.set({ xray }),
    onLabels: labels => store.set({ labels }),
    onYaw: yawed => store.set({ yawed }),
    onView: goToView,
    onReset: () => goToView('whole'),
  })
  sceneEl.append(controls.element)
  controls.update(store.get())
  store.subscribe(state => controls.update(state))

  window.addEventListener('keydown', event => {
    const tag = document.activeElement?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return
    if (event.key === 'e') store.set({ exploded: !store.get().exploded })
    if (event.key === 'x') store.set({ xray: !store.get().xray })
    if (event.key === 'l') store.set({ labels: !store.get().labels })
    if (event.key === ' ') {
      event.preventDefault()
      store.set({ playing: !store.get().playing })
    }
  })
}

/* ---- state -> view ---- */
let paintedListKey = ''
let paintedPartId = null

const render = state => {
  const listKey = `${state.category}|${state.recurrence}|${state.selectedId}`
  if (listKey !== paintedListKey) {
    table.update(state)
    paintedListKey = listKey
  }

  const selected = state.selectedId ? parts.find(part => part.id === state.selectedId) : null
  if (selected) {
    if (paintedPartId !== selected.id) detail.show(selected)
  } else if (paintedPartId !== null) {
    detail.hide()
  }
  paintedPartId = selected?.id ?? null
  document.body.dataset.selected = selected ? 'true' : 'false'

  selectedId = selected?.anchor ?? null
  hoveredId = state.hoveredId
    ? parts.find(part => part.id === state.hoveredId)?.anchor ?? null
    : null

  if (machine) {
    setPartHighlight(machine, selectedId ?? hoveredId)

    if (state.xray !== xrayOn) {
      xrayOn = state.xray
      setXray(machine, xrayOn, viewport?.camera)
      occluders.length = 0
      if (!xrayOn) {
        occluders.push(machine.shells.nacelle, ...machine.shells.tower, ...machine.internals)
      }
    }

    explodeTarget = state.exploded ? 1 : 0
    if (reduceMotion) {
      explodeValue = explodeTarget
      setExplode(machine, explodeValue)
    }
  }

  if (hotspotLayer) hotspotLayer.setLabels(state.labels)
}

store.subscribe(render)
render(store.get())
