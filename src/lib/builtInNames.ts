import i18n from '../i18n'
import en from '../locales/en.json'

// The built-in exercises (ids 1 to 80, Data/StarterExercises.cs in the API) and the Push, Pull and Leg
// day templates come from the API in English. The site shows them in the reader's language: en.json
// and zh.json have each name under exerciseNames (by id) and starterWorkouts. Exercises and workouts a
// member made, and session titles, are their own words, so they're shown as they were typed.
// Names stay in English in the data and are translated where they're drawn, so a page already open
// follows a language switch (components re-render through useTranslation); like a Blade view calling
// __() at render time rather than the controller storing translated text.

type ExerciseId = keyof typeof en.exerciseNames
type StarterKey = keyof typeof en.starterWorkouts

// Ids up to 999 are kept for built-in exercises; the ones members add start at 1000
const LAST_BUILT_IN_ID = 999

const idByName = new Map(Object.entries(en.exerciseNames).map(([id, name]) => [name, id as ExerciseId]))
const starterByName = new Map(Object.entries(en.starterWorkouts).map(([key, name]) => [name, key as StarterKey]))

const isBuiltIn = (id: number): boolean => id <= LAST_BUILT_IN_ID && String(id) in en.exerciseNames

// A built-in exercise's name in the reader's language; anything else as it is
export function exerciseName(id: number, name: string): string {
  if (!isBuiltIn(id)) return name
  return i18n.t(`exerciseNames.${String(id) as ExerciseId}`, { defaultValue: name })
}

// Same, for the lists that only carry names (a workout's exerciseNames)
export function builtInName(name: string): string {
  const id = idByName.get(name)
  return id ? i18n.t(`exerciseNames.${id}`, { defaultValue: name }) : name
}

// A starter template's name (Push day) in the reader's language
export function starterName(name: string): string {
  const key = starterByName.get(name)
  return key ? i18n.t(`starterWorkouts.${key}`, { defaultValue: name }) : name
}
