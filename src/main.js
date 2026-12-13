import * as THREE from 'three'
import { parts } from './data/parts.js'
import { players } from './data/players.js'
import { createStore } from './store.js'
import { createTable } from './ui/table.js'
import { createDetail } from './ui/detail.js'
import { createControls } from './ui/controls.js'
import { createStageNav } from './ui/stage-nav.js'
import { renderNoWebgl } from './ui/nogl.js'
import { createHotspotLayer } from './ui/hotspots.js'
import { createViewport } from './scene/viewport.js'
import { buildMachine } from './scene/machine.js'
import { setPartHighlight } from './scene/highlight.js'
import { stepMotion } from './scene/motion.js'
import { STAGES } from './scene/stages.js'

const easeInOutCubic = value =>
  value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2

const reduceMotion =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const partsOfStage = stageId => parts.filter(part => part.scene === stageId)

const sceneEl = document.querySelector('#scene')
const canvas = document.createElement('canvas')

let viewport = null
let machine = null
let hotspotLayer = null
let nav = null
let selectedAnchor = null
let hoveredAnchor = null
let motion = { rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }
let elapsed = 0
const cameraGoal = { position: new THREE.Vector3(), target: new THREE.Vector3(), active: false }

const store = createStore({
  stage: 'exterior',
  category: 'all',
  recurrence: 'all',
  selectedId: null,
  hoveredId: null,
  labels: true,
  windSpeed: 9,
  playing: !reduceMotion,
  yawed: false,
})

/* ---- side panel ---- */
const side = document.querySelector('#side')

const table = createTable({
  parts,
  onSelect: id => enterPart(id),
  onHover: id => store.set({ hoveredId: id }),
  onFilter: ({ category, recurrence }) => store.set({ category, recurrence }),
})

const detail = createDetail({
  players,
  parts,
  onSelect: id => enterPart(id),
  onClose: () => closeDetail(),
})

function closeDetail() {
  const id = store.get().selectedId
  store.set({ selectedId: null })
  document.querySelector(`.row-hit[data-id="${id}"]`)?.focus()
}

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
  renderNoWebgl(sceneEl, {
    reason: 'This browser could not start WebGL, usually hardware acceleration is off',
  })
  console.warn('3D view unavailable:', error)
}

if (viewport) {
  machine = buildMachine()
  viewport.scene.add(machine.root)
  viewport.controls.enablePan = true
  viewport.controls.screenSpacePanning = true
  viewport.start()
  window.addEventListener('resize', viewport.resize)
  if ('ResizeObserver' in window) new ResizeObserver(viewport.resize).observe(sceneEl)

  nav = createStageNav({ onEnter: enterStage })
  sceneEl.append(nav.element)

  cameraGoal.position.copy(viewport.camera.position)
  cameraGoal.target.copy(viewport.controls.target)

  viewport.onFrame(dt => {
    const state = store.get()
    elapsed += dt

    motion = stepMotion(motion, dt, {
      windSpeed: state.windSpeed,
      playing: state.playing,
      yawTarget: state.yawed ? Math.PI / 2 : 0,
    })

    animate(state, dt)
    hotspotLayer?.update(machine.anchors, selectedAnchor, hoveredAnchor)
    flyCamera(dt)
  })
}

function animate(state, dt) {
  const stage = state.stage

  if (stage === 'exterior') {
    machine.rotor.rotation.z = -motion.rotorAngle
    machine.yaw.rotation.y = motion.yawAngle
    applyPitch(motion.pitchAngle)
    return
  }

  if (stage === 'nacelle') {
    const angle = pitchCycle(elapsed)
    for (const { pitch, pinion } of machine.hubPitch) {
      pitch.rotation.y = angle
      pinion.rotation.x = -angle * 6
    }
    const shaft = machine.anchors.get('main-shaft')
    if (shaft) shaft.rotation.z = -motion.rotorAngle
    const disc = machine.details.brake.children[0]
    if (disc) disc.rotation.z = -motion.rotorAngle * 1.6
    machine.yaw.rotation.y = Math.sin(elapsed * 0.35) * 0.03
    return
  }

}

function pitchCycle(t) {
  return ((Math.sin(t * 0.5) * 0.5 + 0.5) * 25 * Math.PI) / 180
}

function applyPitch(angle) {
  for (const blade of machine.rotor.children) {
    if (blade.name !== 'blade') continue
    for (const child of blade.children) {
      if (child.name === 'blade-mesh') child.rotation.y = angle
    }
  }
}

function flyCamera(dt) {
  if (!cameraGoal.active) return
  const camera = viewport.camera
  const blend = reduceMotion ? 1 : 1 - Math.exp(-dt * 6)
  camera.position.lerp(cameraGoal.position, blend)
  viewport.controls.target.lerp(cameraGoal.target, blend)
  if (camera.position.distanceTo(cameraGoal.position) < 0.15) {
    camera.position.copy(cameraGoal.position)
    viewport.controls.target.copy(cameraGoal.target)
    cameraGoal.active = false
  }
  viewport.controls.update()
}

function enterStage(id) {
  if (!STAGES[id]) return
  store.set({ stage: id, selectedId: null })
}

function enterPart(id) {
  const part = parts.find(candidate => candidate.id === id)
  if (!part) return
  store.set({ stage: part.scene, selectedId: id })
}

const STAGE_FOR_ASSEMBLY = {
  foundation: 'control-room',
  'tower-sections': 'tower',
  'nacelle-cover': 'nacelle',
  hub: 'nacelle',
}

function enterFromHotspot(id) {
  const target = STAGE_FOR_ASSEMBLY[id]
  if (target) {
    store.set({ stage: target, selectedId: null })
    return
  }
  store.set({ selectedId: id })
}

/* ---- controls ---- */
if (viewport) {
  const controls = createControls({
    onPlay: playing => store.set({ playing }),
    onWind: windSpeed => store.set({ windSpeed }),
    onLabels: labels => store.set({ labels }),
    onYaw: yawed => store.set({ yawed }),
    onZoom: direction => zoom(direction),
    onReset: () => flyTo(STAGES[store.get().stage]),
    onBack: () => enterStage(STAGES[store.get().stage].parent ?? 'exterior'),
  })
  sceneEl.append(controls.element)
  controls.update(store.get())
  store.subscribe(state => controls.update(state))

  window.addEventListener('keydown', event => {
    const tag = document.activeElement?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return
    if (event.key === 'Escape') {
      const state = store.get()
      if (state.selectedId) closeDetail()
      else if (state.stage !== 'exterior') enterStage('exterior')
    }
    if (event.key === 'l') store.set({ labels: !store.get().labels })
    if (event.key === ' ') {
      event.preventDefault()
      store.set({ playing: !store.get().playing })
    }
    if (event.key === '+' || event.key === '=') zoom(-1)
    if (event.key === '-') zoom(1)
  })
}

function zoom(direction) {
  if (!viewport) return
  const { camera, controls } = viewport
  const offset = camera.position.clone().sub(controls.target)
  const factor = direction > 0 ? 1.18 : 1 / 1.18
  const length = THREE.MathUtils.clamp(
    offset.length() * factor,
    controls.minDistance,
    controls.maxDistance
  )
  camera.position.copy(controls.target).add(offset.setLength(length))
}

function flyTo(stage) {
  if (!viewport) return
  cameraGoal.position.set(...stage.camera.position)
  cameraGoal.target.set(...stage.camera.target)
  cameraGoal.active = true

  // A jump between stages is a cut, not a flight: flying 300 m into a nacelle
  // reads as a broken camera for the first second.
  if (reduceMotion || viewport.camera.position.distanceTo(cameraGoal.position) > 60) {
    viewport.camera.position.copy(cameraGoal.position)
    viewport.controls.target.copy(cameraGoal.target)
    cameraGoal.active = false
    viewport.controls.update()
  }
}

function rebuildHotspots(stageId) {
  if (!viewport) return
  hotspotLayer?.destroy()
  const stageParts =
    stageId === 'exterior'
      ? [...partsOfStage('exterior'), ...partsOfStage('control-room')]
      : partsOfStage(stageId)
  hotspotLayer = createHotspotLayer({
    container: sceneEl,
    camera: viewport.camera,
    parts: stageParts,
    occluders: [],
    getSize: () => ({ width: sceneEl.clientWidth, height: sceneEl.clientHeight }),
    onSelect: enterFromHotspot,
    onHover: id => store.set({ hoveredId: id }),
  })
  hotspotLayer.setLabels(store.get().labels)
}

/* ---- state -> view ---- */
let paintedStage = null
let paintedListKey = ''
let paintedPartId = null

const render = state => {
  if (state.stage !== paintedStage) {
    paintedStage = state.stage
    const stage = STAGES[state.stage]
    flyTo(stage)
    viewport?.camera.layers.set(stage.layers[0])
    for (const layer of stage.layers.slice(1)) viewport?.camera.layers.enable(layer)
    viewport && (viewport.controls.minDistance = state.stage === 'exterior' ? 20 : 0.8)
    nav?.update(state.stage)
    rebuildHotspots(state.stage)
    paintedListKey = ''
  }

  const listKey = `${state.category}|${state.recurrence}|${state.selectedId}|${state.stage}`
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

  selectedAnchor = selected?.anchor ?? null
  hoveredAnchor = state.hoveredId
    ? parts.find(part => part.id === state.hoveredId)?.anchor ?? null
    : null

  if (machine) setPartHighlight(machine, selectedAnchor ?? hoveredAnchor)
  hotspotLayer?.setLabels(state.labels)
}

store.subscribe(render)
render(store.get())
