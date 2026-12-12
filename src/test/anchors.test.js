import { describe, it, expect } from 'vitest'
import { buildMachine } from '../scene/machine.js'
import { setPartHighlight } from '../scene/highlight.js'
import { setExplode } from '../scene/cutaway.js'

const machine = buildMachine()
const bladeMeshes = machine.anchors.get('blade').userData.meshes
const hubMeshes = []
machine.anchors.get('hub').traverse(child => child.isMesh && hubMeshes.push(child))

const lit = mesh => mesh.material.emissive.r + mesh.material.emissive.g + mesh.material.emissive.b > 0.001

describe('blade and hub anchoring', () => {
  it('gives the blade anchor the three real blade meshes', () => {
    expect(bladeMeshes).toHaveLength(3)
    expect(bladeMeshes.every(mesh => mesh.name === 'blade-mesh')).toBe(true)
  })

  it('keeps the blades out of the hub group', () => {
    expect(hubMeshes.length).toBeGreaterThan(0)
    expect(hubMeshes.some(mesh => mesh.name === 'blade-mesh')).toBe(false)
  })

  it('highlights the blades when Blades is selected', () => {
    setPartHighlight(machine, 'blade')
    expect(bladeMeshes.some(lit)).toBe(true)
    setPartHighlight(machine, null)
  })

  it('does not light the blades when the Hub is selected', () => {
    setPartHighlight(machine, 'hub')
    expect(bladeMeshes.some(lit)).toBe(false)
    setPartHighlight(machine, null)
  })
})

describe('explode covers tower internals', () => {
  it('moves the cable loop and service lift', () => {
    const cable = machine.anchors.get('cable-loop')
    const lift = machine.anchors.get('service-lift')
    const before = [cable.position.z, lift.position.z]
    setExplode(machine, 1)
    expect(cable.position.z).toBeGreaterThan(before[0])
    expect(lift.position.z).toBeGreaterThan(before[1])
    setExplode(machine, 0)
  })
})
