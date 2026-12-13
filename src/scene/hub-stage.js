import * as THREE from 'three'
import { bladeGeometry } from './blade.js'

const standard = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.15, ...opts })

const ringOf = (count, radius, build) => {
  const ring = new THREE.Group()
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2
    const node = build(index, angle)
    node.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    node.rotation.y = -angle
    ring.add(node)
  }
  return ring
}

/**
 * The hub as the reference drawing shows it: a cut-open spinner with three blade
 * roots. The pitch bearing is the star — a fixed toothed outer ring, a brass
 * inner ring on balls, and a motor-and-pinion drive that turns the blade inside
 * it. Only the inner ring and the blade rotate; the hub stays still.
 */
export function buildHubStage() {
  const group = new THREE.Group()
  group.name = 'hub-stage'
  const anchors = new Map()
  group.position.set(0, 110, 9.6)

  const shellGrey = standard('#98a1aa', { roughness: 0.55 })
  const brass = standard('#c08a2e', { roughness: 0.4, metalness: 0.4 })
  const steel = standard('#6d757d', { roughness: 0.45, metalness: 0.35 })
  const dark = standard('#333b43', { roughness: 0.6, metalness: 0.3 })
  const bladeWhite = standard('#e6e9ec', { roughness: 0.6 })
  const motorBlue = standard('#2f6fa8', { roughness: 0.45 })

  // A translucent dome rather than a sphere: the gear train stays visible
  // through it, and it reads as a nacelle cover instead of a ball.
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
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

  const hubBase = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.3, 0.75, 40), shellGrey)
  hubBase.position.y = -0.38
  group.add(hubBase)

  const flange = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.12, 10, 48), steel)
  flange.rotation.x = Math.PI / 2
  flange.position.y = -0.05
  group.add(flange)

  const pitchAnchor = new THREE.Group()
  pitchAnchor.name = 'pitch-drive'
  pitchAnchor.userData.anchor = 'pitch-drive'
  const bladeAnchor = new THREE.Group()
  bladeAnchor.name = 'blade'
  bladeAnchor.userData.anchor = 'blade'
  bladeAnchor.userData.meshes = []

  const moving = []

  for (let index = 0; index < 3; index++) {
    const arm = new THREE.Group()
    arm.rotation.z = (index / 3) * Math.PI * 2
    arm.userData.baseRotation = arm.rotation.z

    /* --- fixed bearing: toothed outer ring, bolted to the hub --- */
    const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.3, 44), steel)
    outerRing.position.y = 1.95
    arm.add(outerRing)

    const teeth = ringOf(44, 1.42, () => {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.16), dark)
      tooth.position.y = 0
      return tooth
    })
    teeth.position.y = 1.95
    arm.add(teeth)

    const bolts = ringOf(12, 1.2, () => {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 6), steel)
      head.position.y = 0.16
      return head
    })
    bolts.position.y = 1.95
    arm.add(bolts)

    /* --- rotating part: inner ring on balls, root tube and blade --- */
    const pitch = new THREE.Group()
    pitch.position.y = 1.95

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 12, 40), brass)
    innerRing.rotation.x = Math.PI / 2
    pitch.add(innerRing)

    const race = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.07, 10, 40), steel)
    race.rotation.x = Math.PI / 2
    pitch.add(race)

    pitch.add(
      ringOf(16, 1.17, () => {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), dark)
        ball.position.y = 0
        return ball
      })
    )

    const rootTube = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.02, 0.95, 26), shellGrey)
    rootTube.position.y = 0.55
    pitch.add(rootTube)

    const blade = new THREE.Mesh(
      bladeGeometry({ length: 14, sections: 14 }),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 })
    )
    blade.name = 'blade-mesh'
    blade.position.y = -0.55
    pitch.add(blade)
    bladeAnchor.userData.meshes.push(blade)

    arm.add(pitch)

    /* --- motor, gearbox and pinion driving the bearing --- */
    const drive = new THREE.Group()
    drive.position.set(1.72, 1.62, 0)

    // Electric motor after the reference photo: finned blue body, terminal box,
    // end shield with bolts, fan cowl and a keyed shaft driving the pinion.
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.0, 20), motorBlue)
    body.rotation.z = Math.PI / 2
    body.position.x = 0.5
    drive.add(body)
    for (let fin = 0; fin < 11; fin++) {
      const finRing = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 20), motorBlue)
      finRing.rotation.z = Math.PI / 2
      finRing.position.x = 0.08 + fin * 0.085
      drive.add(finRing)
    }

    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.22, 20), motorBlue)
    cowl.rotation.z = Math.PI / 2
    cowl.position.x = 1.05
    drive.add(cowl)

    const endShield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 20), motorBlue)
    endShield.rotation.z = Math.PI / 2
    endShield.position.x = -0.06
    drive.add(endShield)
    for (let bolt = 0; bolt < 4; bolt++) {
      const angle = (bolt / 4) * Math.PI * 2 + Math.PI / 4
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 6), steel)
      head.rotation.z = Math.PI / 2
      head.position.set(-0.14, Math.sin(angle) * 0.22, Math.cos(angle) * 0.22)
      drive.add(head)
    }

    const terminal = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.3), motorBlue)
    terminal.position.set(0.5, 0.32, 0)
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10), steel)
    conduit.position.set(0.66, 0.42, 0.02)
    drive.add(terminal, conduit)

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12), steel)
    shaft.rotation.z = Math.PI / 2
    shaft.position.x = -0.3
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.05), dark)
    key.position.set(-0.3, 0.08, 0)
    drive.add(shaft, key)

    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.18), motorBlue)
      foot.position.set(0.5, -0.33, side * 0.22)
      drive.add(foot)
    }

    const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.44), dark)
    gearbox.position.x = -0.5
    drive.add(gearbox)

    const pinion = new THREE.Group()
    pinion.position.set(-0.72, 0.28, 0)
    const pinionBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 18), steel)
    pinionBody.rotation.z = Math.PI / 2
    pinion.add(pinionBody)
    pinion.add(
      ringOf(14, 0.24, () => {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.07), dark)
        return tooth
      })
    )
    pinion.children[pinion.children.length - 1].rotation.z = Math.PI / 2
    drive.add(pinion)

    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.3), steel)
    bracket.position.set(-0.2, -0.35, 0)
    drive.add(bracket)

    arm.add(drive)

    group.add(arm)
    moving.push({ pitch, pinion })
  }

  pitchAnchor.position.set(1.62, 111.62, 9.6)
  bladeAnchor.position.set(0, 116, 9.6)
  group.add(pitchAnchor, bladeAnchor)
  anchors.set('pitch-drive', pitchAnchor)
  anchors.set('blade', bladeAnchor)

  group.userData.pitch = moving

  return { group, anchors, moving }
}
