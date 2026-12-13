import { SCENES, ANCHORS } from '../data/anchors.js'

export { SCENES, ANCHORS }

const CATEGORIES = new Set(['structure', 'drivetrain', 'nacelle', 'tower', 'mro'])
const RECURRENCE = new Set(['install', 'recurring', 'both'])
const LOGISTICS_FIELDS = ['typicalSize', 'typicalWeight', 'movesAs', 'equipment', 'constraint']
const ID = /^[a-z0-9-]+$/
const MONTH = /^\d{4}-\d{2}$/

const filled = value => typeof value === 'string' && value.trim().length > 0

/**
 * Validate the content set against the record schema in the design spec.
 * Returns every problem found, not just the first, so one lint run fixes all.
 */
export function validateContent({ parts, players, minRecurring = 0 }) {
  const errors = []

  if (!Array.isArray(parts)) return { ok: false, errors: ['content: parts must be an array'] }
  if (!players || typeof players !== 'object') {
    return { ok: false, errors: ['content: players registry is missing'] }
  }

  for (const [key, player] of Object.entries(players)) {
    const at = `player ${key}`
    if (player.id !== key) errors.push(`${at}: id does not match its key`)
    if (!filled(player.name)) errors.push(`${at}: missing name`)
    if (!filled(player.country)) errors.push(`${at}: missing country`)
    if (!filled(player.source?.url) || !player.source.url.startsWith('https://')) {
      errors.push(`${at}: needs an https source url`)
    }
    if (!MONTH.test(player.verifiedOn ?? '')) errors.push(`${at}: verifiedOn must be YYYY-MM`)
  }

  const ids = new Map()
  for (const part of parts) {
    const at = part?.id ?? '(no id)'
    if (!ID.test(at)) errors.push(`${at}: id must be lowercase words separated by hyphens`)
    if (ids.has(at)) errors.push(`duplicate id: ${at}`)
    else ids.set(at, part)
  }

  const usedAnchors = new Map()

  for (const part of parts) {
    const at = part?.id ?? '(no id)'

    if (!filled(part.name)) errors.push(`${at}: missing name`)
    if (!filled(part.role)) errors.push(`${at}: missing role`)
    if (!filled(part.location)) errors.push(`${at}: missing location`)

    if (!CATEGORIES.has(part.category)) errors.push(`${at}: unknown category "${part.category}"`)
    if (!RECURRENCE.has(part.recurrence)) {
      errors.push(`${at}: unknown recurrence "${part.recurrence}"`)
    }

    if (!SCENES.includes(part.scene)) {
      errors.push(`${at}: unknown scene "${part.scene}"`)
    } else if (part.category === 'mro') {
      if (part.anchor !== null) errors.push(`${at}: MRO rows must have a null anchor`)
    } else if (part.anchor == null) {
      errors.push(`${at}: installed rows must have an anchor`)
    } else if (!ANCHORS[part.scene].includes(part.anchor)) {
      errors.push(`${at}: anchor "${part.anchor}" is not in scene "${part.scene}"`)
    } else {
      const key = `${part.scene}:${part.anchor}`
      if (usedAnchors.has(key)) errors.push(`${at}: anchor "${part.anchor}" already used by ${usedAnchors.get(key)}`)
      else usedAnchors.set(key, at)
    }

    if (part.recurrence === 'install') {
      if (part.cadence != null) errors.push(`${at}: install rows must not carry a cadence`)
    } else if (!filled(part.cadence)) {
      errors.push(`${at}: recurrence "${part.recurrence}" needs a cadence`)
    }

    for (const field of LOGISTICS_FIELDS) {
      if (!filled(part.logistics?.[field])) errors.push(`${at}: logistics.${field} is missing`)
    }

    const playerIds = Array.isArray(part.playerIds) ? part.playerIds : []
    if (playerIds.length < 3 || playerIds.length > 5) {
      errors.push(`${at}: needs 3–5 players, has ${playerIds.length}`)
    }
    for (const playerId of playerIds) {
      if (!players[playerId]) errors.push(`${at}: unknown player "${playerId}"`)
    }

    const sources = Array.isArray(part.sources) ? part.sources : []
    if (sources.length === 0) errors.push(`${at}: needs at least one source`)
    for (const source of sources) {
      if (!filled(source?.url) || !source.url.startsWith('https://')) {
        errors.push(`${at}: source needs an https url`)
      }
      if (!filled(source?.label)) errors.push(`${at}: source needs a label`)
    }

    if (!MONTH.test(part.verifiedOn ?? '')) errors.push(`${at}: verifiedOn must be YYYY-MM`)

    if (!Array.isArray(part.related)) {
      errors.push(`${at}: related must be an array`)
    } else {
      for (const relatedId of part.related) {
        if (relatedId === at) errors.push(`${at}: related must not point at itself`)
        else if (!ids.has(relatedId)) errors.push(`${at}: related "${relatedId}" is unknown`)
      }
    }
  }

  const recurring = parts.filter(
    part => part.recurrence === 'recurring' || part.recurrence === 'both'
  ).length
  if (recurring < minRecurring) {
    errors.push(`content: only ${recurring} recurring rows, need at least ${minRecurring}`)
  }

  return { ok: errors.length === 0, errors }
}
