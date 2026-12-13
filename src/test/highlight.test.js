import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { buildMachine } from '../scene/machine.js'
import { setPartHighlight } from '../scene/highlight.js'

const machine = buildMachine()
const meshes = id => {
  const out = []
  machine.anchors.get(id).traverse(child => child.isMesh && out.push(child))
  return out
}
const isBlack = colour => colour.r + colour.g + colour.b < 0.001

describe('setPartHighlight', () => {
  it('lights the selected part', () => {
    setPartHighlight(machine, 'gearbox')
    expect(meshes('gearbox').some(mesh => !isBlack(mesh.material.emissive))).toBe(true)
  })

  it('restores every material when cleared', () => {
    setPartHighlight(machine, 'gearbox')
    setPartHighlight(machine, null)
    for (const mesh of meshes('gearbox')) expect(isBlack(mesh.material.emissive)).toBe(true)
  })

  it('treats a null anchor id as a no-op', () => {
    expect(() => setPartHighlight(machine, null)).not.toThrow()
  })

  it('does not throw on an unknown id', () => {
    expect(() => setPartHighlight(machine, 'not-a-part')).not.toThrow()
  })

  it('moves the highlight when the selection changes', () => {
    setPartHighlight(machine, 'gearbox')
    expect(() => setPartHighlight(machine, 'generator')).not.toThrow()
    for (const mesh of meshes('gearbox')) expect(isBlack(mesh.material.emissive)).toBe(true)
    setPartHighlight(machine, null)
  })

  it('dims the parts that are not selected', () => {
    const original = meshes('generator')[0].material.color.clone()
    setPartHighlight(machine, 'gearbox')
    expect(meshes('generator')[0].material.color.getHex()).not.toBe(original.getHex())
    setPartHighlight(machine, null)
    expect(meshes('generator')[0].material.color.getHex()).toBe(original.getHex())
  })
})
