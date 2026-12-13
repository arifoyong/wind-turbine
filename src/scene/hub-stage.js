import * as THREE from 'three'
import { bladeGeometry } from './blade.js'

const standard = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.15, ...opts })

/** A ring of items placed on a circle in the XZ plane, each facing outward. */
const ringOf = (count, radius, build) => {
  const ring = new THREE.Group()
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2
    const node = build(index, angle)
    node.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    node.rotation.y = -angle + Math.PI
    ring.add(node)
  }
  return ring
}

/** A spur gear whose axis runs along Y: a disc plus radially-pointing teeth. */
const spurGear = (radius, teeth, thickness, material) => {
  const gear = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.06, radius - 0.06, thickness, 24), material)
  gear.add(body)
  for (let index = 0; index < teeth; index++) {
    const angle = (index / teeth) * Math.PI * 2
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.08, thickness, 0.1), material)
    tooth.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    tooth.rotation.y = -angle
    gear.add(tooth)
  }
  return gear
}

export function buildHubStage() {
  const group = new THREE.Group()
  group.name = 'hub-stage'
  const anchors = new Map()
  group.position.set(0, 110, 9.6)

  const shellGrey = standard('#98a1aa', { roughness: 0.55 })
  const brass = standard('#c08a2e', { roughness: 0.4, metalness: 0.4 })
  const steel = standard('#6d757d', { roughness: 0.45, metalness: 0.35 })
  const dark = standard('#333b43', { roughness: 0.6, metalness: 0.3 })
  const motorBlue = standard('#2f6fa8', { roughness: 0.45 })

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: '#b9c8d4',
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  )
  group.add(dome)

  const flange = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.12, 10, 48), steel)
  group.add(flange)

  const pitchAnchor = new THREE.Group()
  pitchAnchor.name = 'pitch-drive'
  pitchAnchor.userData.anchor = 'pitch-drive'
  const bladeAnchor = new THREE.Group()
  bladeAnchor.name = 'blade'
  bladeAnchor.userData.anchor = 'blade'
  bladeAnchor.userData.meshes = []

  const moving = []

  const BEARING_R = 0.95
  const GEAR_R = 1.06
  const PINION_R = 0.22

  for (let index = 0; index < 3; index++) {
    const arm = new THREE.Group()
    arm.rotation.z = (index / 3) * Math.PI * 2

    /* fixed outer ring, bolted to the hub */
    const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(BEARING_R, BEARING_R, 0.22, 36), steel)
    outerRing.position.y = 1.95
    arm.add(outerRing)

    const gearRim = spurGear(GEAR_R, 40, 0.2, steel)
    gearRim.position.y = 1.95
    arm.add(gearRim)

    const bolts = ringOf(10, BEARING_R - 0.14, () => {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 6), steel)
      head.position.y = 0.12
      return head
    })
    bolts.position.y = 1.95
    arm.add(bolts)

    /* rotating inner ring on balls, root tube and blade */
    const pitch = new THREE.Group()
    pitch.position.y = 1.95

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 12, 32), brass)
    innerRing.rotation.x = Math.PI / 2
    pitch.add(innerRing)

    pitch.add(
      ringOf(14, 0.8, () => {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), dark)
        return ball
      })
    )

    const rootTube = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.64, 0.7, 22), shellGrey)
    rootTube.position.y = 0.55
    pitch.add(rootTube)

    const blade = new THREE.Mesh(
      bladeGeometry(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 })
    )
    blade.name = 'blade-mesh'
    blade.position.y = -0.55
    pitch.add(blade)
    bladeAnchor.userData.meshes.push(blade)

    arm.add(pitch)

    /* the drive: motor, gearbox and a pinion meshing with the gear rim.
       The pinion sits just outside the rim, tangent to it, on the +x side. */
    const drive = new THREE.Group()
    const pinion = spurGear(PINION_R, 14, 0.2, steel)
    pinion.rotation.x = Math.PI / 2 // axis now along X, so its teeth face the rim
    pinion.position.set(GEAR_R + PINION_R, 1.95, 0)
    drive.add(pinion)

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.85, 18), motorBlue)
    motor.rotation.z = Math.PI / 2
    motor.position.set(GEAR_R + PINION_R + 0.5, 1.95, 0)
    drive.add(motor)
    for (let fin = 0; fin < 5; fin++) {
      const finRing = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 18), motorBlue)
      finRing.rotation.z = Math.PI / 2
      finRing.position.set(GEAR_R + PINION_R + 0.3 + fin * 0.11, 1.95, 0)
      drive.add(finRing)
    }
    const terminal = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.26), motorBlue)
    terminal.position.set(GEAR_R + PINION_R + 0.5, 2.25, 0)
    drive.add(terminal)

    arm.add(drive)

    group.add(arm)
    moving.push({ pitch, pinion })
  }

  pitchAnchor.position.set(0, 1.95, 0)
  bladeAnchor.position.set(0, 6, 0)
  group.add(pitchAnchor, bladeAnchor)
  anchors.set('pitch-drive', pitchAnchor)
  anchors.set('blade', bladeAnchor)

  group.userData.pitch = moving

  return { group, anchors, moving }
}
