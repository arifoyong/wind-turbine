import * as THREE from 'three'
import { platform } from '../data/platform.js'
import { LAYERS } from './stages.js'
import { buildControlRoom } from './rooms.js'
import { buildHubStage } from './hub-stage.js'
import { bladeGeometry } from './blade.js'

const standard = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, ...opts })

const Y = platform.hubHeight
const RADIUS = platform.bladeLength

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
    const material = standard('#aeb7c0')
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radii[index][1], radii[index][0], height, 36, 1, false),
      material
    )
    mesh.name = 'tower-section'
    mesh.position.y = bottom + height / 2 - Y * 0.5
    mesh.castShadow = mesh.receiveShadow = true

    // A permanent inspection cut in the middle section: the lift and the cable
    // loop live inside, and this window is what makes them visible.
    if (index === 1) {
      material.side = THREE.DoubleSide
      material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 1.1)]
      material.clipShadows = true

      const inner = new THREE.Mesh(
        new THREE.CylinderGeometry(2.55, 2.85, height, 36, 1, true),
        new THREE.MeshStandardMaterial({
          color: '#3f474f',
          side: THREE.BackSide,
          roughness: 0.95,
          metalness: 0.05,
        })
      )
      inner.position.y = bottom + height / 2 - Y * 0.5
      tower.add(inner)
    }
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
    new THREE.CapsuleGeometry(2.1, 10, 10, 28).rotateX(Math.PI / 2).scale(1, 1, 0.92),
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

  /* ---- nacelle frame: bedplate, walkway, handrails ---- */
  const frame = new THREE.Group()
  frame.name = 'nacelle-frame'
  const frameMat = standard('#3f474f', { roughness: 0.85 })
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 13.4), frameMat)
    rail.position.set(side * 0.95, Y - 1.36, 2.3)
    frame.add(rail)
  }
  for (let index = 0; index < 7; index++) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.16, 0.22), frameMat)
    cross.position.set(0, Y - 1.30, -3.4 + index * 2.1)
    frame.add(cross)
  }

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 12.2), standard('#333a41'))
  walkway.position.set(-1.62, Y - 1.60, 2.1)
  frame.add(walkway)
  for (let index = 0; index < 12; index++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.03, 0.07), standard('#59626b'))
    slat.position.set(-1.62, Y - 1.55, -3.6 + index * 1.02)
    frame.add(slat)
  }

  const railMat = standard('#8d959e', { metalness: 0.4, roughness: 0.5 })
  for (let index = 0; index < 5; index++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), railMat)
    post.position.set(-2.06, Y - 1.15, -3.2 + index * 2.7)
    frame.add(post)
  }
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 11.4, 8), railMat)
  topRail.rotation.x = Math.PI / 2
  topRail.position.set(-2.06, Y - 0.72, 2.2)
  frame.add(topRail)

  /* shell ribs, visible through the cutaway */
  for (let index = 0; index < 5; index++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.05, 6, 18, Math.PI), standard('#b9c1c9'))
    rib.rotation.x = Math.PI / 2
    rib.rotation.z = Math.PI
    rib.position.set(0, Y + 0.15, -3.6 + index * 2.9)
    frame.add(rib)
  }
  yaw.add(frame)

  /* ---- drivetrain ---- */
  const machined = () => standard('#c7ccd2', { roughness: 0.62, metalness: 0.2 })
  const machinedDark = () => standard('#a9b0b8', { roughness: 0.66, metalness: 0.2 })
  const accentBlue = () => standard('#2f6fa8', { roughness: 0.5 })

  const mainShaft = part('main-shaft', 0, Y, 6.4, [0, 0, -2.5])
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 4.6, 26), machined())
  shaft.rotation.x = Math.PI / 2
  const shrinkDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.5, 26), machinedDark())
  shrinkDisc.rotation.x = Math.PI / 2
  shrinkDisc.position.z = 1.1
  const shaftFlange = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.22, 28), machinedDark())
  shaftFlange.rotation.x = Math.PI / 2
  shaftFlange.position.z = 1.95
  mainShaft.add(shaft, shrinkDisc, shaftFlange)
  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 6), standard('#6d757d'))
    bolt.rotation.x = Math.PI / 2
    bolt.position.set(Math.cos(angle) * 1.15, Math.sin(angle) * 1.15, 1.95)
    mainShaft.add(bolt)
  }
  yaw.add(mainShaft)

  const mainBearing = part('main-bearing', 0, Y, 3.9, [0, 0, -4])
  const bearingHousing = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 1.15, 26), machined())
  bearingHousing.rotation.x = Math.PI / 2
  const bearingFlange = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.16, 30), machinedDark())
  bearingFlange.rotation.x = Math.PI / 2
  bearingFlange.position.z = 0.55
  mainBearing.add(bearingHousing, bearingFlange)
  for (const side of [-1, 1]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.85, 0.85), standard('#4a525a'))
    bracket.position.set(side * 0.95, -1.0, 0)
    mainBearing.add(bracket)
  }
  for (let index = 0; index < 14; index++) {
    const angle = (index / 14) * Math.PI * 2
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 6), standard('#6d757d'))
    bolt.rotation.x = Math.PI / 2
    bolt.position.set(Math.cos(angle) * 1.4, Math.sin(angle) * 1.4, 0.64)
    mainBearing.add(bolt)
  }
  yaw.add(mainBearing)

  const gearbox = part('gearbox', 0, Y, 1.9, [0, 0, -7])
  const planetStage = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.95, 26), machined())
  planetStage.rotation.x = Math.PI / 2
  planetStage.position.z = 1.35
  const inputFlange = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.18, 26), machinedDark())
  inputFlange.rotation.x = Math.PI / 2
  inputFlange.position.z = 1.86
  const gearboxBody = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.25, 2.55), machined())
  const gearboxNose = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.9, 24), machinedDark())
  gearboxNose.rotation.x = Math.PI / 2
  gearboxNose.position.z = -1.75
  gearbox.add(planetStage, inputFlange, gearboxBody, gearboxNose)
  for (let index = 0; index < 3; index++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.48, 2.38, 0.1), machinedDark())
    rib.position.z = -0.8 + index * 1.1
    gearbox.add(rib)
  }
  const oilPump = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.66), accentBlue())
  oilPump.position.set(0.55, 1.33, -0.4)
  const oilFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12), accentBlue())
  oilFilter.position.set(-0.55, 1.3, -0.4)
  gearbox.add(oilPump, oilFilter)
  for (const side of [-1, 1]) {
    const torqueArm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.5, 12), standard('#59626b'))
    torqueArm.rotation.z = Math.PI / 2
    torqueArm.position.set(side * 1.6, -0.55, 0.2)
    gearbox.add(torqueArm)
  }
  yaw.add(gearbox)

  /* high-speed shaft and brake */
  const highSpeedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 16), machinedDark())
  highSpeedShaft.rotation.x = Math.PI / 2
  highSpeedShaft.position.set(0, Y, 0.15)
  yaw.add(highSpeedShaft)

  const brake = part('rotor-brake', 0, Y, 0.15)
  brake.name = 'rotor-brake'
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.08, 30), standard('#b9551f', { metalness: 0.45, roughness: 0.45 }))
  disc.rotation.x = Math.PI / 2
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.3), standard('#4a525a'))
  caliper.position.y = 0.72
  const caliperMount = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.2), standard('#59626b'))
  caliperMount.position.set(0, 1.02, 0)
  brake.add(disc, caliper, caliperMount)
  brake.position.set(0, Y, 0.15)
  yaw.add(brake)

  const generator = part('generator', 0, Y, -2.4, [0, 0, -12])
  const genBody = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 2.7, 30), machined())
  genBody.rotation.x = Math.PI / 2
  generator.add(genBody)
  for (let index = 0; index < 9; index++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.035, 6, 26), machinedDark())
    ring.rotation.x = 0
    ring.position.z = -1.1 + index * 0.27
    generator.add(ring)
  }
  for (const end of [-1, 1]) {
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.3, 28), machinedDark())
    bell.rotation.x = Math.PI / 2
    bell.position.z = end * 1.5
    generator.add(bell)
  }
  const terminalBox = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.8), standard('#59626b'))
  terminalBox.position.set(0.2, 1.22, 0)
  generator.add(terminalBox)
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 1.9), standard('#4a525a'))
    foot.position.set(side * 0.85, -1.05, 0)
    generator.add(foot)
  }
  yaw.add(generator)

  const converter = part('converter', 1.12, Y + 0.3, -4.2, [0, 0, -13])
  for (let index = 0; index < 2; index++) {
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.75, 0.9), standard('#b9c0c7'))
    cabinet.position.set(0, 0, index * 1.0)
    for (let slot = 0; slot < 5; slot++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.03, 0.06), standard('#8d959e'))
      vent.position.set(0, 0.55 - slot * 0.22, 0.46)
      cabinet.add(vent)
    }
    converter.add(cabinet)
  }
  yaw.add(converter)

  const cooling = part('cooling', 0.95, Y + 2.42, -1.4)
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.26, 2.4), standard('#3d4854'))
  radiator.rotation.z = 0.08
  cooling.add(radiator)
  for (let index = 0; index < 2; index++) {
    const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 10), standard('#2f363d'))
    hose.rotation.x = Math.PI / 2
    hose.position.set(-0.4 + index * 0.55, -0.2, -0.3)
    cooling.add(hose)
  }
  yaw.add(cooling)

  const anemometer = part('anemometer', 0, Y + 1.72, -4.2)
  const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.1, 14), standard('#8d959e'))
  mastBase.position.y = 0.05
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 12), standard('#9aa2ab'))
  mast.position.y = 0.78
  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), standard('#9aa2ab'))
  brace.rotation.x = Math.PI / 4
  brace.position.set(0, 0.35, 0.32)
  const cupHub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), standard('#d9dde1'))
  cupHub.position.y = 1.52
  for (let index = 0; index < 3; index++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), standard('#c3c8cd'))
    arm.position.y = 1.52
    arm.rotation.y = (index / 3) * Math.PI * 2
    arm.position.x = Math.cos((index / 3) * Math.PI * 2) * 0.26
    arm.position.z = -Math.sin((index / 3) * Math.PI * 2) * 0.26
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), standard('#e8ebee'))
    cup.position.set(
      Math.cos((index / 3) * Math.PI * 2) * 0.5,
      1.52,
      -Math.sin((index / 3) * Math.PI * 2) * 0.5
    )
    anemometer.add(arm, cup)
  }
  const vane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.7), standard('#c3c8cd'))
  vane.position.set(0.28, 1.05, 0)
  anemometer.add(mastBase, mast, brace, cupHub, vane)
  yaw.add(anemometer)

  const yawDrives = part('yaw-drives', 0, Y - 1.7, 0)
  const ringR = 2.3
  // A cylinder's default axis is Y, so no rotation is needed for a flat ring.
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(ringR, ringR, 0.26, 48), standard('#8d959e'))
  yawDrives.add(ring)
  for (let tooth = 0; tooth < 60; tooth++) {
    const angle = (tooth / 60) * Math.PI * 2
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.08), standard('#6d757d'))
    block.position.set(Math.cos(angle) * (ringR + 0.06), 0, Math.sin(angle) * (ringR + 0.06))
    block.rotation.y = -angle
    yawDrives.add(block)
  }
  for (const side of [-1, 1]) {
    // The pinion is a vertical gear standing on the ring, axis along Y.
    const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 16), standard('#3f474f'))
    pinion.position.set(side * (ringR + 0.24), 0.25, 0)
    for (let tooth = 0; tooth < 12; tooth++) {
      const angle = (tooth / 12) * Math.PI * 2
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.08), standard('#3f474f'))
      block.position.set(
        side * (ringR + 0.24) + Math.cos(angle) * 0.26,
        0.25,
        Math.sin(angle) * 0.26
      )
      block.rotation.y = -angle
      yawDrives.add(block)
    }
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.0, 18), standard('#2f6fa8'))
    motor.rotation.z = Math.PI / 2
    motor.position.set(side * (ringR + 0.9), 0.25, 0)
    for (let fin = 0; fin < 4; fin++) {
      const finRing = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 18), standard('#2f6fa8'))
      finRing.rotation.z = Math.PI / 2
      finRing.position.set(side * (ringR + 0.62 + fin * 0.16), 0.25, 0)
      yawDrives.add(finRing)
    }
    const terminal = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.28), standard('#2f6fa8'))
    terminal.position.set(side * (ringR + 0.9), 0.6, 0)
    yawDrives.add(pinion, motor, terminal)
  }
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
    yawDrives,
    slipRing,
    cableLoop,
    serviceLift
  )

  /* ---- stage assignment ---- */
  const setLayer = (object, layer) => object.traverse(child => child.layers.set(layer))

  setLayer(foundation, LAYERS.exterior)
  setLayer(tower, LAYERS.exterior)
  setLayer(nacelle, LAYERS.exterior)
  setLayer(anemometer, LAYERS.exterior)
  setLayer(rotor, LAYERS.rotor)
  rotor.attach(pitchDrive)
  setLayer(pitchDrive, LAYERS.rotor)

  setLayer(frame, LAYERS.nacelle)
  for (const node of [
    mainShaft,
    mainBearing,
    gearbox,
    highSpeedShaft,
    brake,
    generator,
    converter,
    cooling,
    yawDrives,
    slipRing,
  ]) {
    setLayer(node, LAYERS.nacelle)
  }

  setLayer(cableLoop, LAYERS.exterior)
  setLayer(serviceLift, LAYERS.exterior)

  const controlRoom = buildControlRoom()
  setLayer(controlRoom.group, LAYERS['control-room'])
  root.add(controlRoom.group)
  for (const [id, anchor] of controlRoom.anchors) anchors.set(id, anchor)

  const hubStage = buildHubStage()
  setLayer(hubStage.group, LAYERS.nacelle)
  root.add(hubStage.group)
  for (const [id, anchor] of hubStage.anchors) anchors.set(id, anchor)

  // A flat floor with rounded walls curving to the top: a D-shaped cross-section
  // extruded along the nacelle. The base is level, the ceiling arches.
  const roomProfile = new THREE.Shape()
  const roomR = 3.4
  const floorY = -1.7
  roomProfile.moveTo(-roomR, floorY)
  roomProfile.lineTo(roomR, floorY)
  roomProfile.absarc(0, floorY, roomR, 0, Math.PI, false)

  const roomGeometry = new THREE.ExtrudeGeometry(roomProfile, {
    depth: 14.4,
    bevelEnabled: false,
  })
  roomGeometry.translate(0, 0, -7.2)

  const nacelleInterior = new THREE.Mesh(
    roomGeometry,
    new THREE.MeshStandardMaterial({
      color: '#4d555e',
      side: THREE.BackSide,
      roughness: 0.9,
      metalness: 0.05,
    })
  )
  nacelleInterior.position.set(0, Y, 2)
  nacelleInterior.layers.set(LAYERS.nacelle)
  root.add(nacelleInterior)

  const nacelleFloor = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.2, 14.0),
    standard('#3a424a', { roughness: 0.95 })
  )
  nacelleFloor.position.set(0, Y - 1.7, 2)
  nacelleFloor.layers.set(LAYERS.nacelle)
  root.add(nacelleFloor)

  return {
    root,
    anchors,
    rotor,
    yaw,
    shells: { nacelle: shellMesh, tower: tower.children.filter(child => child.name === 'tower-section') },
    internals,
    details: { frame, brake, highSpeedShaft },
    hubPitch: hubStage.moving,
  }
}
