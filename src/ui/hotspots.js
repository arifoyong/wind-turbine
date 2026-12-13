import * as THREE from 'three'
import { ANCHOR_IDS } from '../data/anchors.js'
import { projectAnchor } from '../scene/projection.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Label offsets in pixels, tuned so chips clear each other at the default view. */
const OFFSETS = {
  foundation: [26, 30],
  tower: [-58, 40],
  blade: [-46, -30],
  hub: [-18, -58],
  'pitch-drive': [-96, -26],
  'main-shaft': [-64, -46],
  'main-bearing': [-76, -14],
  gearbox: [-54, -22],
  generator: [38, -42],
  'nacelle-shell': [104, 52],
  'yaw-drives': [28, 38],
  anemometer: [46, 22],
  converter: [58, -12],
  transformer: [52, 14],
  cooling: [-48, -62],
  'cable-loop': [-104, -8],
  'service-lift': [46, 6],
  'slip-ring': [-86, -34],
  'control-cabinets': [-104, -18],
}

const titleOf = id => id.replaceAll('-', ' ')

/** Assemblies worth labelling at whole-machine zoom; the rest only when close or pointed at. */
const MAJOR = new Set(['foundation', 'tower', 'blade', 'hub', 'nacelle-shell'])
/** Labels that must survive de-cluttering: they are the point of their stage. */
const ALWAYS_LABELLED = new Set([
  'pitch-drive',
  'transformer',
  'control-cabinets',
  'service-lift',
  'nacelle-shell',
  'anemometer',
  'cable-loop',
])

/** Anchors whose dot stays clickable but whose name says nothing useful. */
const NO_LABEL = new Set(['tower'])
const NEAR_DISTANCE = 130

export function createHotspotLayer({
  container,
  camera,
  getSize,
  parts = [],
  occluders = [],
  onSelect = () => {},
  onHover = () => {},
}) {
  const element = document.createElement('div')
  element.className = 'hotspot-layer'
  element.dataset.labels = 'on'

  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'hotspot-lines')
  svg.setAttribute('aria-hidden', 'true')
  element.append(svg)

  const buttons = new Map()
  const lines = new Map()
  const world = new THREE.Vector3()
  const raycaster = new THREE.Raycaster()

  const ids = parts.map(part => part.anchor).filter(Boolean)
  const anchorIds = ids.length > 0 ? [...new Set(ids)] : ANCHOR_IDS

  for (const id of anchorIds) {
    const part = parts.find(candidate => candidate.anchor === id)
    const label = part?.name ?? titleOf(id)
    const [dx, dy] = OFFSETS[id] ?? [28, 0]

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'hotspot'
    button.dataset.anchor = id
    button.setAttribute('aria-label', label)
    button.setAttribute('aria-pressed', 'false')
    button.style.setProperty('--dx', `${dx}px`)
    button.style.setProperty('--dy', `${dy}px`)

    const dot = document.createElement('span')
    dot.className = 'hotspot-dot'
    const chip = document.createElement('span')
    chip.className = 'hotspot-chip'
    chip.textContent = label
    button.append(dot, chip)

    button.addEventListener('click', () => onSelect(part?.id ?? null))
    button.addEventListener('mouseenter', () => onHover(part?.id ?? null))
    button.addEventListener('mouseleave', () => onHover(null))

    const line = document.createElementNS(SVG_NS, 'line')
    line.setAttribute('class', 'hotspot-line')
    svg.append(line)

    element.append(button)
    buttons.set(id, button)
    lines.set(id, line)
  }

  const blocked = (position, threshold, own = new Set()) => {
    if (occluders.length === 0) return false
    const direction = position.clone().sub(camera.position)
    const distance = direction.length()
    raycaster.set(camera.position, direction.normalize())
    raycaster.far = Math.max(0.1, distance - threshold)
    const hits = raycaster.intersectObjects(occluders, true)
    return hits.some(hit => !own.has(hit.object))
  }

  let last = -Infinity

  const update = (anchors, selectedId, hoveredId) => {
    const { width, height } = getSize()
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const relayout = now - last > 120
    if (relayout) last = now

    const order = [...buttons.keys()].sort((a, b) => {
      const rank = id => (id === selectedId || id === hoveredId ? 0 : MAJOR.has(id) ? 1 : 2)
      return rank(a) - rank(b)
    })

    const onScreen = new Map()

    for (const id of order) {
      const button = buttons.get(id)
      const anchor = anchors.get?.(id)
      const line = lines.get(id)

      if (!anchor) {
        button.hidden = true
        line.style.display = 'none'
        continue
      }

      anchor.getWorldPosition(world)
      const point = projectAnchor(world, camera, width, height)
      let own = null
      if (point.visible && relayout) {
        own = new Set()
        anchor.traverse(child => child.isMesh && own.add(child))
      }
      const occluded =
        point.visible && relayout
          ? blocked(world, 0.4, own)
          : button.dataset.occluded === 'true'
      if (point.visible && relayout) button.dataset.occluded = String(occluded)

      button.hidden = !point.visible
      button.classList.toggle('is-occluded', occluded)

      if (!point.visible) {
        line.style.display = 'none'
        continue
      }

      button.style.left = `${point.x.toFixed(1)}px`
      button.style.top = `${point.y.toFixed(1)}px`

      const [dx, dy] = OFFSETS[id] ?? [28, 0]
      onScreen.set(id, {
        x: point.x,
        y: point.y,
        dx,
        dy,
        occluded,
        distance: camera.position.distanceTo(world),
      })
    }

    /* Labels are decided from measured chip boxes, so two chips never sit on
       top of each other: real widths, not estimates. Throttled with occlusion. */
    if (relayout && element.dataset.labels !== 'off') {
      const placed = []
      const quiet = new Set()

      for (const id of order) {
        const entry = onScreen.get(id)
        if (!entry) continue
        const chip = buttons.get(id).querySelector('.hotspot-chip')
        const rect = chip.getBoundingClientRect()
        if (rect.width === 0) continue
        const box = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
        const forced =
          id === selectedId || id === hoveredId || ALWAYS_LABELLED.has(id)
        const overlaps = placed.some(
          other =>
            box.left < other.right &&
            box.right > other.left &&
            box.top < other.bottom &&
            box.bottom > other.top
        )
        const allowed =
          !NO_LABEL.has(id) &&
          (forced || (!overlaps && (MAJOR.has(id) || entry.distance < NEAR_DISTANCE)))
        if (allowed) placed.push(box)
        else quiet.add(id)
      }

      for (const [id, button] of buttons) {
        button.classList.toggle(
          'is-quiet',
          quiet.has(id) && id !== selectedId && id !== hoveredId
        )
      }
    }

    for (const [id, entry] of onScreen) {
      const line = lines.get(id)
      const quiet = buttons.get(id).classList.contains('is-quiet')
      line.style.display = entry.occluded || quiet ? 'none' : ''
      line.setAttribute('x1', entry.x.toFixed(1))
      line.setAttribute('y1', entry.y.toFixed(1))
      line.setAttribute('x2', (entry.x + entry.dx).toFixed(1))
      line.setAttribute('y2', (entry.y + entry.dy).toFixed(1))
    }

    for (const [id, button] of buttons) {
      button.setAttribute('aria-pressed', String(id === selectedId))
    }
  }

  const setLabels = on => {
    element.dataset.labels = on ? 'on' : 'off'
    svg.style.display = on ? '' : 'none'
  }

  const destroy = () => element.remove()

  if (container) container.append(element)

  return { element, update, setLabels, destroy }
}
