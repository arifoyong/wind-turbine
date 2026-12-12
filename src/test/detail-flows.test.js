import { describe, it, expect } from 'vitest'
import { createDetail } from '../ui/detail.js'
import { parts, players } from './fixtures.js'

describe('recurring flows from an assembly', () => {
  it('lists the MRO rows that come out of the selected assembly', () => {
    const detail = createDetail({ players, parts })
    detail.show(parts.find(part => part.id === 'gearbox'))
    expect(detail.element.textContent).toMatch(/recurring flows from this assembly/i)
    expect(detail.element.textContent).toMatch(/Bearing spare sets/)
  })

  it('makes those rows reachable in one click', () => {
    let picked = null
    const detail = createDetail({ players, parts, onSelect: id => (picked = id) })
    detail.show(parts.find(part => part.id === 'gearbox'))
    const link = [...detail.element.querySelectorAll('.flow-link')].find(
      button => button.textContent === 'Bearing spare sets'
    )
    link.click()
    expect(picked).toBe('bearing-spares')
  })

  it('hides the section when an assembly has no MRO children', () => {
    const detail = createDetail({ players, parts })
    detail.show(parts.find(part => part.id === 'blades'))
    const section = detail.element.querySelector('.detail-downstream').closest('section')
    expect(section.hidden).toBe(true)
  })
})

describe('detail focus behaviour', () => {
  it('does not steal focus again when the same part is shown twice', () => {
    const detail = createDetail({ players, parts })
    document.body.replaceChildren(detail.element)
    const gearbox = parts.find(part => part.id === 'gearbox')
    detail.show(gearbox)
    const slider = document.createElement('input')
    document.body.append(slider)
    slider.focus()
    detail.show(gearbox)
    expect(document.activeElement).toBe(slider)
    slider.remove()
  })
})
