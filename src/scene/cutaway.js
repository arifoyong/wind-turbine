import * as THREE from 'three'

/** Anchors whose group carries a non-zero explode offset. */
export const EXPLODE_TARGETS = [
  'nacelle-shell',
  'main-shaft',
  'main-bearing',
  'gearbox',
  'generator',
  'converter',
  'transformer',
  'cable-loop',
  'service-lift',
]

const clamp01 = value => Math.min(1, Math.max(0, value))

/** Restore stored material state for a shell mesh on first touch. */
const remember = material => {
  if (!material.userData._shell) {
    material.userData._shell = {
      side: material.side,
      clippingPlanes: material.clippingPlanes ?? [],
      clipShadows: material.clipShadows,
      transparent: material.transparent,
      opacity: material.opacity,
    }
  }
}

const shellMeshes = machine => [machine.shells.nacelle, ...machine.shells.tower]

/**
 * Pull the drivetrain apart along the machine axis (+z) and lift the nacelle skin,
 * so the layout inside the nacelle can be read.
 */
export function setExplode(machine, t) {
  const amount = clamp01(t)
  for (const group of machine.anchors.values()) {
    const base = group.userData.basePosition
    const offset = group.userData.explodeOffset
    if (!base || !offset) continue
    group.position.copy(base).addScaledVector(offset, amount)
  }
}

/**
 * Turn the nacelle and tower skins into a proper cutaway: back faces only, clipped
 * on the camera side, so you look inside rather than through frosted plastic.
 */
export function setXray(machine, on) {
  for (const mesh of shellMeshes(machine)) {
    const material = mesh.material
    remember(material)

    if (on) {
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), mesh === machine.shells.nacelle ? 5 : 2)
      material.side = THREE.DoubleSide
      material.clippingPlanes = [plane]
      material.clipShadows = true
      material.transparent = true
      material.opacity = 0.38
      material.emissive.set('#ffffff')
      material.emissiveIntensity = 0.18
    } else {
      const original = material.userData._shell
      material.side = original.side
      material.clippingPlanes = original.clippingPlanes
      material.clipShadows = original.clipShadows
      material.transparent = original.transparent
      material.opacity = original.opacity
      material.emissive.set('#000000')
      material.emissiveIntensity = 1
    }

    material.needsUpdate = true
  }
}
