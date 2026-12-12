import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { buildMachine } from '../scene/machine.js'
import { setExplode, setXray, EXPLODE_TARGETS } from '../scene/cutaway.js'

const machine = buildMachine()
const gearbox = machine.anchors.get('gearbox')
const base = gearbox.position.clone()

describe('setExplode', () => {
  it('returns everything to base at 0', () => {
    setExplode(machine, 1)
    setExplode(machine, 0)
    expect(gearbox.position.distanceTo(base)).toBeLessThan(1e-6)
  })

  it('separates the drivetrain along the machine axis', () => {
    setExplode(machine, 1)
    expect(gearbox.position.z - base.z).toBeGreaterThan(2)
  })

  it('clamps out-of-range t', () => {
    setExplode(machine, 12)
    const atOne = machine.anchors.get('generator').position.z
    setExplode(machine, 1)
    expect(machine.anchors.get('generator').position.z).toBeCloseTo(atOne, 6)
    setExplode(machine, 0)
  })

  it('moves only the listed targets', () => {
    for (const id of EXPLODE_TARGETS) {
      expect(machine.anchors.get(id).userData.explodeOffset.length()).toBeGreaterThan(0)
    }
  })
})

describe('setXray', () => {
  it('switches shells to double-sided and back', () => {
    setXray(machine, true)
    expect(machine.shells.nacelle.material.side).toBe(THREE.DoubleSide)
    setXray(machine, false)
    expect(machine.shells.nacelle.material.side).toBe(THREE.FrontSide)
  })

  it('sets a clipping plane and clears it', () => {
    setXray(machine, true)
    expect(machine.shells.nacelle.material.clippingPlanes.length).toBe(1)
    setXray(machine, false)
    expect(machine.shells.nacelle.material.clippingPlanes.length).toBe(0)
  })

  it('toggles every tower section too', () => {
    setXray(machine, true)
    for (const section of machine.shells.tower) {
      expect(section.material.clippingPlanes.length).toBe(1)
    }
    setXray(machine, false)
    for (const section of machine.shells.tower) {
      expect(section.material.clippingPlanes.length).toBe(0)
    }
  })

  it('cuts along the camera direction, so a side view opens the side', () => {
    const camera = new THREE.PerspectiveCamera()
    camera.position.set(80, 110, 2)
    setXray(machine, true, camera)
    const normal = machine.shells.nacelle.material.clippingPlanes[0].normal
    expect(normal.x).toBeLessThan(-0.9)
    setXray(machine, false)
  })
})
