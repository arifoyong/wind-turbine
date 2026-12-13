import * as THREE from 'three'

/**
 * A tapered, twisted, colour-banded blade lofted from rings of points. The twist
 * is what makes pitch visible: a cylinder would look identical at any angle.
 */
export function bladeGeometry({ length = 63, sections = 20, ring = 16 } = {}) {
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
