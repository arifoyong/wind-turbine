import { describe, it, expect } from 'vitest'
import { validateContent } from '../model/validate.js'
import { parts, players } from './fixtures.js'

const clone = () => structuredClone(parts)
const run = (p, o = {}) => validateContent({ parts: p, players, ...o })

describe('validateContent', () => {
  it('accepts a good set', () => {
    expect(run(clone()).ok).toBe(true)
  })

  it('rejects duplicate ids', () => {
    const p = clone()
    p.push({ ...p[0] })
    expect(run(p).errors.join()).toMatch(/duplicate id/)
  })

  it('rejects an unknown player id', () => {
    const p = clone()
    p[0].playerIds = ['nobody', 'nobody2', 'nobody3']
    expect(run(p).errors.join()).toMatch(/unknown player/)
  })

  it('rejects too few players', () => {
    const p = clone()
    p[0].playerIds = p[0].playerIds.slice(0, 2)
    expect(run(p).errors.join()).toMatch(/3–5 players/)
  })

  it('rejects an unknown anchor', () => {
    const p = clone()
    p[0].anchor = 'bogus'
    expect(run(p).errors.join()).toMatch(/anchor/)
  })

  it('requires MRO rows to have null anchors', () => {
    const p = clone()
    p.find(x => x.category === 'mro').anchor = 'gearbox'
    expect(run(p).errors.join()).toMatch(/MRO .*null anchor/)
  })

  it('requires installed rows to have an anchor', () => {
    const p = clone()
    p.find(x => x.category === 'drivetrain').anchor = null
    expect(run(p).errors.join()).toMatch(/anchor/)
  })

  it('enforces the recurring floor', () => {
    expect(run(clone(), { minRecurring: 99 }).ok).toBe(false)
  })

  it('rejects a bad verifiedOn', () => {
    const p = clone()
    p[0].verifiedOn = 'Dec 2026'
    expect(run(p).errors.join()).toMatch(/verifiedOn/)
  })

  it('rejects missing logistics fields', () => {
    const p = clone()
    delete p[0].logistics.constraint
    expect(run(p).errors.join()).toMatch(/constraint/)
  })

  it('rejects an install row with a cadence', () => {
    const p = clone()
    p.find(x => x.recurrence === 'install').cadence = 'every year'
    expect(run(p).errors.join()).toMatch(/cadence/)
  })
})
