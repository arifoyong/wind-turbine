const RATED_WIND = 12
const MAX_RPM = 12
const YAW_RATE = 0.35
const MAX_PITCH = (25 * Math.PI) / 180

const clampWind = wind => {
  if (!Number.isFinite(wind)) return 0
  return Math.min(25, Math.max(0, wind))
}

/**
 * Advance the rotor, yaw and pitch for one frame. Pure: same input, same output.
 * Rotor speed ramps to rated at 12 m/s and holds; blades feather above rated.
 */
export function stepMotion(state, dt, { windSpeed = 0, playing = true, yawTarget = 0 } = {}) {
  const wind = clampWind(windSpeed)
  const step = Number.isFinite(dt) && dt > 0 ? dt : 0

  if (!playing) return { ...state }

  const rpm = Math.min(MAX_RPM, wind)
  const omega = (rpm * Math.PI * 2) / 60
  const rotorAngle = (state.rotorAngle + omega * step) % (Math.PI * 2)

  const pitchAngle =
    wind <= RATED_WIND ? 0 : ((wind - RATED_WIND) / (25 - RATED_WIND)) * MAX_PITCH

  const target = Number.isFinite(yawTarget) ? yawTarget : 0
  const delta = target - state.yawAngle
  const maxDelta = YAW_RATE * step
  const yawAngle = state.yawAngle + Math.max(-maxDelta, Math.min(maxDelta, delta))

  return { rotorAngle, yawAngle, pitchAngle }
}
