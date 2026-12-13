import * as THREE from 'three'

const standard = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.1, ...opts })

/**
 * The room at the tower base: concrete shell, control cabinets and the transformer.
 * It sits inside the foundation pad, so the exterior view never shows it.
 */
export function buildControlRoom() {
  const group = new THREE.Group()
  group.name = 'control-room'
  const anchors = new Map()

  const part = (id, x, y, z) => {
    const node = new THREE.Group()
    node.name = id
    node.position.set(x, y, z)
    node.userData.anchor = id
    anchors.set(id, node)
    group.add(node)
    return node
  }

  const concrete = standard('#6c747c', { roughness: 0.95 })
  // A lit back wall so the room reads as an opening at small scale.
  const backLight = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.0),
    new THREE.MeshBasicMaterial({ color: '#ffe6ad' })
  )
  backLight.position.set(0, 1.5, -2.62)
  group.add(backLight)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, 5.4), standard('#4c545c'))
  floor.position.y = -0.15
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, 5.4), concrete)
  ceiling.position.y = 3.1
  group.add(floor, ceiling)

  // The front wall (+z) is left open: the exterior cutaway looks straight in.
  const walls = [
    [0, 1.5, -2.7, 7.4, 3.0, 0.3],
    [-3.7, 1.5, 0, 0.3, 3.0, 5.4],
    [3.7, 1.5, 0, 0.3, 3.0, 5.4],
  ]
  for (const [x, y, z, w, h, d] of walls) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concrete)
    wall.position.set(x, y, z)
    group.add(wall)
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.1, 1.0), standard('#6d757d'))
  door.position.set(3.55, 1.05, 0.9)
  group.add(door)

  for (const side of [-1, 1]) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 0.4), standard('#6b737a'))
    tray.position.set(0, 2.72, side * 1.6)
    group.add(tray)
  }

  const cabinets = part('control-cabinets', -1.9, 0, -2.15)
  for (let index = 0; index < 3; index++) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.0, 0.7), standard('#c6cbd0'))
    body.position.set(index * 0.95, 1.05, 0)
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.86, 0.04), standard('#d8dde1'))
    doorPanel.position.set(index * 0.95, 1.05, 0.37)
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), standard('#59626b'))
    handle.position.set(index * 0.95 + 0.3, 1.05, 0.4)
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.03), standard('#2f4f6b'))
    screen.position.set(index * 0.95 - 0.12, 1.55, 0.39)
    cabinets.add(body, doorPanel, handle, screen)
  }

  const transformer = part('transformer', 2.2, 0, -2.0)
  const tank = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.1), standard('#6b5a3f'))
  tank.position.y = 1.05
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.2, 1.0), standard('#5b4c35'))
  radiator.position.set(0.88, 1.05, 0)
  for (let index = 0; index < 6; index++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.94), standard('#4f4230'))
    fin.position.set(0.76 + index * 0.06, 1.05, 0)
    transformer.add(fin)
  }
  const bushings = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10), standard('#8d6a3f'))
  bushings.position.set(-0.3, 1.95, 0)
  transformer.add(tank, radiator, bushings)

  // Scaled to sit inside the base of the tower, behind the inspection cut.
  group.scale.set(0.95, 1.45, 0.95)

  return { group, anchors }
}

/** The hollow inside of the tower, so the tower stage has walls to stand in. */
export function buildTowerShell() {
  const group = new THREE.Group()
  group.name = 'tower-shell'
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 2.95, 110, 40, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#9aa2ab',
      side: THREE.BackSide,
      roughness: 0.9,
      metalness: 0.1,
    })
  )
  tube.position.y = 55
  group.add(tube)
  return group
}
