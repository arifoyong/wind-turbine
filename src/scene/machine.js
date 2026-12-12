import * as THREE from 'three'
import { platform } from '../data/platform.js'

const standard = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, ...opts })

const Y = platform.hubHeight
const RADIUS = platform.bladeLength

/** A tapered, twisted, colour-banded blade lofted from rings of points. */
export function bladeGeometry({ length = RADIUS, sections = 20, ring = 16 } = {}) {
  const positions = []
  const colors = []
  const indices = []
  const base = new THREE.Color('#c7ccd2')
  const tip = new THREE.Color('#b3261e')

  for (let s = 0; s < sections; s++) {
    const t = s / (sections - 1)
    const span = 1.6 + t * (length - 1.6)
    const chord = 4.2 * (1 - t * 0.86) + 0.35
    const thickness = 0.3 * (1 - t * 0.55)
    const twist = THREE.MathUtils.degToRad(14 * (1 - t))
    const color = base.clone().lerp(tip, t > 0.9 ? 1 : 0)

    for (let i = 0; i < ring; i++) {
      const angle = (i / ring) * Math.PI * 2
      const x = Math.cos(angle) * chord * 0.5
      const z = Math.sin(angle) * chord * thickness * 0.5 + chord * 0.03 * Math.cos(angle)
      positions.push(
        x * Math.cos(twist) - z * Math.sin(twist),
        span,
        x * Math.sin(twist) + z * Math.cos(twist)
      )
      colors.push(color.r, color.g, color.b)
    }
  }

  for (let s = 0; s < sections - 1; s++) {
    for (let i = 0; i < ring; i++) {
      const a = s * ring + i
      const b = s * ring + ((i + 1) % ring)
      const c = (s + 1) * ring + i
      const d = (s + 1) * ring + ((i + 1) % ring)
      indices.push(a, c, b, b, c, d)
    }
  }

  const centre = positions.length / 3
  positions.push(0, 1.6, 0)
  colors.push(base.r, base.g, base.b)
  for (let i = 0; i < ring; i++) indices.push(centre, (i + 1) % ring, i)
  const tipCentre = positions.length / 3
  positions.push(0, length, 0)
  colors.push(tip.r, tip.g, tip.b)
  const lastRing = (sections - 1) * ring
  for (let i = 0; i < ring; i++) indices.push(tipCentre, lastRing + i, lastRing + ((i + 1) % ring))

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function buildMachine() {
  const root = new THREE.Group()
  root.name = 'machine'

  const anchors = new Map()
  const internals = []

  const part = (id, x, y, z, explode = [0, 0, 0]) => {
    const group = new THREE.Group()
    group.name = id
    group.position.set(x, y, z)
    group.userData.anchor = id
    group.userData.basePosition = group.position.clone()
    group.userData.explodeOffset = new THREE.Vector3(...explode)
    anchors.set(id, group)
    return group
  }

  /* ---- structure ---- */
  const foundation = part('foundation', 0, 0, 0)
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.4, 1.6, 40), standard('#8c8f92'))
  pad.position.y = 0.8
  pad.castShadow = pad.receiveShadow = true
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 1.1, 32), standard('#a4a7aa'))
  collar.position.y = 1.9
  collar.castShadow = true
  foundation.add(pad, collar)
  root.add(foundation)

  const tower = part('tower', 0, Y * 0.5, 0)
  const sections = [
    [0, 40],
    [40, 76],
    [76, Y],
  ]
  const radii = [
    [3.4, 3.0],
    [3.0, 2.65],
    [2.65, 2.3],
  ]
  sections.forEach(([bottom, top], index) => {
    const height = top - bottom
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radii[index][1], radii[index][0], height, 36, 1, false),
      standard('#aeb7c0')
    )
    mesh.name = 'tower-section'
    mesh.position.y = bottom + height / 2 - Y * 0.5
    mesh.castShadow = mesh.receiveShadow = true
    const flange = new THREE.Mesh(
      new THREE.TorusGeometry(radii[index][1] + 0.08, 0.14, 8, 40),
      standard('#a7aeb5')
    )
    flange.rotation.x = Math.PI / 2
    flange.position.y = height / 2
    mesh.add(flange)
    tower.add(mesh)
  })
  root.add(tower)

  /* ---- yawing head ---- */
  const yaw = new THREE.Group()
  yaw.name = 'yaw'
  root.add(yaw)

  const nacelle = part('nacelle-shell', 0, Y, 2, [0, 9, 0])
  const shellMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(2.1, 8, 10, 28).rotateX(Math.PI / 2).scale(1, 1, 0.92),
    standard('#f1f3f5', { roughness: 0.55 })
  )
  shellMesh.name = 'nacelle-shell'
  shellMesh.scale.set(1, 0.92, 1)
  shellMesh.castShadow = true
  nacelle.add(shellMesh)
  yaw.add(nacelle)

  const rotor = new THREE.Group()
  rotor.name = 'rotor'
  rotor.position.set(0, Y, 9.6)
  yaw.add(rotor)

  const hub = part('hub', 0, 0, 0)
  const hubBody = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.9, 28), standard('#e2e6ea'))
  hubBody.rotation.x = Math.PI / 2
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.4, 28), standard('#f4f6f8'))
  spinner.rotation.x = Math.PI / 2
  spinner.position.z = 2.4
  hub.add(hubBody, spinner)
  rotor.add(hub)

  const bladeMeshes = []
  for (let index = 0; index < 3; index++) {
    const bladeGroup = new THREE.Group()
    bladeGroup.name = 'blade'
    bladeGroup.rotation.z = (index / 3) * Math.PI * 2

    const blade = new THREE.Mesh(
      bladeGeometry(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 })
    )
    blade.name = 'blade-mesh'
    blade.castShadow = true
    bladeGroup.add(blade)
    rotor.add(bladeGroup)
    bladeMeshes.push(blade)

    if (index === 0) {
      const marker = new THREE.Object3D()
      marker.name = 'blade'
      marker.position.set(0, 30, 0)
      marker.userData.anchor = 'blade'
      marker.userData.basePosition = marker.position.clone()
      marker.userData.explodeOffset = new THREE.Vector3()
      marker.userData.meshes = bladeMeshes
      bladeGroup.add(marker)
      anchors.set('blade', marker)
    }
  }

  const pitchDrive = part('pitch-drive', 0, Y - 1.9, 8.6)
  const pitchMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 18), standard('#4f6b86'))
  pitchMotor.rotation.x = Math.PI / 2
  const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 16), standard('#26303a'))
  pinion.position.z = 0.65
  pitchDrive.add(pitchMotor, pinion)
  yaw.add(pitchDrive)

  /* ---- drivetrain ---- */
  const mainShaft = part('main-shaft', 0, Y, -0.6, [0, 0, 3])
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 5.4, 24), standard('#9aa2ab'))
  shaft.rotation.x = Math.PI / 2
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 28), standard('#8d959e'))
  flange.rotation.x = Math.PI / 2
  flange.position.z = 2.6
  mainShaft.add(shaft, flange)
  yaw.add(mainShaft)

  const mainBearing = part('main-bearing', 0, Y, -3.4, [0, 0, 5])
  const bearingRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.36, 12, 30), standard('#6f7c88'))
  bearingRing.rotation.x = Math.PI / 2
  const bearingHousing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 1.1), standard('#5c6873'))
  bearingHousing.position.z = -0.2
  mainBearing.add(bearingRing, bearingHousing)
  yaw.add(mainBearing)

  const gearbox = part('gearbox', 0, Y, 1.2, [0, 0, 9])
  const gearboxBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.3, 3.2), standard('#3f6f9b'))
  const rib = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.5, 0.18), standard('#33587a'))
  rib.position.z = 1.2
  const rib2 = rib.clone()
  rib2.position.z = 0.2
  rib2.material = standard('#33587a')
  gearbox.add(gearboxBody, rib, rib2)
  yaw.add(gearbox)

  const generator = part('generator', 0, Y, 5, [0, 0, 15])
  const genBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 3.4, 28),
    standard('#2f7f8f')
  )
  genBody.rotation.x = Math.PI / 2
  for (let index = 0; index < 16; index++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.16), standard('#2a6f7d'))
    fin.position.z = -1.5 + index * 0.2
    genBody.add(fin)
  }
  generator.add(genBody)
  yaw.add(generator)

  const converter = part('converter', 1.25, Y + 0.2, 6.6, [0, 0, 6])
  transformerBox()
  yaw.add(converter)

  function transformerBox() {
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 1.5), standard('#4a5560'))
    converter.add(cabinet)
  }

  const transformer = part('transformer', -1.25, Y - 0.5, 6.2, [0, 0, 7])
  const transBody = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 1.6), standard('#6b5a3f'))
  for (let index = 0; index < 7; index++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 1.5), standard('#5b4c35'))
    fin.position.x = -0.62 + index * 0.2
    transBody.add(fin)
  }
  transformer.add(transBody)
  yaw.add(transformer)

  const cooling = part('cooling', 1.25, Y + 2.5, 1.2)
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 2.6), standard('#3d4854'))
  radiator.rotation.z = 0.08
  cooling.add(radiator)
  yaw.add(cooling)

  const anemometer = part('anemometer', 0, Y + 4.2, -4.4)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 10), standard('#9aa2ab'))
  mast.position.y = 0.8
  const cupHub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), standard('#d9dde1'))
  cupHub.position.y = 1.55
  for (let index = 0; index < 3; index++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), standard('#c3c8cd'))
    arm.position.y = 1.55
    arm.rotation.y = (index / 3) * Math.PI * 2
    arm.position.x = Math.cos((index / 3) * Math.PI * 2) * 0.26
    arm.position.z = -Math.sin((index / 3) * Math.PI * 2) * 0.26
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), standard('#e8ebee'))
    cup.position.set(
      Math.cos((index / 3) * Math.PI * 2) * 0.5,
      1.55,
      -Math.sin((index / 3) * Math.PI * 2) * 0.5
    )
    anemometer.add(arm, cup)
  }
  const vane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.7), standard('#c3c8cd'))
  vane.position.set(0.28, 1.1, 0)
  anemometer.add(mast, cupHub, vane)
  yaw.add(anemometer)

  const yawDrives = part('yaw-drives', 0, Y - 3.4, 0)
  for (const side of [-1, 1]) {
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.4, 16), standard('#4f6b86'))
    motor.rotation.z = Math.PI / 2
    motor.position.x = side * 1.7
    const yawPinion = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 14), standard('#26303a'))
    yawPinion.position.set(side * 2.4, 0.2, 0)
    yawDrives.add(motor, yawPinion)
  }
  const yawRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.28, 10, 40), standard('#7d8894'))
  yawRing.rotation.x = Math.PI / 2
  yawRing.position.y = -0.9
  yawDrives.add(yawRing)
  yaw.add(yawDrives)

  const slipRing = part('slip-ring', 0, Y - 1.6, 0.6)
  const slipBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 18), standard('#c9a227'))
  slipRing.add(slipBody)
  yaw.add(slipRing)

  /* ---- tower internals ---- */
  const cableLoop = part('cable-loop', 0, 55, 0, [0, 0, 8])
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -54, 0),
    new THREE.Vector3(-1.1, -30, 0.4),
    new THREE.Vector3(1.2, -6, -0.3),
    new THREE.Vector3(-0.9, 22, 0.5),
    new THREE.Vector3(0, 52, 0),
  ])
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.14, 8, false), standard('#c4602f'))
  cableLoop.add(cable)
  root.add(cableLoop)

  const serviceLift = part('service-lift', 1.05, 46, 0, [0, 0, 5])
  const car = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 1.1), standard('#3d6b52'))
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 40, 0.08), standard('#6d787f'))
  rail.position.set(-1.1, 0, 0)
  serviceLift.add(car, rail)
  root.add(serviceLift)

  internals.push(
    mainShaft,
    mainBearing,
    gearbox,
    generator,
    converter,
    transformer,
    yawDrives,
    slipRing,
    cableLoop,
    serviceLift
  )

  return {
    root,
    anchors,
    rotor,
    yaw,
    shells: { nacelle: shellMesh, tower: tower.children.filter(child => child.name === 'tower-section') },
    internals,
  }
}
