import * as THREE from 'three'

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
  const cavityGrey = new THREE.MeshStandardMaterial({
    color: '#3f474f',
    side: THREE.BackSide,
    roughness: 0.95,
  })
  const brass = standard('#c08a2e', { roughness: 0.4, metalness: 0.4 })
  const steel = standard('#6d757d', { roughness: 0.45, metalness: 0.35 })
  const dark = standard('#333b43', { roughness: 0.6, metalness: 0.3 })
  const bladeWhite = standard('#e6e9ec', { roughness: 0.6 })
  const motorBlue = standard('#2f6fa8', { roughness: 0.45 })

  group.add(new THREE.Mesh(new THREE.SphereGeometry(3.05, 32, 22), cavityGrey))

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 36, 24, Math.PI * 0.15, Math.PI * 1.7),
    shellGrey
  )
  shell.rotation.y = Math.PI / 2
  shell.material.side = THREE.DoubleSide
  group.add(shell)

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

    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.0, 5.2, 22), bladeWhite)
    blade.name = 'blade-mesh'
    blade.position.y = 3.5
    pitch.add(blade)
    bladeAnchor.userData.meshes.push(blade)

    arm.add(pitch)

    /* --- motor, gearbox and pinion driving the bearing --- */
    const drive = new THREE.Group()
    drive.position.set(1.62, 1.62, 0)

    const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.95, 18), motorBlue)
    motorBody.rotation.z = Math.PI / 2
    motorBody.position.x = 0.55
    drive.add(motorBody)
    for (let fin = 0; fin < 6; fin++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 6, 18), motorBlue)
      ring.rotation.y = Math.PI / 2
      ring.position.x = 0.25 + fin * 0.13
      drive.add(ring)
    }

    const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.46), dark)
    gearbox.position.x = -0.12
    drive.add(gearbox)

    const pinion = new THREE.Group()
    pinion.position.set(-0.5, 0.33, 0)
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
