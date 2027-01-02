import { doneCount, nextSetIndex } from './liveLog'
import { counts, isValidSet, type PendingExercise, type PendingSession } from './pendingSession'
import type { SceneMove } from './pip/sceneMoves'
import type { Muscle } from './tracker'

// Pip's training yard, where you log a gym session (Part 178): what Pip does, and what the tall stone shows

const MOVES: Partial<Record<Muscle, SceneMove>> = { chest: 'press', shoulders: 'press', biceps: 'curl', triceps: 'curl', forearms: 'curl' }

// What Pip does goes by the exercise's main muscle, so any exercise has a move, also one you added yourself
export const yardMove = (exercise: PendingExercise | undefined): SceneMove => (exercise?.muscle && MOVES[exercise.muscle]) || 'lift'

// The stone has room for this many lights
const LIGHTS = 4

// One light per set, lit once it's done (or filled in, for a session done earlier). With more sets than lights they
// move along with you, so they never get smaller.
export function stoneLights(mode: PendingSession['mode'], exercise: PendingExercise) {
  const lit = exercise.sets.map((set) => counts(mode, set) && (mode === 'live' || isValidSet(set)))
  const next = mode === 'live' ? nextSetIndex(exercise) : -1
  const last = Math.max(0, lit.length - LIGHTS)
  const first = next === -1 ? last : Math.min(last, Math.max(0, next - 2))
  return { first, lights: lit.slice(first, first + LIGHTS), done: mode === 'live' ? doneCount(exercise) : lit.filter(Boolean).length, total: lit.length }
}
