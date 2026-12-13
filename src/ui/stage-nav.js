import { stageTrail } from '../scene/stages.js'

/**
 * Breadcrumb for the current stage: `Machine › Nacelle`. Every ancestor is a
 * button; the current stage is plain text. There is no dead end.
 */
export function createStageNav({ onEnter = () => {} } = {}) {
  const element = document.createElement('nav')
  element.className = 'stage-nav'
  element.setAttribute('aria-label', 'Stage')

  const update = stageId => {
    const trail = stageTrail(stageId)
    element.replaceChildren()

    trail.forEach((stage, index) => {
      if (index > 0) {
        const separator = document.createElement('span')
        separator.className = 'stage-sep'
        separator.textContent = '›'
        separator.setAttribute('aria-hidden', 'true')
        element.append(separator)
      }

      if (index === trail.length - 1) {
        const current = document.createElement('span')
        current.className = 'stage-current'
        current.setAttribute('aria-current', 'page')
        current.textContent = stage.label
        element.append(current)
        return
      }

      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'stage-crumb'
      button.textContent = stage.label
      button.addEventListener('click', () => onEnter(stage.id))
      element.append(button)
    })
  }

  return { element, update }
}
