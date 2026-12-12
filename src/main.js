import { parts } from './data/parts.js'
import { players } from './data/players.js'
import { createStore } from './store.js'
import { createTable } from './ui/table.js'
import { createDetail } from './ui/detail.js'
import { createViewport } from './scene/viewport.js'
import { buildMachine } from './scene/machine.js'
import { setExplode, setXray } from './scene/cutaway.js'
import { setPartHighlight } from './scene/highlight.js'
import { stepMotion } from './scene/motion.js'
import { createHotspotLayer } from './ui/hotspots.js'

const sceneEl = document.querySelector('#scene')
const canvas = document.createElement('canvas')
sceneEl.append(canvas)

let viewport = null
try {
  viewport = createViewport(canvas)
} catch (error) {
  canvas.remove()
  const note = document.createElement('p')
  note.className = 'scene-fallback'
  note.textContent =
    '3D view unavailable on this machine — the component table and details still work.'
  sceneEl.append(note)
  console.warn('3D view unavailable:', error)
}

let machine = null
let explodeValue = 0
let xrayOn = false
let explodeTarget = 0
const reduceMotion =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const easeInOutCubic = value =>
  value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2

const store = createStore({
  category: 'all',
  recurrence: 'all',
  selectedId: null,
  hoveredId: null,
  xray: false,
  exploded: false,
  labels: true,
  windSpeed: 9,
  playing: true,
})

let selectedId = null
let hoveredId = null
let motion = { rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }
let hotspotLayer = null
const occluders = []

if (viewport) {
  machine = buildMachine()
  viewport.scene.add(machine.root)
  viewport.start()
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

  viewport.onFrame(dt => {
    const state = store.get()
    motion = stepMotion(motion, dt, { windSpeed: state.windSpeed, playing: state.playing })
    machine.rotor.rotation.z = -motion.rotorAngle
    machine.yaw.rotation.y = motion.yawAngle
    for (const blade of machine.rotor.children) {
      if (blade.name === 'blade') {
        for (const child of blade.children) {
          if (child.name === 'blade-mesh') child.rotation.y = motion.pitchAngle
        }
      }
    }

    hotspotLayer.update(machine.anchors, selectedId, hoveredId)

    if (explodeValue === explodeTarget) return
    const step = reduceMotion ? 1 : dt / 0.6
    explodeValue +=
      Math.sign(explodeTarget - explodeValue) *
      Math.min(Math.abs(explodeTarget - explodeValue), step)
    setExplode(machine, easeInOutCubic(explodeValue))
  })

  window.addEventListener('keydown', event => {
    if (event.target !== document.body) return
    if (event.key === 'e') store.set({ exploded: !store.get().exploded })
    if (event.key === 'x') store.set({ xray: !store.get().xray })
    if (event.key === ' ') {
      event.preventDefault()
      store.set({ playing: !store.get().playing })
    }
  })
}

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
  onClose: () => store.set({ selectedId: null }),
})

side.append(table.element, detail.element)

const latestVerified = Object.values(players)
  .map(player => player.verifiedOn)
  .sort()
  .at(-1)
const verifiedEl = document.querySelector('#verified-on')
if (verifiedEl && latestVerified) verifiedEl.textContent = latestVerified

const render = state => {
  table.update(state)
  const selected = state.selectedId ? parts.find(part => part.id === state.selectedId) : null
  if (selected) detail.show(selected)
  else detail.hide()
  document.body.dataset.selected = selected ? 'true' : 'false'

  selectedId = selected?.anchor ?? null
  hoveredId = state.hoveredId ? parts.find(part => part.id === state.hoveredId)?.anchor ?? null : null
  if (machine) {
    setPartHighlight(machine, selectedId ?? hoveredId)

    if (state.xray !== xrayOn) {
      xrayOn = state.xray
      setXray(machine, xrayOn)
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
