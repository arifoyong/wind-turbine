import { describe, it, expect } from 'vitest'
import { stepMotion } from '../scene/motion.js'

const still = { rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }
const run = (windSpeed, playing = true) =>
  stepMotion(still, 0.016, { windSpeed, playing })

describe('stepMotion', () => {
  it('does not rotate when stopped', () => {
    expect(run(12, false).rotorAngle).toBe(0)
  })

  it('stays at zero in zero wind without NaN', () => {
    const next = run(0)
    expect(Number.isFinite(next.rotorAngle)).toBe(true)
    expect(next.rotorAngle).toBe(0)
  })

  it('accelerates with wind and stays finite at the top', () => {
    const slow = stepMotion(still, 1, { windSpeed: 6, playing: true })
    const fast = stepMotion(still, 1, { windSpeed: 12, playing: true })
    expect(fast.rotorAngle).toBeGreaterThan(slow.rotorAngle)

    const top = stepMotion(still, 1, { windSpeed: 25, playing: true })
    expect(Number.isFinite(top.rotorAngle)).toBe(true)
    expect(top.pitchAngle).toBeGreaterThan(0)
  })

  it('holds rotor speed above rated wind', () => {
    const rated = stepMotion(still, 1, { windSpeed: 12, playing: true })
    const gale = stepMotion(still, 1, { windSpeed: 25, playing: true })
    expect(gale.rotorAngle).toBeCloseTo(rated.rotorAngle, 6)
  })

  it('feathers the blades as wind climbs above rated', () => {
    expect(stepMotion(still, 1, { windSpeed: 10, playing: true }).pitchAngle).toBe(0)
    expect(stepMotion(still, 1, { windSpeed: 18, playing: true }).pitchAngle).toBeGreaterThan(0)
  })

  it('ignores nonsense wind values', () => {
    for (const bad of [-4, NaN, Infinity]) {
      const next = stepMotion(still, 0.5, { windSpeed: bad, playing: true })
      expect(Number.isFinite(next.rotorAngle)).toBe(true)
      expect(Number.isFinite(next.pitchAngle)).toBe(true)
    }
  })

  it('keeps yaw finite and rate-limited', () => {
    const next = stepMotion({ rotorAngle: 0, yawAngle: 0.4, pitchAngle: 0 }, 0.1, {
      windSpeed: 9,
      playing: true,
    })
    expect(next.yawAngle).toBeLessThan(0.4)
    expect(next.yawAngle).toBeGreaterThanOrEqual(0)
  })

  it('yaws toward a requested heading', () => {
    let state = { rotorAngle: 0, yawAngle: 0, pitchAngle: 0 }
    for (let step = 0; step < 60; step++) {
      state = stepMotion(state, 0.1, { windSpeed: 9, playing: true, yawTarget: Math.PI / 2 })
    }
    expect(state.yawAngle).toBeGreaterThan(1.2)
    expect(state.yawAngle).toBeLessThanOrEqual(Math.PI / 2)
  })
})
