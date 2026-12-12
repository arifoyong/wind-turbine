import { describe, it, expect } from 'vitest'
import { createTable } from '../ui/table.js'
import { parts } from './fixtures.js'

const mount = () => {
  const table = createTable({ parts, onSelect () {} })
  document.body.replaceChildren(table.element)
  table.update({ category: 'all', recurrence: 'all', selectedId: null })
  return table
}

const tabs = table => [...table.element.querySelectorAll('[role="tab"]')]
const selected = table => tabs(table).find(tab => tab.getAttribute('aria-selected') === 'true')

describe('table accessibility', () => {
  it('uses roving tabindex on the tab list', () => {
    const table = mount()
    const active = selected(table)
    expect(active.tabIndex).toBe(0)
    for (const tab of tabs(table)) {
      if (tab !== active) expect(tab.tabIndex).toBe(-1)
    }
  })

  it('moves selection with arrow keys and keeps focus on the tab', () => {
    const table = mount()
    selected(table).focus()
    selected(table).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(selected(table).dataset.category).toBe('structure')
    expect(document.activeElement).toBe(selected(table))
  })

  it('wraps around with ArrowLeft from the first tab', () => {
    const table = mount()
    selected(table).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(selected(table).dataset.category).toBe('mro')
  })

  it('keeps every row reachable by keyboard', () => {
    const table = mount()
    for (const button of table.element.querySelectorAll('.row-hit')) {
      expect(button.tabIndex).not.toBe(-1)
      expect(button.getAttribute('aria-selected')).toBe('false')
    }
  })
})
