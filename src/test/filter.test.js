import { describe, it, expect } from 'vitest'
import { filterParts } from '../model/filter.js'
import { parts } from './fixtures.js'

describe('filterParts', () => {
  it('returns everything for all/all', () => {
    expect(filterParts(parts, {})).toHaveLength(parts.length)
  })

  it('filters by category', () => {
    const mro = filterParts(parts, { category: 'mro' })
    expect(mro.length).toBeGreaterThan(0)
    expect(mro.every(part => part.category === 'mro')).toBe(true)
  })

  it('filters by recurrence across categories', () => {
    const recurring = filterParts(parts, { recurrence: 'recurring' })
    expect(recurring.length).toBeGreaterThan(0)
    expect(recurring.every(part => part.recurrence === 'recurring' || part.recurrence === 'both')).toBe(
      true
    )
  })

  it('treats both as recurring when asked for what comes back', () => {
    const back = filterParts(parts, { recurrence: 'recurring' })
    expect(back.some(part => part.id === 'gearbox')).toBe(true)
  })

  it('combines both axes', () => {
    expect(filterParts(parts, { category: 'mro', recurrence: 'install' })).toHaveLength(0)
  })
})
