import * as THREE from 'three'

const scratch = new THREE.Vector3()

/**
 * Screen position of a world-space anchor. `visible` is false behind the camera or
 * outside the frame, so callers can hide a label without extra maths.
 */
export function projectAnchor(worldPosition, camera, width, height) {
  scratch.copy(worldPosition).project(camera)
  const x = (scratch.x * 0.5 + 0.5) * width
  const y = (-scratch.y * 0.5 + 0.5) * height
  const visible = scratch.z <= 1 && scratch.z >= -1 && x >= 0 && x <= width && y >= 0 && y <= height
  return { x, y, depth: scratch.z, visible }
}
