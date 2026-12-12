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
  onExplode = () => {},
  onXray = () => {},
  onLabels = () => {},
  onYaw = () => {},
  onView = () => {},
  onReset = () => {},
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
      <button class="ctl" type="button" data-act="explode" aria-pressed="false">Explode</button>
      <button class="ctl" type="button" data-act="xray" aria-pressed="false">X-ray</button>
      <button class="ctl" type="button" data-act="labels" aria-pressed="true">Labels</button>
      <button class="ctl" type="button" data-act="yaw" aria-pressed="false">Yaw 90°</button>
    </div>
    <div class="ctl-group" role="group" aria-label="Camera presets">
      <button class="ctl" type="button" data-view="whole">Whole machine</button>
      <button class="ctl" type="button" data-view="nacelle">Nacelle detail</button>
      <button class="ctl" type="button" data-act="reset">Reset</button>
    </div>
  `

  const play = element.querySelector('[data-act="play"]')
  const range = element.querySelector('input[type="range"]')
  const output = element.querySelector('output')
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

  element.querySelector('[data-act="explode"]').addEventListener('click', () => {
    const next = element.querySelector('[data-act="explode"]').getAttribute('aria-pressed') !== 'true'
    element.querySelector('[data-act="explode"]').setAttribute('aria-pressed', String(next))
    onExplode(next)
  })

  element.querySelector('[data-act="xray"]').addEventListener('click', () => {
    const next = element.querySelector('[data-act="xray"]').getAttribute('aria-pressed') !== 'true'
    element.querySelector('[data-act="xray"]').setAttribute('aria-pressed', String(next))
    onXray(next)
  })

  element.querySelector('[data-act="labels"]').addEventListener('click', () => {
    const next = element.querySelector('[data-act="labels"]').getAttribute('aria-pressed') !== 'true'
    element.querySelector('[data-act="labels"]').setAttribute('aria-pressed', String(next))
    onLabels(next)
  })

  element.querySelector('[data-act="yaw"]').addEventListener('click', () => {
    const button = element.querySelector('[data-act="yaw"]')
    const next = button.getAttribute('aria-pressed') !== 'true'
    button.setAttribute('aria-pressed', String(next))
    onYaw(next)
  })

  for (const button of element.querySelectorAll('[data-view]')) {
    button.addEventListener('click', () => onView(button.dataset.view))
  }

  element.querySelector('[data-act="reset"]').addEventListener('click', () => onReset())

  const update = next => {
    state = { ...state, ...next }
    paint()
    if (next.windSpeed != null) {
      range.value = String(next.windSpeed)
      output.textContent = `${next.windSpeed} m/s · ${describeWind(next.windSpeed)}`
    }
    const setPressed = (act, value) =>
      element.querySelector(`[data-act="${act}"]`).setAttribute('aria-pressed', String(value))
    if (next.exploded != null) setPressed('explode', next.exploded)
    if (next.xray != null) setPressed('xray', next.xray)
    if (next.labels != null) setPressed('labels', next.labels)
    if (next.yawed != null) setPressed('yaw', next.yawed)
  }

  return { element, update }
}
