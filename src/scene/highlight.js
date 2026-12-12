const HIGHLIGHT = '#f5c400'
const DIM = 0.78

const meshesOf = group => {
  if (group.userData?.meshes) return group.userData.meshes
  const meshes = []
  group.traverse(child => {
    if (child.isMesh && child.material) meshes.push(child)
  })
  return meshes
}

const remember = material => {
  if (!material.userData._base) {
    material.userData._base = {
      color: material.color.clone(),
      emissive: material.emissive ? material.emissive.clone() : null,
    }
  }
  return material.userData._base
}

/**
 * Mark one anchored part as selected. Every other anchored part dims slightly so the
 * selection reads at whole-machine zoom. `null` restores everything.
 */
export function setPartHighlight(machine, id) {
  for (const [anchorId, group] of machine.anchors) {
    const selected = id != null && anchorId === id
    const dimmed = id != null && !selected

    for (const mesh of meshesOf(group)) {
      const material = mesh.material
      const base = remember(material)

      if (material.emissive && base.emissive) {
        material.emissive.copy(selected ? new material.emissive.constructor(HIGHLIGHT) : base.emissive)
        material.emissiveIntensity = selected ? 0.55 : 1
      }
      material.color.copy(base.color)
      if (dimmed) material.color.multiplyScalar(DIM)
    }
  }
}
