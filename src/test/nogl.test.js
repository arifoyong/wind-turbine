import { describe, it, expect } from 'vitest'
import { renderNoWebgl } from '../ui/nogl.js'

describe('renderNoWebgl', () => {
  it('explains the situation and keeps a visual reference', () => {
    const container = document.createElement('section')
    document.body.replaceChildren(container)
    renderNoWebgl(container, { reason: 'hardware acceleration is off' })
    expect(container.textContent).toMatch(/3D view unavailable/i)
    expect(container.textContent).toMatch(/hardware acceleration/i)
    expect(container.querySelector('svg')).toBeTruthy()
  })

  it('says the table still works', () => {
    const container = document.createElement('section')
    renderNoWebgl(container, {})
    expect(container.textContent).toMatch(/table/i)
  })
})
