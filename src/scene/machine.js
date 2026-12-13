import * as THREE from 'three'
import { platform } from '../data/platform.js'
import { LAYERS } from './stages.js'
import { buildControlRoom } from './rooms.js'
import { buildHubStage } from './hub-stage.js'
import { bladeGeometry } from './blade.js'

const standard = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, ...opts })

const makeNacelleSection = ({ radius, floorY, shoulderY, length }) => {
  const shape = new THREE.Shape()
  shape.moveTo(-radius, floorY)
  shape.lineTo(radius, floorY)
  shape.lineTo(radius, shoulderY)
  shape.absarc(0, shoulderY, radius, 0, Math.PI, false)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false })
  geometry.translate(0, 0, -length / 2)
  return geometry
}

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

    // The same kind of cut at the base, opening the bottom 8 m so the control
    // room inside the tower is visible from outside.
    if (index === 0) {
      material.side = THREE.DoubleSide
      material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.7)]
      material.clipShadows = true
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
    makeNacelleSection({ radius: 3.25, floorY: -1.7, shoulderY: 1.0, length: 14.6 }),
    standard('#f1f3f5', { roughness: 0.55 })
  )
  shellMesh.name = 'nacelle-shell'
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
  const pillowBase = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.35, 1.45), machined())
  pillowBase.position.y = -0.88
  const pillowRim = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.16, 1.55), accentBlue())
  pillowRim.position.y = -0.22
  mainBearing.add(bearingHousing, bearingFlange, pillowBase, pillowRim)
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
  for (const pz of [-0.95, 0.95]) {
    for (const px of [-0.95, 0.95]) {
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.42), machined())
      pedestal.position.set(px, -0.95, pz)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.52), machinedDark())
      cap.position.set(px, -0.35, pz)
      gearbox.add(pedestal, cap)
    }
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
  const copperCutout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.95, 24, 1, false, -0.35, 1.55),
    standard('#c87628', { metalness: 0.6, roughness: 0.35 })
  )
  copperCutout.rotation.x = Math.PI / 2
  copperCutout.position.z = 0.65
  const rotorCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 1.1, 20),
    standard('#59626b', { metalness: 0.5, roughness: 0.45 })
  )
  rotorCore.rotation.x = Math.PI / 2
  rotorCore.position.z = 0.65
  generator.add(copperCutout, rotorCore)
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

  const converter = part('converter', -1.85, Y + 0.05, -2.6, [0, 0, -13])
  for (let index = 0; index < 3; index++) {
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.55, 0.85), standard('#d3d8de'))
    cabinet.position.set(0, 0, (index - 1) * 0.92)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.44, 0.76), standard('#e4e8ec'))
    door.position.set(0.35, 0, 0)
    cabinet.add(door)
    for (let slot = 0; slot < 4; slot++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.52), standard('#6d757d'))
      vent.position.set(0.36, 0.45 - slot * 0.17, 0)
      cabinet.add(vent)
    }
    const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.42), accentBlue())
    statusBar.position.set(0.36, -0.32, 0)
    cabinet.add(statusBar)
    converter.add(cabinet)
  }
  yaw.add(converter)

  const cooling = part('cooling', 0.15, Y + 1.0, 1.65)
  const hpuTank = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.44, 0.95), standard('#59626b'))
  hpuTank.position.set(-0.35, -0.1, 0.15)
  const coolerCore = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, 0.95), standard('#3d4854'))
  coolerCore.position.set(-0.35, 0.04, -0.85)
  for (let slat = 0; slat < 6; slat++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.1), standard('#7a848e'))
    fin.position.set(-0.35, 0.23, -1.25 + slat * 0.16)
    cooling.add(fin)
  }
  const hpuMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.52, 16), accentBlue())
  hpuMotor.rotation.x = Math.PI / 2
  hpuMotor.position.set(0.35, 0.18, 0.2)
  const accumulator = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.48, 16), accentBlue())
  accumulator.position.set(0.35, 0.22, -0.38)
  for (let index = 0; index < 2; index++) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 10), standard('#2f363d'))
    pipe.position.set(0.45, -0.35, -0.15 + index * 0.45)
    cooling.add(pipe)
  }
  cooling.add(hpuTank, coolerCore, hpuMotor, accumulator)
  yaw.add(cooling)

  // Seated on the curved rear roof: the base plate is bedded into the shell.
  const anemometer = part('anemometer', 0, Y + 1.36, -4.2)
  const orange = () => new THREE.MeshStandardMaterial({ color: '#d9772b', roughness: 0.45, metalness: 0.25 })
  const orangeDark = () => new THREE.MeshStandardMaterial({ color: '#b45c1c', roughness: 0.5, metalness: 0.25 })
  const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.28, 14), orangeDark())
  mastBase.position.y = -0.06
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 12), orange())
  mast.position.y = 0.78
  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), orange())
  brace.rotation.x = Math.PI / 4
  brace.position.set(0, 0.35, 0.32)
  const cupHub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), orangeDark())
  cupHub.position.y = 1.52
  for (let index = 0; index < 3; index++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), orange())
    arm.position.y = 1.52
    arm.rotation.y = (index / 3) * Math.PI * 2
    arm.position.x = Math.cos((index / 3) * Math.PI * 2) * 0.26
    arm.position.z = -Math.sin((index / 3) * Math.PI * 2) * 0.26
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), orange())
    cup.position.set(
      Math.cos((index / 3) * Math.PI * 2) * 0.5,
      1.52,
      -Math.sin((index / 3) * Math.PI * 2) * 0.5
    )
    anemometer.add(arm, cup)
  }
  const vane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.7), orange())
  vane.position.set(0.28, 1.05, 0)
  anemometer.add(mastBase, mast, brace, cupHub, vane)
  yaw.add(anemometer)

  const yawDrives = part('yaw-drives', 0, Y - 1.55, 0)
  yawDrives.userData.verticalMotor = true
  const ringR = 1.65
  // Recessed yaw bearing ring flush with the flat nacelle floor, as in inside_nacelle.png.
  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(ringR, 0.14, 12, 56),
    standard('#8d959e', { metalness: 0.3, roughness: 0.55 })
  )
  ringOuter.rotation.x = Math.PI / 2
  ringOuter.position.y = -0.04
  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(ringR - 0.24, 0.1, 10, 48),
    standard('#6d757d', { metalness: 0.3, roughness: 0.6 })
  )
  ringInner.rotation.x = Math.PI / 2
  ringInner.position.y = -0.02
  const ringPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(ringR - 0.3, ringR - 0.3, 0.12, 40),
    standard('#59626b')
  )
  ringPlate.position.y = -0.08
  yawDrives.add(ringOuter, ringInner, ringPlate)

  for (let tooth = 0; tooth < 52; tooth++) {
    const angle = (tooth / 52) * Math.PI * 2
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), standard('#4a525a'))
    block.position.set(Math.cos(angle) * (ringR - 0.06), -0.01, Math.sin(angle) * (ringR - 0.06))
    block.rotation.y = -angle
    yawDrives.add(block)
  }
  for (let bolt = 0; bolt < 24; bolt++) {
    const angle = (bolt / 24) * Math.PI * 2
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 6), standard('#4a525a'))
    head.position.set(Math.cos(angle) * (ringR + 0.05), 0.06, Math.sin(angle) * (ringR + 0.05))
    yawDrives.add(head)
  }

  // Two upright blue yaw drives (vertical electric motor on top of planetary gearbox
  // driving a vertical pinion into the ring), matching the reference cutaway.
  const drivePositions = [
    [1.18, 0.35],
    [-1.22, -0.78],
  ]
  for (const [dx, dz] of drivePositions) {
    const drive = new THREE.Group()
    drive.position.set(dx, 0, dz)

    const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 16), standard('#3f474f'))
    pinion.position.set(0, 0.05, 0)
    drive.add(pinion)
    for (let tooth = 0; tooth < 12; tooth++) {
      const angle = (tooth / 12) * Math.PI * 2
      const tMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.05), standard('#2f363d'))
      tMesh.position.set(Math.cos(angle) * 0.22, 0.05, Math.sin(angle) * 0.22)
      tMesh.rotation.y = -angle
      drive.add(tMesh)
    }

    const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.14, 24), machined())
    baseFlange.position.y = 0.2
    const gearStage = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.48, 22), standard('#59626b'))
    gearStage.position.y = 0.5
    const motorCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 22), accentBlue())
    motorCollar.position.y = 0.78
    const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.92, 24), accentBlue())
    motorBody.position.y = 1.28
    const fanCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.39, 0.22, 24), accentBlue())
    fanCowl.position.y = 1.82
    drive.add(baseFlange, gearStage, motorCollar, motorBody, fanCowl)

    for (let fin = 0; fin < 10; fin++) {
      const finAngle = (fin / 10) * Math.PI * 2
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.08), accentBlue())
      rib.position.set(Math.cos(finAngle) * 0.39, 1.28, Math.sin(finAngle) * 0.39)
      rib.rotation.y = -finAngle
      drive.add(rib)
    }

    const terminal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), accentBlue())
    terminal.position.set(0.36, 1.4, 0)
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.54), standard('#3f474f'))
    bracket.position.set(-0.36, 0.48, 0)
    drive.add(terminal, bracket)

    yawDrives.add(drive)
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
  car.position.y = 8.5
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
  controlRoom.group.position.set(0, 1.2, 0.4)
  // Also visible from outside, through the cutaway in the foundation.
  controlRoom.group.traverse(child => child.layers.enable(LAYERS.exterior))
  root.add(controlRoom.group)
  for (const [id, anchor] of controlRoom.anchors) anchors.set(id, anchor)

  // The base stage shows the tower shell, lift, cables and pad around the room.
  for (const node of [cableLoop, serviceLift, tower, pad, collar]) {
    node.traverse(child => child.layers.enable(LAYERS['control-room']))
  }

  const hubStage = buildHubStage()
  setLayer(hubStage.group, LAYERS.nacelle)
  root.add(hubStage.group)
  for (const [id, anchor] of hubStage.anchors) anchors.set(id, anchor)

  // A flat floor with rounded walls curving to the top: a D-shaped cross-section
  // extruded along the nacelle. The base is level, the ceiling arches.
  const roomGeometry = makeNacelleSection({
    radius: 3.05,
    floorY: -1.55,
    shoulderY: 0.95,
    length: 14.0,
  })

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
