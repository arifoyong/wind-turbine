import * as THREE from 'three'
import { ANCHOR_IDS } from '../data/anchors.js'
import { projectAnchor } from '../scene/projection.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Label offsets in pixels, tuned so chips clear each other at the default view. */
const OFFSETS = {
  foundation: [26, 30],
  tower: [-58, 40],
  blade: [-46, -30],
  hub: [30, -26],
  'pitch-drive': [42, 18],
  'main-shaft': [-64, -46],
  'main-bearing': [-76, -14],
  gearbox: [-8, -52],
  generator: [34, -46],
  'nacelle-shell': [62, -18],
  'yaw-drives': [-58, 26],
  anemometer: [46, 22],
  converter: [70, 6],
  transformer: [-92, 8],
  cooling: [40, -62],
  'cable-loop': [-70, 0],
  'service-lift': [46, 6],
  'slip-ring': [-86, -34],
}

const titleOf = id => id.replaceAll('-', ' ')

/** Assemblies worth labelling at whole-machine zoom; the rest only when close or pointed at. */
const MAJOR = new Set(['foundation', 'tower', 'blade', 'hub', 'nacelle-shell'])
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

  for (const id of ANCHOR_IDS) {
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

  let last = 0
  const update = (anchors, selectedId, hoveredId) => {
    const { width, height } = getSize()
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const checkOcclusion = now - last > 120
    if (checkOcclusion) last = now

    const placed = []
    const order = [...buttons.keys()].sort((a, b) => {
      const rank = id =>
        id === selectedId || id === hoveredId ? 0 : MAJOR.has(id) ? 1 : 2
      return rank(a) - rank(b)
    })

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
      if (point.visible && checkOcclusion) {
        own = new Set()
        anchor.traverse(child => child.isMesh && own.add(child))
      }
      const occluded =
        point.visible && checkOcclusion
          ? blocked(world, 2.4, own)
          : button.dataset.occluded === 'true'
      if (point.visible && checkOcclusion) button.dataset.occluded = String(occluded)

      button.hidden = !point.visible
      button.classList.toggle('is-occluded', occluded)

      if (!point.visible) {
        line.style.display = 'none'
        continue
      }

      button.style.left = `${point.x.toFixed(1)}px`
      button.style.top = `${point.y.toFixed(1)}px`

      const [dx, dy] = OFFSETS[id] ?? [28, 0]
      const label = button.querySelector('.hotspot-chip').textContent
      const box = {
        left: Math.min(point.x, point.x + dx) - 4,
        right: Math.max(point.x, point.x + dx) + label.length * 6.1 + 18,
        top: point.y + dy - 11,
        bottom: point.y + dy + 11,
      }
      const overlaps = placed.some(
        other => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top
      )
      const important = id === selectedId || id === hoveredId || MAJOR.has(id)
      const loud =
        id === selectedId ||
        id === hoveredId ||
        (!overlaps && (MAJOR.has(id) || camera.position.distanceTo(world) < NEAR_DISTANCE))
      if (loud) placed.push(box)
      button.classList.toggle('is-quiet', !loud)

      line.style.display = occluded || !loud ? 'none' : ''
      line.setAttribute('x1', point.x.toFixed(1))
      line.setAttribute('y1', point.y.toFixed(1))
      line.setAttribute('x2', (point.x + dx).toFixed(1))
      line.setAttribute('y2', (point.y + dy).toFixed(1))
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
