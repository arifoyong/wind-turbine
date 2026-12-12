import { describe, it, expect } from 'vitest'
import { createTable } from '../ui/table.js'
import { parts } from './fixtures.js'

const mount = (handlers = {}) => {
  const table = createTable({ parts, onSelect () {}, onHover () {}, ...handlers })
  document.body.replaceChildren(table.element)
  return table
}

const all = { category: 'all', recurrence: 'all', selectedId: null }

describe('createTable', () => {
  it('renders one row per filtered part', () => {
    const table = mount()
    table.update(all)
    expect(table.element.querySelectorAll('tbody tr')).toHaveLength(parts.length)
  })

  it('reports the clicked id', () => {
    let got = null
    const table = mount({ onSelect: id => (got = id) })
    table.update(all)
    table.element.querySelector('tbody tr button').click()
    expect(got).toBe(parts[0].id)
  })

  it('shows recurrence as text, not colour alone', () => {
    const table = mount()
    table.update(all)
    expect(table.element.textContent).toMatch(/Install once|Recurring|Both/)
  })

  it('marks the selected row with aria-selected', () => {
    const table = mount()
    table.update({ ...all, selectedId: parts[0].id })
    expect(table.element.querySelector('[aria-selected="true"]')).toBeTruthy()
  })

  it('filters to the MRO tab', () => {
    const table = mount()
    table.update({ ...all, category: 'mro' })
    const expected = parts.filter(part => part.category === 'mro').length
    expect(table.element.querySelectorAll('tbody tr')).toHaveLength(expected)
  })

  it('reports hover and clears it', () => {
    const seen = []
    const table = mount({ onHover: id => seen.push(id) })
    table.update(all)
    const row = table.element.querySelector('tbody tr')
    row.dispatchEvent(new MouseEvent('mouseenter'))
    row.dispatchEvent(new MouseEvent('mouseleave'))
    expect(seen).toEqual([parts[0].id, null])
  })

  it('exposes six category tabs with counts', () => {
    const table = mount()
    table.update(all)
    const tabs = table.element.querySelectorAll('[role="tab"]')
    expect(tabs).toHaveLength(6)
    expect(tabs[0].textContent).toMatch(/\d/)
    expect(table.element.querySelector('[role="tablist"]')).toBeTruthy()
  })

  it('keeps focus on the selected row across re-render', () => {
    const table = mount()
    table.update(all)
    const button = table.element.querySelector('tbody tr button')
    button.focus()
    table.update({ ...all, recurrence: 'both' })
    expect(document.activeElement?.dataset.id).toBe(button.dataset.id)
  })

  it('does not replace rows when only the selection changes', () => {
    const table = mount()
    table.update(all)
    const firstRow = table.element.querySelector('tbody tr')
    table.update({ ...all, selectedId: parts[0].id })
    expect(table.element.querySelector('tbody tr')).toBe(firstRow)
  })
})
