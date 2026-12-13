const WIND_WORDS = [
  [2, 'calm'],
  [5, 'light breeze'],
  [9, 'breeze'],
  [15, 'strong wind'],
  [25, 'gale'],
]

const describeWind = speed => (WIND_WORDS.find(([limit]) => speed <= limit) ?? [25, 'gale'])[1]

const reduceMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function createControls({
  onPlay = () => {},
  onWind = () => {},
  onLabels = () => {},
  onYaw = () => {},
  onZoom = () => {},
  onReset = () => {},
  onBack = null,
} = {}) {
  const element = document.createElement('div')
  element.className = 'controls'
  element.dataset.reducedMotion = String(reduceMotion())
  element.innerHTML = `
    <button class="ctl ctl--play" type="button" data-act="play" aria-pressed="true">
      <span class="ctl-glyph" aria-hidden="true">❚❚</span>
      <span class="ctl-label">Pause</span>
    </button>
    <label class="ctl ctl--wind">
      <span class="ctl-tag">Wind</span>
      <input type="range" min="0" max="25" step="1" value="9" aria-label="Wind speed in metres per second">
      <output>9 m/s · breeze</output>
    </label>
    <div class="ctl-group" role="group" aria-label="View options">
      <button class="ctl" type="button" data-act="zoom-out" aria-label="Zoom out">−</button>
      <button class="ctl" type="button" data-act="zoom-in" aria-label="Zoom in">+</button>
      <button class="ctl" type="button" data-act="labels" aria-pressed="true">Labels</button>
      <button class="ctl" type="button" data-act="yaw" aria-pressed="false">Yaw 90°</button>
      <button class="ctl" type="button" data-act="reset">Reset view</button>
      <span class="ctl-hint">Left-drag to rotate · scroll to zoom · right-drag to pan</span>
      <button class="ctl ctl--back" type="button" data-act="back" hidden>← Back</button>
    </div>
  `

  const play = element.querySelector('[data-act="play"]')
  const range = element.querySelector('input[type="range"]')
  const output = element.querySelector('output')
  const back = element.querySelector('[data-act="back"]')
  let state = { playing: true, windSpeed: 9 }

  const paint = () => {
    const playing = state.playing
    play.setAttribute('aria-pressed', String(playing))
    play.querySelector('.ctl-glyph').textContent = playing ? '❚❚' : '▶'
    play.querySelector('.ctl-label').textContent = playing ? 'Pause' : 'Play'
    play.setAttribute('aria-label', playing ? 'Pause rotor' : 'Play rotor')
  }

  play.addEventListener('click', () => {
    state = { ...state, playing: !state.playing }
    paint()
    onPlay(state.playing)
  })

  range.addEventListener('input', () => {
    const windSpeed = Number(range.value)
    state = { ...state, windSpeed }
    output.textContent = `${windSpeed} m/s · ${describeWind(windSpeed)}`
    onWind(windSpeed)
  })

  const toggle = (act, handler) => {
    const button = element.querySelector(`[data-act="${act}"]`)
    button.addEventListener('click', () => {
      const next = button.getAttribute('aria-pressed') !== 'true'
      button.setAttribute('aria-pressed', String(next))
      handler(next)
    })
  }

  toggle('labels', onLabels)
  toggle('yaw', onYaw)

  element.querySelector('[data-act="zoom-in"]').addEventListener('click', () => onZoom(-1))
  element.querySelector('[data-act="zoom-out"]').addEventListener('click', () => onZoom(1))
  element.querySelector('[data-act="reset"]').addEventListener('click', onReset)
  back.addEventListener('click', () => onBack?.())

  const update = next => {
    state = { ...state, ...next }
    paint()
    if (next.windSpeed != null) {
      range.value = String(next.windSpeed)
      output.textContent = `${next.windSpeed} m/s · ${describeWind(next.windSpeed)}`
    }
    const setPressed = (act, value) =>
      element.querySelector(`[data-act="${act}"]`).setAttribute('aria-pressed', String(value))
    if (next.labels != null) setPressed('labels', next.labels)
    if (next.yawed != null) setPressed('yaw', next.yawed)
    if (next.stage != null) back.hidden = next.stage === 'exterior'
  }

  return { element, update }
}
