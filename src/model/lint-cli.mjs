import { parts } from '../data/parts.js'
import { players } from '../data/players.js'
import { validateContent } from './validate.js'

const EXPECTED_PARTS = 24
const MIN_RECURRING = 8

const { errors } = validateContent({ parts, players, minRecurring: MIN_RECURRING })
if (parts.length !== EXPECTED_PARTS) {
  errors.push(`content: expected ${EXPECTED_PARTS} parts, found ${parts.length}`)
}

if (errors.length > 0) {
  for (const error of errors) console.error(`lint: ${error}`)
  console.error(`lint: ${errors.length} problem(s)`)
  process.exit(1)
}

const recurring = parts.filter(
  part => part.recurrence === 'recurring' || part.recurrence === 'both'
).length
console.log(`content ok: ${parts.length} parts, ${recurring} recurring, ${Object.keys(players).length} players`)
