const BADGE = { install: 'Install once', recurring: 'Recurring', both: 'Both' }

const el = (tag, className, text) => {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text != null) node.textContent = text
  return node
}

const section = title => {
  const node = el('section', 'detail-section')
  node.append(el('h3', null, title))
  return node
}

const field = (label, value) => {
  const row = el('div', 'logistics-row')
  row.append(el('dt', null, label), el('dd', null, value))
  return row
}

export function createDetail({ players, parts = [], onSelect = () => {}, onClose = () => {} }) {
  const element = el('article', 'detail')
  element.hidden = true
  element.setAttribute('aria-label', 'Component details')

  const head = el('header', 'detail-head')
  const headText = el('div')
  const name = el('h2', 'detail-name')
  const aka = el('p', 'detail-aka')
  headText.append(name, aka)

  const close = el('button', 'detail-close', '✕')
  close.type = 'button'
  close.setAttribute('aria-label', 'Close details')
  close.addEventListener('click', () => {
    hide()
    onClose()
  })
  head.append(headText, close)

  const body = el('div', 'detail-body')

  const roleSection = section('What it does')
  const role = el('p', 'detail-role')
  roleSection.append(role)

  const whereSection = section('Where it sits')
  const where = el('p', 'detail-location')
  const flows = el('ul', 'detail-related')
  whereSection.append(where, flows)

  const downstreamSection = section('Recurring flows from this assembly')
  const downstream = el('ul', 'detail-downstream')
  downstreamSection.append(downstream)

  const movesSection = section('How it moves')
  const dl = el('dl', 'logistics')
  const size = field('Typical size', '')
  const weight = field('Typical weight', '')
  const mode = field('Freight mode', '')
  const equipment = field('Equipment', '')
  dl.append(size, weight, mode, equipment)
  const constraint = el('p', 'detail-constraint')
  movesSection.append(dl, constraint)

  const recurrenceSection = section('Recurrence')
  const badge = el('span', 'badge')
  const cadence = el('p', 'detail-cadence')
  recurrenceSection.append(badge, cadence)

  const playersSection = section('Who makes it')
  const playerList = el('ul', 'players')
  playersSection.append(playerList)

  const sourcesSection = section('Sources')
  const sourceList = el('ul', 'sources')
  sourcesSection.append(sourceList)

  body.append(
    roleSection,
    whereSection,
    movesSection,
    recurrenceSection,
    downstreamSection,
    playersSection,
    sourcesSection
  )

  const foot = el('footer', 'detail-foot')

  element.append(head, body, foot)

  let currentId = null

  const show = part => {
    if (currentId === part.id && !element.hidden) return

    name.textContent = part.name
    aka.textContent = part.aka?.length ? part.aka.join(' · ') : ''
    aka.hidden = !part.aka?.length

    role.textContent = part.role

    movesSection.querySelectorAll('dd')[0].textContent = part.logistics.typicalSize
    movesSection.querySelectorAll('dd')[1].textContent = part.logistics.typicalWeight
    movesSection.querySelectorAll('dd')[2].textContent = part.logistics.movesAs
    movesSection.querySelectorAll('dd')[3].textContent = part.logistics.equipment
    constraint.textContent = part.logistics.constraint

    badge.textContent = BADGE[part.recurrence]
    badge.className = `badge badge--${part.recurrence}`
    cadence.textContent = part.cadence ?? 'Moves once, at installation.'

    const isMro = part.anchor === null
    whereSection.querySelector('h3').textContent = isMro ? 'Recurring flows from' : 'Where it sits'
    where.textContent = part.location
    where.hidden = isMro
    flows.replaceChildren(
      ...(isMro
        ? part.related.map(id => {
            const related = parts.find(candidate => candidate.id === id)
            return el('li', null, related?.name ?? id)
          })
        : [])
    )
    flows.hidden = !isMro

    const children = parts.filter(
      candidate => candidate.category === 'mro' && candidate.related.includes(part.id)
    )
    downstreamSection.hidden = children.length === 0
    downstream.replaceChildren(
      ...children.map(child => {
        const item = el('li')
        const button = el('button', 'flow-link', child.name)
        button.type = 'button'
        button.addEventListener('click', () => onSelect(child.id))
        item.append(button)
        const note = el('span', 'flow-note', child.cadence ?? '')
        item.append(note)
        return item
      })
    )

    playerList.replaceChildren(
      ...part.playerIds.map(id => {
        const player = players[id]
        const item = el('li', 'player')
        item.append(el('span', 'player-name', player.name), el('span', 'player-country', player.country))
        item.append(el('p', 'player-note', player.note))
        const link = el('a', 'player-source', player.source.label)
        link.href = player.source.url
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        item.append(link)
        return item
      })
    )

    sourceList.replaceChildren(
      ...part.sources.map(source => {
        const item = el('li')
        const link = el('a', null, source.label)
        link.href = source.url
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        item.append(link)
        return item
      })
    )

    foot.textContent = `Figures are indicative ranges; manufacturers verified ${part.verifiedOn}.`

    element.hidden = false
    close.focus({ preventScroll: true })
    currentId = part.id
  }

  const hide = () => {
    element.hidden = true
    currentId = null
  }

  return { element, show, hide }
}
