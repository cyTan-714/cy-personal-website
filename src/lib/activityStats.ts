import type { TFunction } from 'i18next'
import { gamesWon, type ActivityParts } from './activities'
import { formatMetres, formatMinutes, formatPace100, formatSpeed, minutesBetween, secondsBetween, sportDistance } from './tracker'

// What the wrap-up, a session's page and the feed say about a session of another sport, in one place.
// It takes a saved session, or the parts of one you're about to save.
export type ActivityFacts = ActivityParts & {
  startedAt: string
  endedAt: string | null
  distanceM?: number | null
  elevationGainM?: number | null
}

export type ActivityStat = { label: string; value: string }

// Up to three numbers that matter most for the sport. What wasn't counted is left out, and a session
// with nothing counted shows how long it was.
export function activityStats(t: TFunction, session: ActivityFacts): ActivityStat[] {
  const { sport, details, distanceM } = session
  const seconds = session.endedAt ? secondsBetween(session.startedAt, session.endedAt) : 0
  const stats: ActivityStat[] = []
  const add = (label: string, value: string | null | undefined) => {
    if (value) stats.push({ label, value })
  }

  if (sport === 'badminton' && details?.games && details.games.length > 0) {
    const { games } = details
    const you = games.reduce((sum, game) => sum + game.you, 0)
    const them = games.reduce((sum, game) => sum + game.them, 0)
    add(t('tracker.activity.stats.games'), String(games.length))
    add(t('tracker.activity.stats.won'), String(gamesWon(games)))
    add(t('tracker.activity.stats.points'), `${you}–${them}`)
  } else if (sport === 'muayThai' && details?.rounds) {
    add(t('tracker.activity.stats.rounds'), String(details.rounds))
    if (details.roundMinutes) {
      add(t('tracker.activity.stats.roundLength'), formatMinutes(details.roundMinutes))
      add(t('tracker.activity.stats.roundsTime'), formatMinutes(details.rounds * details.roundMinutes))
    }
  } else if (distanceM) {
    add(t('tracker.activity.stats.distance'), sportDistance(sport, distanceM))
    if (sport === 'swimming') {
      add(t('tracker.activity.stats.per100'), formatPace100(distanceM, seconds))
      add(t('tracker.activity.stats.laps'), details?.laps ? String(details.laps) : null)
    } else {
      add(t('tracker.activity.stats.speed'), formatSpeed(distanceM, seconds))
      add(t('tracker.activity.stats.climb'), typeof session.elevationGainM === 'number' ? formatMetres(session.elevationGainM) : null)
    }
  }

  if (stats.length === 0 && session.endedAt) {
    add(t('tracker.activity.stats.length'), formatMinutes(minutesBetween(session.startedAt, session.endedAt)))
  }
  return stats
}

// What it was, in words: "Doubles · Moderate", "25 m pool · Freestyle", "Pads, Clinch · Hard". Empty
// when there's nothing to say, such as in a summary.
export function activityLine(t: TFunction, { details, effort }: ActivityParts) {
  const list = (words: string[]) => words.join(t('tracker.activity.listComma'))
  const parts: string[] = []
  if (details?.format) parts.push(t(`tracker.activity.formats.${details.format}`))
  if (details?.pool) parts.push(t(`tracker.activity.pools.${details.pool}`))
  if (details?.stroke) parts.push(t(`tracker.activity.strokes.${details.stroke}`))
  if (details?.work && details.work.length > 0) parts.push(list(details.work.map((work) => t(`tracker.activity.works.${work}`))))
  if (details?.ride) parts.push(t(`tracker.activity.rides.${details.ride}`))
  if (details?.style) parts.push(t(`tracker.activity.styles.${details.style}`))
  if (details?.focus && details.focus.length > 0) parts.push(list(details.focus.map((focus) => t(`tracker.activity.focuses.${focus}`))))
  if (effort) parts.push(t(`tracker.activity.efforts.${effort}`))
  return parts.join(' · ')
}
