import i18n from '../i18n'
import en from '../locales/en.json'

// The built-in exercises (ids 1 to 80, Data/StarterExercises.cs in the API) and the Push, Pull and Leg
// day templates come from the API in English. The site shows them in the reader's language: en.json
// and zh.json have each name under exerciseNames (by id) and starterWorkouts. Exercises and workouts a
// member made, and session titles, are their own words, so they're shown as they were typed.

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
function exerciseNameByName(name: string): string {
  const id = idByName.get(name)
  return id ? i18n.t(`exerciseNames.${id}`, { defaultValue: name }) : name
}

// A starter template's name (Push day) in the reader's language
export function starterName(name: string): string {
  const key = starterByName.get(name)
  return key ? i18n.t(`starterWorkouts.${key}`, { defaultValue: name }) : name
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

// Goes through a reply from the API and puts built-in exercise names in the reader's language. An
// exercise is anything with a name and an exerciseId (in workouts, sessions, records and the public
// tracker), or an id and isOwn: false (the exercise list); the English name stays in nameEn, so
// search finds an exercise in either language. In English nothing changes. Like an API resource in
// Laravel that formats the model on its way out, but on the way in.
export function localizeBuiltIns<T>(data: T): T {
  if (!i18n.language || i18n.language === 'en') return data
  return walk(data as Json) as T
}

function walk(value: Json): Json {
  if (Array.isArray(value)) return value.map(walk)
  if (value === null || typeof value !== 'object') return value

  const out: { [key: string]: Json } = {}
  for (const [key, child] of Object.entries(value)) {
    out[key] =
      key === 'exerciseNames' && Array.isArray(child)
        ? child.map((name) => (typeof name === 'string' ? exerciseNameByName(name) : name))
        : walk(child)
  }

  const id = typeof value.exerciseId === 'number' ? value.exerciseId : value.isOwn === false && typeof value.id === 'number' ? value.id : null
  if (id !== null && typeof value.name === 'string') {
    const name = exerciseName(id, value.name)
    if (name !== value.name) {
      out.name = name
      out.nameEn = value.name
    }
  }
  return out
}
