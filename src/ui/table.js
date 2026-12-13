import { filterParts } from '../model/filter.js'

const CATEGORIES = [
  ['all', 'All'],
  ['structure', 'Structure'],
  ['drivetrain', 'Drivetrain'],
  ['nacelle', 'Nacelle'],
  ['tower', 'Tower'],
  ['mro', 'MRO'],
]

const RECURRENCE = [
  ['all', 'All'],
  ['install', 'Install once'],
  ['recurring', 'Recurring'],
  ['both', 'Both'],
]

const BADGE = { install: 'Install once', recurring: 'Recurring', both: 'Both' }

const truncate = (text, limit) => (text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`)

const el = (tag, className) => {
  const node = document.createElement(tag)
  if (className) node.className = className
  return node
}

export function createTable({ parts: initialParts, onSelect = () => {}, onHover = () => {}, onFilter = () => {} }) {
  let parts = initialParts
  const element = el('div', 'table-pane')
  element.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Component category"></div>
    <div class="chips" role="group" aria-label="Recurrence"></div>
    <div class="table-scroll">
      <table class="parts">
        <thead>
          <tr>
            <th scope="col">Component</th>
            <th scope="col">Role</th>
            <th scope="col">Moves as</th>
            <th scope="col">Recurrence</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
    <p class="count" role="status"></p>
  `

  const tabsEl = element.querySelector('.tabs')
  const chipsEl = element.querySelector('.chips')
  const tbody = element.querySelector('tbody')
  const countEl = element.querySelector('.count')

  const tabButtons = CATEGORIES.map(([id, label]) => {
    const button = el('button', 'tab')
    button.type = 'button'
    button.dataset.category = id
    button.setAttribute('role', 'tab')
    button.dataset.label = label
    button.addEventListener('click', () => {
      state = { ...state, category: id }
      onFilter({ category: id, recurrence: state.recurrence })
      update(state)
    })
    tabsEl.append(button)
    return button
  })

  tabsEl.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const index = tabButtons.findIndex(button => button.dataset.category === state.category)
    const step = event.key === 'ArrowRight' ? 1 : -1
    const next = tabButtons[(index + step + tabButtons.length) % tabButtons.length]
    state = { ...state, category: next.dataset.category }
    onFilter({ category: state.category, recurrence: state.recurrence })
    update(state)
    next.focus()
  })

  const chipButtons = RECURRENCE.map(([id, label]) => {
    const button = el('button', 'chip')
    button.type = 'button'
    button.dataset.recurrence = id
    button.textContent = label
    button.addEventListener('click', () => {
      state = { ...state, recurrence: id }
      onFilter({ category: state.category, recurrence: id })
      update(state)
    })
    chipsEl.append(button)
    return button
  })

  let state = { category: 'all', recurrence: 'all', selectedId: null }

  const renderRows = () => {
    const rows = filterParts(parts, state)
    tbody.replaceChildren(
      ...rows.map(part => {
        const tr = el('tr')
        tr.dataset.id = part.id
        tr.addEventListener('mouseenter', () => onHover(part.id))
        tr.addEventListener('mouseleave', () => onHover(null))

        const nameCell = el('td')
        const button = el('button', 'row-hit')
        button.type = 'button'
        button.dataset.id = part.id
        button.textContent = part.name
        button.setAttribute('aria-selected', String(part.id === state.selectedId))
        button.addEventListener('click', () => onSelect(part.id))
        nameCell.append(button)

        const roleCell = el('td', 'role')
        roleCell.textContent = truncate(part.role, 54)
        roleCell.title = part.role

        const movesCell = el('td', 'moves')
        movesCell.textContent = truncate(part.logistics.movesAs, 30)
        movesCell.title = part.logistics.movesAs

        const badgeCell = el('td')
        const badge = el('span', `badge badge--${part.recurrence}`)
        badge.textContent = BADGE[part.recurrence]
        badgeCell.append(badge)

        tr.append(nameCell, roleCell, movesCell, badgeCell)
        return tr
      })
    )

    const recurring = filterParts(parts, { ...state, recurrence: 'recurring' }).length
    countEl.textContent = `${rows.length} of ${parts.length} components · ${recurring} come back`

    if (state.selectedId) {
      tbody
        .querySelector(`.row-hit[data-id="${state.selectedId}"]`)
        ?.setAttribute('aria-selected', 'true')
    }
  }

  let renderedListKey = null

  const update = next => {
    const focusedId = document.activeElement?.closest?.('.row-hit')?.dataset.id ?? null
    state = { ...state, ...next }
    const listKey = `${state.category}|${state.recurrence}`

    for (const button of tabButtons) {
      const count =
        button.dataset.category === 'all'
          ? parts.length
          : parts.filter(part => part.category === button.dataset.category).length
      button.textContent = `${button.dataset.label} ${count}`
      button.setAttribute('aria-selected', String(button.dataset.category === state.category))
      button.tabIndex = button.dataset.category === state.category ? 0 : -1
    }

    for (const button of chipButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.recurrence === state.recurrence))
    }

    if (listKey !== renderedListKey) {
      renderedListKey = listKey
      renderRows()
      if (focusedId) tbody.querySelector(`.row-hit[data-id="${focusedId}"]`)?.focus()
    } else {
      for (const button of tbody.querySelectorAll('.row-hit')) {
        button.setAttribute('aria-selected', String(button.dataset.id === state.selectedId))
      }
    }
  }

  const setParts = nextParts => {
    parts = nextParts
    renderedListKey = null
    update(state)
  }

  return { element, update, setParts }
}
