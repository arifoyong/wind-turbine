import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { createScenery, createSky } from '../scene/scenery.js'

const scenery = createScenery({ seed: 7 })
const radius = tree => Math.hypot(tree.position.x, tree.position.z)

describe('createScenery', () => {
  it('covers the ground with a grass texture', () => {
    expect(scenery.ground.material.map?.isTexture).toBe(true)
    expect(scenery.ground.material.roughness).toBeGreaterThan(0.8)
    expect(scenery.ground.name).toBe('ground')
  })

  it('plants several clusters of trees', () => {
    expect(scenery.clusters.length).toBeGreaterThanOrEqual(5)
    expect(scenery.trees.length).toBeGreaterThanOrEqual(40)
  })

  it('keeps every tree clear of the turbine and crane apron', () => {
    for (const tree of scenery.trees) expect(radius(tree)).toBeGreaterThan(60)
  })

  it('gives every tree a trunk and a canopy', () => {
    for (const tree of scenery.trees) {
      expect(tree.userData.kind).toMatch(/conifer|broadleaf/)
      let meshes = 0
      tree.traverse(child => child.isMesh && meshes++)
      expect(meshes).toBeGreaterThanOrEqual(2)
    }
  })

  it('is deterministic for a given seed', () => {
    const again = createScenery({ seed: 7 })
    expect(again.trees[0].position.x).toBeCloseTo(scenery.trees[0].position.x, 6)
    expect(again.trees.length).toBe(scenery.trees.length)
  })

  it('builds a blue sky dome', () => {
    const sky = createSky()
    expect(sky.material.side).toBe(THREE.BackSide)
    expect(sky.material.map).toBeTruthy()
    expect(sky.material.fog).toBe(false)
  })
})
