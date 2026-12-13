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

  it('reports labels and yaw with their state', () => {
    const seen = {}
    const controls = mount({
      onLabels: value => (seen.labels = value),
      onYaw: value => (seen.yaw = value),
    })
    controls.update({ labels: true, yawed: false })
    controls.element.querySelector('[data-act="labels"]').click()
    controls.element.querySelector('[data-act="yaw"]').click()
    expect(seen).toEqual({ labels: false, yaw: true })
  })

  it('reports zoom steps and back', () => {
    const zoom = []
    let back = 0
    const controls = mount({ onZoom: step => zoom.push(step), onBack: () => back++ })
    controls.update({ stage: 'nacelle' })
    controls.element.querySelector('[data-act="zoom-in"]').click()
    controls.element.querySelector('[data-act="zoom-out"]').click()
    controls.element.querySelector('[data-act="back"]').click()
    expect(zoom).toEqual([-1, 1])
    expect(back).toBe(1)
  })

  it('hides Back on the exterior', () => {
    const controls = mount()
    controls.update({ stage: 'exterior' })
    expect(controls.element.querySelector('[data-act="back"]').hidden).toBe(true)
    controls.update({ stage: 'tower' })
    expect(controls.element.querySelector('[data-act="back"]').hidden).toBe(false)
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
