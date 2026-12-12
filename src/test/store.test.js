import { describe, it, expect } from 'vitest'
import { createStore } from '../store.js'

describe('createStore', () => {
  it('merges patches instead of replacing state', () => {
    const store = createStore({ a: 1, b: 2 })
    store.set({ a: 9 })
    expect(store.get()).toEqual({ a: 9, b: 2 })
  })

  it('notifies subscribers and stops after unsubscribe', () => {
    const store = createStore({ a: 1 })
    const seen = []
    const off = store.subscribe(state => seen.push(state.a))
    store.set({ a: 9 })
    off()
    store.set({ a: 10 })
    expect(seen).toEqual([9])
  })

  it('passes the patch to subscribers', () => {
    const store = createStore({ a: 1 })
    let patch = null
    store.subscribe((state, next) => (patch = next))
    store.set({ a: 4 })
    expect(patch).toEqual({ a: 4 })
  })
})
