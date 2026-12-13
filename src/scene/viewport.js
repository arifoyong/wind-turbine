import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createScenery, createSky } from './scenery.js'
import { LAYERS } from './stages.js'

export function createViewport(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.localClippingEnabled = true

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#8fc0e8')
  scene.fog = new THREE.Fog('#cfe2f2', 340, 700)

  const camera = new THREE.PerspectiveCamera(38, 1, 1, 900)
  camera.position.set(214, 118, 214)

  const controls = new OrbitControls(camera, canvas)
  controls.target.set(0, 80, 0)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.minDistance = 20
  controls.maxDistance = 400
  controls.maxPolarAngle = Math.PI * 0.49
  controls.update()

  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.85

  const hemi = new THREE.HemisphereLight('#dcecfb', '#5f7a45', 0.9)
  hemi.layers.enableAll()
  scene.add(hemi)

  const key = new THREE.DirectionalLight('#fffaf0', 2.9)
  key.position.set(80, 170, 120)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.near = 40
  key.shadow.camera.far = 420
  key.shadow.camera.left = -110
  key.shadow.camera.right = 110
  key.shadow.camera.top = 190
  key.shadow.camera.bottom = -20
  key.shadow.bias = -0.0006
  key.layers.enableAll()
  scene.add(key)

  const fill = new THREE.DirectionalLight('#dbe7f2', 0.8)
  fill.position.set(-120, 60, -80)
  fill.layers.enableAll()
  scene.add(fill)

  const sky = createSky()
  scene.add(sky)

  const scenery = createScenery()
  scene.add(scenery.group)

  for (const node of [sky, scenery.group]) {
    node.traverse(child => child.layers.set(LAYERS.exterior))
  }

  camera.layers.set(LAYERS.exterior)
  camera.layers.enable(LAYERS.rotor)

  const frameCallbacks = new Set()
  let frameHandle = 0
  let last = performance.now()
  let running = false

  const frame = now => {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    for (const callback of frameCallbacks) callback(dt)
    controls.update()
    renderer.render(scene, camera)
    if (running) frameHandle = requestAnimationFrame(frame)
  }

  const start = () => {
    if (running) return
    running = true
    last = performance.now()
    frameHandle = requestAnimationFrame(frame)
  }

  const resize = () => {
    const parent = canvas.parentElement
    const width = parent?.clientWidth || canvas.clientWidth || 800
    const height = parent?.clientHeight || canvas.clientHeight || 600
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const onFrame = callback => {
    frameCallbacks.add(callback)
    return () => frameCallbacks.delete(callback)
  }

  const dispose = () => {
    running = false
    cancelAnimationFrame(frameHandle)
    controls.dispose()
    renderer.dispose()
  }

  resize()

  return { scene, camera, renderer, controls, onFrame, start, resize, dispose }
}
