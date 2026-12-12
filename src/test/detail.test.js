import { describe, it, expect } from 'vitest'
import { createDetail } from '../ui/detail.js'
import { parts, players } from './fixtures.js'

describe('createDetail', () => {
  it('renders the logistics fields and the players with countries', () => {
    const detail = createDetail({ players, parts })
    detail.show(parts[0])
    const text = detail.element.textContent
    expect(text).toMatch(parts[0].name)
    expect(text).toMatch(parts[0].logistics.constraint)
    for (const id of parts[0].playerIds) expect(text).toContain(players[id].country)
  })

  it('links each source so it opens in a new tab', () => {
    const detail = createDetail({ players, parts })
    detail.show(parts[0])
    const link = detail.element.querySelector('a[href^="https://"]')
    expect(link.target).toBe('_blank')
    expect(link.rel).toMatch(/noopener/)
  })

  it('hides cleanly', () => {
    const detail = createDetail({ players, parts })
    detail.show(parts[0])
    detail.hide()
    expect(detail.element.hidden).toBe(true)
  })

  it('renders an MRO row with its related assemblies', () => {
    const mro = parts.find(part => part.category === 'mro')
    const detail = createDetail({ players, parts })
    detail.show(mro)
    expect(detail.element.textContent).toMatch(/recurring flows/i)
    expect(detail.element.textContent).toMatch(/Gearbox/)
    expect(detail.element.textContent).not.toMatch(/What it does[\s\S]*Where it sits/)
  })

  it('is a labelled region carrying the verification date', () => {
    const detail = createDetail({ players, parts })
    detail.show(parts[0])
    expect(detail.element.getAttribute('aria-label')).toBeTruthy()
    expect(detail.element.textContent).toMatch(/verified 2026-12/)
  })

  it('shows the recurrence cadence for recurring parts', () => {
    const mro = parts.find(part => part.category === 'mro')
    const detail = createDetail({ players, parts })
    detail.show(mro)
    expect(detail.element.textContent).toMatch(mro.cadence)
  })
})
