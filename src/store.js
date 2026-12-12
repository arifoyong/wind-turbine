export function createStore(initial) {
  let state = { ...initial }
  const listeners = new Set()

  return {
    get: () => state,
    set(patch) {
      let changed = false
      for (const key of Object.keys(patch)) {
        if (state[key] !== patch[key]) changed = true
      }
      if (!changed) return
      state = { ...state, ...patch }
      for (const listener of [...listeners]) listener(state, patch)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
