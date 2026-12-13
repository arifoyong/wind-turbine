export const SCENES = Object.freeze(['exterior', 'nacelle', 'control-room', 'hub'])

// Anchor ids are unique per scene: the same name may exist in two stages.
export const ANCHORS = Object.freeze({
  exterior: ['foundation', 'tower', 'nacelle-shell', 'hub', 'anemometer', 'service-lift', 'cable-loop'],
  nacelle: [
    'main-shaft',
    'main-bearing',
    'gearbox',
    'rotor-brake',
    'generator',
    'converter',
    'yaw-drives',
    'slip-ring',
    'cooling',
  ],
  'control-room': ['control-cabinets', 'transformer'],
  hub: ['pitch-drive', 'blade'],
})

export const ANCHOR_IDS = Object.freeze(Object.values(ANCHORS).flat())
