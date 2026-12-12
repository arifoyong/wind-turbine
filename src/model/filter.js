const isBack = part => part.recurrence === 'recurring' || part.recurrence === 'both'

/**
 * Two independent axes: category tabs, and a recurrence filter that cuts across them.
 * `recurring` means "comes back", so `both` belongs to it.
 */
export function filterParts(parts, { category = 'all', recurrence = 'all' } = {}) {
  return parts.filter(part => {
    if (category !== 'all' && part.category !== category) return false
    if (recurrence === 'all') return true
    if (recurrence === 'recurring') return isBack(part)
    return part.recurrence === recurrence
  })
}
