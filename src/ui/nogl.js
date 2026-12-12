const ELEVATION = `
<svg viewBox="0 0 320 420" role="img" aria-label="Side elevation of a wind turbine">
  <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <path d="M152 400 L152 150" stroke-width="6" />
    <path d="M120 400 L184 400" stroke-width="4" />
    <path d="M152 150 L120 132" />
    <path d="M152 150 L186 138" />
    <path d="M152 150 L148 84" />
    <circle cx="152" cy="150" r="9" fill="currentColor" stroke="none" />
  </g>
  <g fill="currentColor" font-size="11" font-family="system-ui, sans-serif">
    <text x="196" y="146">Nacelle + drivetrain</text>
    <text x="196" y="270">Tower sections</text>
    <text x="196" y="392">Foundations</text>
  </g>
  <g fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" opacity="0.55">
    <path d="M192 142 L170 146" />
    <path d="M192 266 L158 268" />
    <path d="M192 388 L158 396" />
  </g>
</svg>
`

/**
 * The content is the product, so losing the renderer must not lose the table.
 * Replace the canvas with an explanation and a static elevation.
 */
export function renderNoWebgl(container, { reason = 'WebGL is not available in this browser' } = {}) {
  container.replaceChildren()

  const panel = document.createElement('div')
  panel.className = 'nogl'

  const heading = document.createElement('h2')
  heading.textContent = '3D view unavailable on this machine'

  const line = document.createElement('p')
  line.textContent = `${reason}. The component table and every detail panel still work — open a part on the right to read what it is and how it moves.`

  const figure = document.createElement('div')
  figure.className = 'nogl-figure'
  figure.innerHTML = ELEVATION

  panel.append(heading, line, figure)
  container.append(panel)

  return panel
}
