import * as THREE from 'three'

const standard = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.15, ...opts })

/**
 * The hub as the reference drawing shows it: a cut-open spinner, three blade
 * roots, and the pitch bearing around each root in a contrasting colour so the
 * bearing reads separately from the hub and the blade.
 */
export function buildHubStage() {
  const group = new THREE.Group()
  group.name = 'hub-stage'
  const anchors = new Map()

  const HUB = new THREE.Vector3(0, 110, 9.6)
  group.position.copy(HUB)

  const shellGrey = standard('#98a1aa', { roughness: 0.55 })
  const cavityGrey = new THREE.MeshStandardMaterial({
    color: '#3f474f',
    side: THREE.BackSide,
    roughness: 0.95,
  })
  const bearingBrass = standard('#c08a2e', { roughness: 0.45, metalness: 0.35 })
  const bearingSteel = standard('#6d757d', { roughness: 0.5, metalness: 0.3 })
  const bladeWhite = standard('#e6e9ec', { roughness: 0.6 })
  const driveBlue = standard('#2f6fa8', { roughness: 0.5 })

  const cavity = new THREE.Mesh(new THREE.SphereGeometry(3.05, 32, 22), cavityGrey)
  group.add(cavity)

  // Open-fronted spinner: three quarters of a sphere, so the camera looks in.
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 36, 24, Math.PI * 0.15, Math.PI * 1.7),
    shellGrey
  )
  shell.rotation.y = Math.PI / 2
  shell.material.side = THREE.DoubleSide
  group.add(shell)

  const roots = []
  const pitchAnchor = new THREE.Group()
  pitchAnchor.name = 'pitch-drive'
  pitchAnchor.userData.anchor = 'pitch-drive'
  const bladeAnchor = new THREE.Group()
  bladeAnchor.name = 'blade'
  bladeAnchor.userData.anchor = 'blade'
  bladeAnchor.userData.meshes = []

  for (let index = 0; index < 3; index++) {
    const arm = new THREE.Group()
    arm.rotation.z = (index / 3) * Math.PI * 2
    arm.userData.baseRotation = arm.rotation.z

    const rootTube = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.1, 26), shellGrey)
    rootTube.position.y = 2.55
    arm.add(rootTube)

    const bearing = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.2, 12, 34), bearingBrass)
    bearing.rotation.x = Math.PI / 2
    bearing.position.y = 2.05
    arm.add(bearing)

    const boltRing = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.08, 8, 34), bearingSteel)
    boltRing.rotation.x = Math.PI / 2
    boltRing.position.y = 2.32
    arm.add(boltRing)

    for (let bolt = 0; bolt < 12; bolt++) {
      const angle = (bolt / 12) * Math.PI * 2
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 6), bearingSteel)
      head.position.set(Math.cos(angle) * 1.28, 2.32, Math.sin(angle) * 1.28)
      arm.add(head)
    }

    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 5.4, 20), bladeWhite)
    blade.name = 'blade-mesh'
    blade.position.y = 6.1
    arm.add(blade)
    bladeAnchor.userData.meshes.push(blade)

    const drive = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.8, 14), driveBlue)
    drive.rotation.z = Math.PI / 2
    drive.position.set(1.45, 1.55, 0)
    arm.add(drive)
    const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 12), bearingSteel)
    pinion.rotation.z = Math.PI / 2
    pinion.position.set(1.05, 1.55, 0)
    arm.add(pinion)

    group.add(arm)
    roots.push(arm)
  }

  pitchAnchor.position.set(1.45, 111.55, 9.6)
  bladeAnchor.position.set(0, 116, 9.6)
  group.add(pitchAnchor, bladeAnchor)
  anchors.set('pitch-drive', pitchAnchor)
  anchors.set('blade', bladeAnchor)

  group.userData.roots = roots

  return { group, anchors, roots }
}
