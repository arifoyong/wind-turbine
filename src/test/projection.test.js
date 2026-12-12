import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { projectAnchor } from '../scene/projection.js'

const camera = new THREE.PerspectiveCamera(35, 16 / 9, 1, 800)
camera.position.set(0, 0, 100)
camera.lookAt(0, 0, 0)
camera.updateMatrixWorld()

describe('projectAnchor', () => {
  it('projects the look-at point to the centre of the viewport', () => {
    const point = projectAnchor(new THREE.Vector3(0, 0, 0), camera, 1600, 900)
    expect(point.x).toBeCloseTo(800, 0)
    expect(point.y).toBeCloseTo(450, 0)
    expect(point.visible).toBe(true)
  })

  it('hides points behind the camera', () => {
    expect(projectAnchor(new THREE.Vector3(0, 0, 200), camera, 1600, 900).visible).toBe(false)
  })

  it('hides points outside the frame', () => {
    expect(projectAnchor(new THREE.Vector3(400, 0, 0), camera, 1600, 900).visible).toBe(false)
  })

  it('returns depth in clip space', () => {
    const near = projectAnchor(new THREE.Vector3(0, 0, 50), camera, 1600, 900)
    const far = projectAnchor(new THREE.Vector3(0, 0, -50), camera, 1600, 900)
    expect(far.depth).toBeGreaterThan(near.depth)
  })
})
