export const LAYERS = Object.freeze({
  exterior: 1,
  nacelle: 2,
  tower: 3,
  hub: 4,
  'control-room': 5,
  rotor: 6,
})

const pose = (position, target) => ({ position, target })

export const STAGES = Object.freeze({
  exterior: {
    id: 'exterior',
    label: 'Machine',
    parent: null,
    layers: [LAYERS.exterior, LAYERS.rotor],
    camera: pose([214, 112, 214], [0, 72, 0]),
    parts: ['foundation', 'tower-sections', 'nacelle-cover', 'hub', 'anemometry'],
    hint: 'Pick an assembly to go inside',
  },
  nacelle: {
    id: 'nacelle',
    label: 'Nacelle',
    parent: 'exterior',
    layers: [LAYERS.nacelle],
    camera: pose([2.2, 111.3, 6.4], [0, 109.9, -1.8]),
    parts: [
      'main-shaft',
      'main-bearing',
      'gearbox',
      'rotor-brake',
      'generator',
      'converter',
      'yaw-system',
      'slip-ring',
      'hydraulics-cooling',
    ],
    hint: 'Drivetrain, shaft turning at wind speed',
  },
  'control-room': {
    id: 'control-room',
    label: 'Control room',
    parent: 'exterior',
    layers: [LAYERS['control-room']],
    camera: pose([3.3, 2.2, 3.6], [0, 1.1, -1.4]),
    parts: ['control-cabinets', 'transformer'],
    hint: 'Controller, transformer and the power electronics story',
  },
  tower: {
    id: 'tower',
    label: 'Tower',
    parent: 'exterior',
    layers: [LAYERS.tower],
    camera: pose([2.2, 10, 0.5], [-1, 50, 0]),
    parts: ['service-lift', 'power-cables'],
    hint: 'Service lift, cables, 110 m of hollow steel',
  },
  hub: {
    id: 'hub',
    label: 'Hub',
    parent: 'exterior',
    layers: [LAYERS.rotor],
    camera: pose([11, 115, 19], [0, 110, 9]),
    parts: ['hub', 'pitch-system', 'blades'],
    hint: 'Hub casting and the pitch mechanism',
  },
})

export const STAGE_IDS = Object.freeze(Object.keys(STAGES))

export function stageTrail(id) {
  const trail = []
  let current = STAGES[id]
  while (current) {
    trail.unshift(current)
    current = current.parent ? STAGES[current.parent] : null
  }
  return trail
}
