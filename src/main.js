import { parts } from './data/parts.js'
import { players } from './data/players.js'
import { createStore } from './store.js'
import { createTable } from './ui/table.js'
import { createDetail } from './ui/detail.js'
import { createViewport } from './scene/viewport.js'
import { buildMachine } from './scene/machine.js'

const sceneEl = document.querySelector('#scene')
const canvas = document.createElement('canvas')
sceneEl.append(canvas)

let viewport = null
try {
  viewport = createViewport(canvas)
} catch (error) {
  canvas.remove()
  const note = document.createElement('p')
  note.className = 'scene-fallback'
  note.textContent =
    '3D view unavailable on this machine — the component table and details still work.'
  sceneEl.append(note)
  console.warn('3D view unavailable:', error)
}

if (viewport) {
  const machine = buildMachine()
  viewport.scene.add(machine.root)
  viewport.start()
  window.addEventListener('resize', viewport.resize)
  if ('ResizeObserver' in window) new ResizeObserver(viewport.resize).observe(sceneEl)
}


const store = createStore({
  category: 'all',
  recurrence: 'all',
  selectedId: null,
  hoveredId: null,
})

const side = document.querySelector('#side')

const table = createTable({
  parts,
  onSelect: id => store.set({ selectedId: id }),
  onHover: id => store.set({ hoveredId: id }),
  onFilter: ({ category, recurrence }) => store.set({ category, recurrence }),
})

const detail = createDetail({
  players,
  parts,
  onClose: () => store.set({ selectedId: null }),
})

side.append(table.element, detail.element)

const latestVerified = Object.values(players)
  .map(player => player.verifiedOn)
  .sort()
  .at(-1)
const verifiedEl = document.querySelector('#verified-on')
if (verifiedEl && latestVerified) verifiedEl.textContent = latestVerified

const render = state => {
  table.update(state)
  const selected = state.selectedId ? parts.find(part => part.id === state.selectedId) : null
  if (selected) detail.show(selected)
  else detail.hide()
  document.body.dataset.selected = selected ? 'true' : 'false'
}

store.subscribe(render)
render(store.get())
