import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { createHotspotLayer } from '../ui/hotspots.js'
import { buildMachine } from '../scene/machine.js'
import { ANCHOR_IDS } from '../data/anchors.js'
import { parts } from './fixtures.js'

const machine = buildMachine()
const camera = new THREE.PerspectiveCamera(38, 16 / 9, 1, 900)
camera.position.set(214, 118, 214)
camera.lookAt(0, 80, 0)
camera.updateMatrixWorld()

const mount = (handlers = {}) => {
  const layer = createHotspotLayer({
    container: document.body,
    camera,
    parts,
    getSize: () => ({ width: 1600, height: 900 }),
    onSelect () {},
    onHover () {},
    ...handlers,
  })
  document.body.replaceChildren(layer.element)
  layer.update(machine.anchors, null)
  return layer
}

describe('createHotspotLayer', () => {
  it('renders one button per anchor with an accessible name', () => {
    const layer = mount()
    const buttons = layer.element.querySelectorAll('button')
    const expected = new Set(parts.map(part => part.anchor).filter(Boolean)).size
    expect(buttons.length).toBe(expected)
    for (const button of buttons) {
      expect(button.getAttribute('aria-label') || button.textContent).toBeTruthy()
    }
  })

  it('reports the clicked anchor part', () => {
    const seen = []
    const layer = mount({ onSelect: id => seen.push(id) })
    layer.element.querySelector('[data-anchor="gearbox"]').click()
    expect(seen).toEqual(['gearbox'])
  })

  it('positions visible anchors inside the viewport', () => {
    const layer = mount()
    const visible = [...layer.element.querySelectorAll('button')].filter(
      button => !button.hidden
    )
    expect(visible.length).toBeGreaterThan(0)
    for (const button of visible) {
      const x = parseFloat(button.style.left)
      const y = parseFloat(button.style.top)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(1600)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(900)
    }
  })

  it('marks the selected anchor pressed', () => {
    const layer = mount()
    layer.update(machine.anchors, 'gearbox')
    const pressed = layer.element.querySelector('[aria-pressed="true"]')
    expect(pressed?.dataset.anchor).toBe('gearbox')
  })

  it('can hide every label while keeping the dots', () => {
    const layer = mount()
    layer.setLabels(false)
    expect(layer.element.dataset.labels).toBe('off')
  })

  it('marks anchors hidden behind solid geometry as occluded', () => {
    const blocker = new THREE.Mesh(
      new THREE.BoxGeometry(300, 300, 2),
      new THREE.MeshBasicMaterial()
    )
    blocker.position.set(0, 110, 40)
    blocker.updateMatrixWorld(true)

    const layer = createHotspotLayer({
      container: document.body,
      camera,
      parts,
      occluders: [blocker],
      getSize: () => ({ width: 1600, height: 900 }),
      onSelect () {},
    })
    document.body.replaceChildren(layer.element)
    layer.update(machine.anchors, null)
    const gearbox = layer.element.querySelector('[data-anchor="gearbox"]')
    expect(gearbox.dataset.occluded).toBe('true')
  })
})
