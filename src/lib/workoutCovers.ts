// A workout's cover: the anatomy picture on its card on the Workouts page, in public/images/workouts.
// The API keeps only the key (Data/WorkoutCovers.cs in CyPersonalWebsite.Api has the same list).
// Add to both, and never rename or take away a key that's in use: a key this list doesn't know
// shows a plain card.
export const WORKOUT_COVERS = ['chest', 'back', 'legs', 'glutes', 'arms', 'core', 'shoulders', 'fullbody'] as const

export type WorkoutCover = (typeof WORKOUT_COVERS)[number]

export function isWorkoutCover(value: string | null | undefined): value is WorkoutCover {
  return (WORKOUT_COVERS as readonly string[]).includes(value ?? '')
}

export const coverImage = (cover: WorkoutCover) => `/images/workouts/${cover}.webp`

// Which part of each picture stays in view when the card crops it. Whole class names, so Tailwind
// finds them here.
export const coverFocus: Record<WorkoutCover, string> = {
  chest: 'object-[center_30%]',
  back: 'object-[center_35%]',
  legs: 'object-[center_35%]',
  glutes: 'object-[center_20%]',
  arms: 'object-[center_30%]',
  core: 'object-[center_30%]',
  shoulders: 'object-[center_30%]',
  fullbody: 'object-[center_18%]',
}
