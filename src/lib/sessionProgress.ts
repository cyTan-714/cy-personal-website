import type { TFunction } from 'i18next'
import { counts, type PendingSession } from './pendingSession'

// How far a session in progress has got, in words, for the resume bar and Home's island card:
// "In progress · 5 of 12 sets done"
export function sessionProgress(t: TFunction, session: PendingSession) {
  if (session.reviewing) return t('tracker.log.readyToSave')
  if (session.mode === 'past') return t('tracker.log.beingAdded')
  const inProgress = t('tracker.resumeBar.inProgress')
  if (session.type === 'bouldering') {
    const problems = session.climbs.length
    return problems > 0 ? `${inProgress} · ${t('tracker.resumeBar.problems', { count: problems })}` : inProgress
  }
  let all = 0
  let done = 0
  for (const exercise of session.exercises) {
    all += exercise.sets.length
    done += exercise.sets.filter((set) => counts(session.mode, set)).length
  }
  return all > 0 ? `${inProgress} · ${t('tracker.resumeBar.setsDone', { done, count: all })}` : inProgress
}
