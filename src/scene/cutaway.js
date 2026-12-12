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
      color: material.color.clone(),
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
 * Turn the nacelle and tower skins into a proper cutaway: the near half is clipped
 * away along the camera's own line of sight, so the interior is revealed from
 * whichever side you are standing on.
 */
export function setXray(machine, on, camera) {
  const centres = {
    nacelle: new THREE.Vector3(0, 110, 2),
    towerCentre: new THREE.Vector3(0, 55, 0),
  }

  for (const mesh of shellMeshes(machine)) {
    const material = mesh.material
    remember(material)

    if (on) {
      const isNacelle = mesh === machine.shells.nacelle
      const centre = isNacelle ? centres.nacelle : centres.towerCentre
      const direction = camera
        ? camera.position.clone().sub(centre).setY(0).normalize()
        : new THREE.Vector3(0, 0, 1)
      const normal = direction.clone().negate()
      const plane = new THREE.Plane(normal, direction.dot(centre))

      material.side = THREE.DoubleSide
      material.clippingPlanes = [plane]
      material.clipShadows = true
      material.transparent = true
      material.opacity = 0.92
      material.color.set(isNacelle ? '#454d56' : '#8e979f')
      material.emissive.set('#ffffff')
      material.emissiveIntensity = 0.06
    } else {
      const original = material.userData._shell
      material.color.copy(original.color)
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
