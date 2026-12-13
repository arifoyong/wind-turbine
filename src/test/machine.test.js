import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { buildMachine } from '../scene/machine.js'
import { ANCHORS } from '../data/anchors.js'

const machine = buildMachine()

describe('buildMachine', () => {
  it('exposes every anchor for every scene', () => {
    for (const [scene, ids] of Object.entries(ANCHORS)) {
      for (const id of ids) expect(machine.anchors.has(id), `${scene}:${id}`).toBe(true)
    }
  })

  it('puts every anchor under the root', () => {
    for (const ids of Object.values(ANCHORS)) {
      for (const id of ids) {
        expect(machine.root.getObjectById(machine.anchors.get(id).id)).toBeTruthy()
      }
    }
  })

  it('builds a rotor with three blades of non-trivial geometry', () => {
    const blades = machine.rotor.children.filter(child => child.name === 'blade')
    expect(blades).toHaveLength(3)
    const position = blades[0].children[0].geometry.attributes.position
    expect(position.count).toBeGreaterThan(300)
  })

  it('places the tower anchor near mid height', () => {
    expect(machine.anchors.get('tower').position.y).toBeGreaterThan(40)
  })

  it('keeps the hub above the tower top', () => {
    const hub = machine.anchors.get('hub').getWorldPosition(new THREE.Vector3())
    expect(hub.y).toBeGreaterThan(105)
  })

  it('clones materials per part so highlight cannot bleed', () => {
    const gearboxMesh = machine.anchors.get('gearbox').children[0]
    const generatorMesh = machine.anchors.get('generator').children[0]
    expect(gearboxMesh.material.uuid).not.toBe(generatorMesh.material.uuid)
  })

  it('gives the nacelle interior a bedplate, walkway and brake', () => {
    const names = []
    machine.details.frame.traverse(child => child.name && names.push(child.name))
    expect(machine.details.frame.children.length).toBeGreaterThan(20)
    expect(machine.details.brake.name).toBe('rotor-brake')
    expect(machine.details.brake.children.length).toBeGreaterThanOrEqual(3)
    expect(names).toContain('nacelle-frame')
  })

  it('orders the drivetrain shaft, gearbox, generator away from the hub', () => {
    const worldZ = id => machine.anchors.get(id).getWorldPosition(new THREE.Vector3()).z
    expect(worldZ('main-shaft')).toBeGreaterThan(worldZ('gearbox'))
    expect(worldZ('gearbox')).toBeGreaterThan(worldZ('generator'))
    expect(worldZ('main-shaft')).toBeLessThan(worldZ('hub'))
  })

  it('mounts the anemometer on the nacelle roof rather than in the air', () => {
    const mast = machine.anchors.get('anemometer')
    expect(mast.position.y).toBeGreaterThan(113.8)
    expect(mast.children.length).toBeGreaterThanOrEqual(5)
  })

  it('seats the anemometer into the curved nacelle roof', () => {
    const mast = machine.anchors.get('anemometer')
    const plate = mast.children.find(
      child => child.geometry?.type === 'CylinderGeometry' && child.position.y < 0
    )
    const plateBottom = mast.position.y + plate.position.y - plate.geometry.parameters.height / 2
    // D-section shell top is 110 + shoulder (1.0) + roof radius (3.25).
    const roof = 114.25
    expect(roof - plateBottom).toBeGreaterThanOrEqual(0)
    expect(roof - plateBottom).toBeLessThan(0.25)
    const instrumentTop = mast.position.y + 1.52 + 0.09
    expect(instrumentTop).toBeGreaterThan(roof + 1)
  })

  it('uses a long nacelle with a flat base and rounded roof', () => {
    const shell = machine.anchors.get('nacelle-shell').children[0]
    const bounds = new THREE.Box3().setFromObject(shell)
    const size = bounds.getSize(new THREE.Vector3())
    expect(shell.geometry.type).not.toBe('CapsuleGeometry')
    expect(size.z).toBeGreaterThan(size.x * 1.8)
    expect(bounds.min.y).toBeCloseTo(-1.7, 1)
    expect(size.y).toBeGreaterThan(5)
  })

  it('builds a ribbed generator body', () => {
    const generator = machine.anchors.get('generator')
    expect(generator.children.length).toBeGreaterThanOrEqual(12)
  })

  it('keeps hydraulics & cooling and yaw drives inside the nacelle room envelope', () => {
    const cooling = machine.anchors.get('cooling')
    const coolingBox = new THREE.Box3().setFromObject(cooling)
    expect(coolingBox.max.y - 110).toBeLessThan(1.55)
    expect(coolingBox.min.y - 110).toBeGreaterThan(-1.7)
    expect(coolingBox.max.x).toBeLessThan(3.2)
    expect(coolingBox.min.x).toBeGreaterThan(-3.2)

    const yawDrives = machine.anchors.get('yaw-drives')
    const yawBox = new THREE.Box3().setFromObject(yawDrives)
    expect(yawBox.max.x).toBeLessThan(3.2)
    expect(yawBox.min.x).toBeGreaterThan(-3.2)
    expect(yawBox.max.y - 110).toBeLessThan(1.0)
    expect(yawBox.min.y - 110).toBeGreaterThan(-2.1)
    expect(yawDrives.userData.verticalMotor).toBe(true)
  })
})
