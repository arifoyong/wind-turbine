import { describe, it, expect, beforeEach } from 'vitest'
import { createControls } from '../ui/controls.js'

const noop = () => {}

const mount = (handlers = {}) => {
  const controls = createControls({
    onPlay: noop,
    onWind: noop,
    onExplode: noop,
    onXray: noop,
    onLabels: noop,
    onView: noop,
    onReset: noop,
    ...handlers,
  })
  document.body.replaceChildren(controls.element)
  return controls
}

beforeEach(() => {
  delete window.matchMedia
})

describe('createControls', () => {
  it('reports wind changes', () => {
    let value = null
    const controls = mount({ onWind: next => (value = next) })
    const range = controls.element.querySelector('input[type="range"]')
    range.value = '9'
    range.dispatchEvent(new Event('input'))
    expect(value).toBe(9)
  })

  it('reports the play toggle and keeps aria-pressed in sync', () => {
    let playing = null
    const controls = mount({ onPlay: next => (playing = next) })
    controls.update({ playing: true })
    const button = controls.element.querySelector('[data-act="play"]')
    expect(button.getAttribute('aria-pressed')).toBe('true')
    button.click()
    expect(playing).toBe(false)
  })

  it('reports explode, x-ray and labels with their state', () => {
    const seen = {}
    const controls = mount({
      onExplode: value => (seen.explode = value),
      onXray: value => (seen.xray = value),
      onLabels: value => (seen.labels = value),
    })
    controls.update({ exploded: false, xray: false, labels: true })
    controls.element.querySelector('[data-act="explode"]').click()
    controls.element.querySelector('[data-act="xray"]').click()
    controls.element.querySelector('[data-act="labels"]').click()
    expect(seen).toEqual({ explode: true, xray: true, labels: false })
  })

  it('reports view presets', () => {
    const seen = []
    const controls = mount({ onView: view => seen.push(view) })
    controls.element.querySelector('[data-view="nacelle"]').click()
    controls.element.querySelector('[data-view="whole"]').click()
    expect(seen).toEqual(['nacelle', 'whole'])
  })

  it('names the wind in plain language', () => {
    const controls = mount()
    controls.update({ windSpeed: 17 })
    expect(controls.element.querySelector('output').textContent).toMatch(/17 m\/s/)
    expect(controls.element.querySelector('output').textContent).toMatch(/gale/i)
  })

  it('respects reduced motion by starting paused', () => {
    window.matchMedia = () => ({ matches: true, addEventListener () {} })
    const controls = createControls({})
    expect(controls.element.dataset.reducedMotion).toBe('true')
    controls.update({ playing: false })
    expect(controls.element.querySelector('[data-act="play"]').getAttribute('aria-pressed')).toBe(
      'false'
    )
  })
})
