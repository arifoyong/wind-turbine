import { readFileSync, writeFileSync } from 'node:fs'

const file = 'src/data/parts.js'
let source = readFileSync(file, 'utf8')

const layout = {
  foundation: ['exterior', 'foundation'],
  'tower-sections': ['exterior', 'tower'],
  blades: ['hub', 'blade'],
  hub: ['exterior', 'hub'],
  'pitch-system': ['hub', 'pitch-drive'],
  'main-shaft': ['nacelle', 'main-shaft'],
  'main-bearing': ['nacelle', 'main-bearing'],
  gearbox: ['nacelle', 'gearbox'],
  generator: ['nacelle', 'generator'],
  'nacelle-cover': ['exterior', 'nacelle-shell'],
  'yaw-system': ['nacelle', 'yaw-drives'],
  anemometry: ['exterior', 'anemometer'],
  converter: ['nacelle', 'converter'],
  transformer: ['control-room', 'transformer'],
  'hydraulics-cooling': ['nacelle', 'cooling'],
  'power-cables': ['tower', 'cable-loop'],
  'service-lift': ['tower', 'service-lift'],
  'slip-ring': ['nacelle', 'slip-ring'],
  'gear-bearing-spares': ['nacelle', null],
  lubricants: ['nacelle', null],
  'semiconductor-spares': ['control-room', null],
  'blade-repair': ['hub', null],
  'brake-pads': ['nacelle', null],
  'sensor-spares': ['control-room', null],
}

for (const [id, [scene, anchor]] of Object.entries(layout)) {
  const start = source.indexOf(`id: '${id}',`)
  if (start === -1) throw new Error(`missing part ${id}`)
  const end = source.indexOf('  },\n', start)
  let block = source.slice(start, end)

  block = block.replace(/anchor: [^,\n]+,/, `anchor: ${anchor === null ? 'null' : `'${anchor}'`},`)
  if (!/scene:/.test(block)) {
    block = block.replace(/(category: '[^']+',)/, `$1\n    scene: '${scene}',`)
  }
  source = source.slice(0, start) + block + source.slice(end)
}

writeFileSync(file, source)
console.log('updated', Object.keys(layout).length, 'records')
