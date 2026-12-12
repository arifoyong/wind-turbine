import * as THREE from 'three'

/* Deterministic pseudo-random so the landscape is the same every load. */
const mulberry32 = seed => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const canvasTexture = (width, height, paint) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context) paint(context, width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function grassTexture() {
  return canvasTexture(512, 512, (context, width, height) => {
    context.fillStyle = '#5e7c3d'
    context.fillRect(0, 0, width, height)

    const random = mulberry32(19)
    const patches = ['#516d33', '#6b8a44', '#79984d', '#4c672f', '#87a55a']
    for (let index = 0; index < 520; index++) {
      context.fillStyle = patches[Math.floor(random() * patches.length)]
      context.globalAlpha = 0.28 + random() * 0.34
      const radius = 8 + random() * 46
      context.beginPath()
      context.ellipse(
        random() * width,
        random() * height,
        radius,
        radius * (0.5 + random() * 0.6),
        random() * Math.PI,
        0,
        Math.PI * 2
      )
      context.fill()
    }

    context.globalAlpha = 0.3
    for (let index = 0; index < 2600; index++) {
      context.fillStyle = random() > 0.5 ? '#4f6a31' : '#8dab60'
      context.fillRect(random() * width, random() * height, 2, 2)
    }
    context.globalAlpha = 1
  })
}

export function createSky() {
  const texture = canvasTexture(4, 256, (context, width, height) => {
    const gradient = context.createLinearGradient(0, 0, 0, height)
    gradient.addColorStop(0, '#2f6fb4')
    gradient.addColorStop(0.45, '#6aa5da')
    gradient.addColorStop(0.78, '#b6d6ee')
    gradient.addColorStop(1, '#e2eef9')
    context.fillStyle = gradient
    context.fillRect(0, 0, width, height)
  })

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(420, 32, 20),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false, depthWrite: false })
  )
  sky.name = 'sky'
  sky.renderOrder = -1
  return sky
}

const SHARED = {
  trunk: new THREE.CylinderGeometry(0.42, 0.62, 4.2, 7),
  coniferLow: new THREE.ConeGeometry(2.9, 6.4, 8),
  coniferMid: new THREE.ConeGeometry(2.2, 5.2, 8),
  coniferTop: new THREE.ConeGeometry(1.4, 3.8, 8),
  leafBig: new THREE.IcosahedronGeometry(3.1, 0),
  leafSmall: new THREE.IcosahedronGeometry(2.2, 0),
}

const MATERIALS = {
  trunk: new THREE.MeshStandardMaterial({ color: '#6b4f33', roughness: 0.95, metalness: 0 }),
  conifer: new THREE.MeshStandardMaterial({ color: '#39603a', roughness: 0.9, metalness: 0 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#4d7a3f', roughness: 0.9, metalness: 0 }),
  shadow: new THREE.MeshBasicMaterial({
    color: '#20301a',
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
  }),
}

const makeConifer = ({ scale, spin }) => {
  const tree = new THREE.Group()
  tree.userData.kind = 'conifer'
  tree.rotation.y = spin

  const trunk = new THREE.Mesh(SHARED.trunk, MATERIALS.trunk)
  trunk.position.y = 2.1
  const low = new THREE.Mesh(SHARED.coniferLow, MATERIALS.conifer)
  low.position.y = 5.4
  const mid = new THREE.Mesh(SHARED.coniferMid, MATERIALS.conifer)
  mid.position.y = 8.4
  const top = new THREE.Mesh(SHARED.coniferTop, MATERIALS.conifer)
  top.position.y = 11
  tree.add(trunk, low, mid, top)
  tree.scale.setScalar(scale)
  return tree
}

const makeBroadleaf = ({ scale, spin }) => {
  const tree = new THREE.Group()
  tree.userData.kind = 'broadleaf'
  tree.rotation.y = spin

  const trunk = new THREE.Mesh(SHARED.trunk, MATERIALS.trunk)
  trunk.position.y = 2.1
  trunk.scale.set(1.1, 0.8, 1.1)
  const crown = new THREE.Mesh(SHARED.leafBig, MATERIALS.leaf)
  crown.position.y = 5.4
  const shoulder = new THREE.Mesh(SHARED.leafSmall, MATERIALS.leaf)
  shoulder.position.set(1.5, 4.2, 0.6)
  const other = new THREE.Mesh(SHARED.leafSmall, MATERIALS.leaf)
  other.position.set(-1.2, 4.6, -1)
  tree.add(trunk, crown, shoulder, other)
  tree.scale.setScalar(scale)
  return tree
}

/**
 * Grass ground plus a handful of tree clusters, placed well clear of the
 * turbine footprint and the crane apron so the machine stays the subject.
 */
export function createScenery({ seed = 7 } = {}) {
  const group = new THREE.Group()
  group.name = 'scenery'
  const random = mulberry32(seed)

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(780, 96),
    new THREE.MeshStandardMaterial({ map: grassTexture(), color: '#ffffff', roughness: 0.96, metalness: 0 })
  )
  ground.name = 'ground'
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  group.add(ground)

  const clusters = [
    { angle: 0.35, radius: 128, trees: 10 },
    { angle: 0.95, radius: 104, trees: 6 },
    { angle: 1.15, radius: 196, trees: 14 },
    { angle: 1.95, radius: 142, trees: 9 },
    { angle: 2.7, radius: 232, trees: 16 },
    { angle: 3.5, radius: 158, trees: 11 },
    { angle: 4.25, radius: 208, trees: 13 },
    { angle: 4.6, radius: 112, trees: 7 },
    { angle: 5.1, radius: 134, trees: 8 },
    { angle: 5.9, radius: 248, trees: 15 },
  ]

  const trees = []

  for (const cluster of clusters) {
    const centreX = Math.cos(cluster.angle) * cluster.radius
    const centreZ = Math.sin(cluster.angle) * cluster.radius

    for (let index = 0; index < cluster.trees; index++) {
      const spread = 8 + random() * 26
      const theta = random() * Math.PI * 2
      const distance = Math.sqrt(random()) * spread
      const x = centreX + Math.cos(theta) * distance
      const z = centreZ + Math.sin(theta) * distance
      if (Math.hypot(x, z) < 64) continue

      const scale = 0.95 + random() * 0.95
      const tree =
        random() > 0.42
          ? makeConifer({ scale, spin: random() * Math.PI })
          : makeBroadleaf({ scale, spin: random() * Math.PI })
      tree.position.set(x, 0, z)

      const blob = new THREE.Mesh(new THREE.CircleGeometry(2.6, 12), MATERIALS.shadow)
      blob.rotation.x = -Math.PI / 2
      blob.position.y = 0.04
      tree.add(blob)

      group.add(tree)
      trees.push(tree)
    }
  }

  return { group, ground, clusters, trees }
}
