import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { exerciseName } from '../../lib/builtInNames'
import { activityLine } from '../../lib/activityStats'
import { keepTogether } from '../../lib/keepTogether'
import type { PendingPlace } from '../../lib/pendingSession'
import {
  activityHeadline,
  formatDay,
  formatDistance,
  formatKg,
  formatMetres,
  formatMinutes,
  formatVolume,
  gradeLabel,
  isOnFoot,
  minutesBetween,
  sportRecordGain,
  sportRecordValue,
  sportRecords,
  placeName,
  type Dashboard,
  type SavedSession,
  type SessionRecord,
} from '../../lib/tracker'
import { weekLine } from '../../lib/weekLine'
import GlowStone from '../finish/GlowStone'
import RowArrow from '../finish/RowArrow'
import SeeIsland from '../island/SeeIsland'
import Scene from '../scene/Scene'
import ReviewDialog from './ReviewDialog'
import ShareIcon from './ShareIcon'

type Props = {
  saved: SavedSession
  ratePlace: PendingPlace | null // the place, when you haven't rated it yet
  dashboard: Dashboard | null // your numbers with this session counted, once they answer
}

const STARS = [1, 2, 3, 4, 5]

// A new record, whatever it's of: "Bench press", "82.5 kg × 5", "+2.5 kg on your best"
type Win = { name: string; value?: string; gain: string }

// The screen once a session is saved: the stone shines, Pip jumps, and the sign shows your new record (or that it's saved).
// On the board: any more records, the session, which opens it, your week, the way to your island, a rating for a place you
// haven't rated yet, then Share to Stories and Done.
export default function SavedView({ saved, ratePlace, dashboard }: Props) {
  const { t } = useTranslation()
  const [ratingWith, setRatingWith] = useState<number | null>(null) // the star you tapped, while the review is open
  const [rated, setRated] = useState<number | null>(null)
  const bouldering = saved.type === 'bouldering'
  const onFoot = isOnFoot(saved.type)
  const activity = saved.type === 'activity'
  const system = saved.gradeSystem ?? 'bumpDots'
  const records = bouldering || onFoot || activity ? [] : saved.records
  const sportOnes = sportRecords(saved) // a run's, hike's, swim's or ride's

  // "+2.5 kg on your best", or "+1 rep at your best weight"
  function recordGain(record: SessionRecord) {
    const kg = Math.round((record.weightKg - record.previousWeightKg) * 100) / 100
    return kg > 0
      ? t('tracker.log.recordKg', { value: formatKg(kg) })
      : t('tracker.log.recordReps', { count: record.reps - record.previousReps })
  }

  // "Sun, Dec 6 · 54 min · 12 sets · 7.8 t lifted", "… · 9 sends · hardest 6 dots", or "… · 6.2 km · 412 m up",
  // or "… · 2 of 3 won · Doubles · Hard"
  const summary = [
    formatDay(saved.startedAt),
    ...(saved.endedAt ? [formatMinutes(minutesBetween(saved.startedAt, saved.endedAt))] : []),
    ...(onFoot
      ? [
          formatDistance(saved.distanceM ?? 0),
          ...(saved.elevationGainM ? [t('tracker.foot.climbUp', { climb: formatMetres(saved.elevationGainM) })] : []),
        ]
      : activity
      ? [activityHeadline(saved), activityLine(t, saved)].filter(Boolean)
      : bouldering
      ? [
          t('tracker.bouldering.sendCount', { count: saved.sends }),
          ...(saved.hardestSend ? [t('tracker.bouldering.hardestIs', { grade: gradeLabel(t, system, saved.hardestSend) })] : []),
        ]
      : [t('tracker.log.setCount', { count: saved.setsDone }), t('tracker.log.lifted', { volume: formatVolume(saved.volumeKg) })]),
  ].join(' · ')

  const wins: Win[] =
    bouldering && saved.climbRecord
      ? [
          {
            name: t('tracker.bouldering.firstGrade', { grade: gradeLabel(t, system, saved.climbRecord.grade) }),
            gain: t('tracker.bouldering.previousBest', { grade: gradeLabel(t, system, saved.climbRecord.previousBest) }),
          },
        ]
      : [
          ...sportOnes.map((record) => ({
            name: t(`tracker.foot.records.${record.kind}`),
            value: sportRecordValue(record.kind, record.value),
            gain: sportRecordGain(t, record),
          })),
          ...records.map((record) => ({
            name: exerciseName(record.exerciseId, record.name),
            value: t('tracker.log.setText', { weight: formatKg(record.weightKg), reps: record.reps }),
            gain: recordGain(record),
          })),
        ]
  // The sign has room for one; the others go on the board
  const [first, ...others] = wins
  const savedTitle = t('tracker.log.isSaved', { title: saved.title })

  return (
    <Scene
      look="glowstone saved"
      title={t('tracker.log.finishTitle')}
      back={{ to: '/dashboard', label: t('tracker.log.close'), long: t('tracker.log.close'), cross: true }}
    >
      <GlowStone mood="saved" />
      <div className="glowstone-board">
        <section role="status" className="cream glowstone-sign">
          {first ? (
            <>
              <p>{bouldering ? t('tracker.bouldering.newHardest') : t('tracker.log.recordsTitle', { count: wins.length })}</p>
              <h2 data-long={first.name.length > 20 || undefined} data-alone={first.value === undefined || undefined}>
                {first.name}
              </h2>
              {first.value && <strong data-long={first.value.length > 12 || undefined}>{first.value}</strong>}
              <p>{first.gain}</p>
            </>
          ) : (
            <h2 data-long={savedTitle.length > 24 || undefined} data-alone>
              {savedTitle}
            </h2>
          )}
        </section>

        <div className="cream glowstone-body">
          <div className="glowstone-sheet">
            {others.length > 0 && (
              <ul className="glowstone-more">
                {others.map((win) => (
                  <li key={win.name} className="glowstone-panel">
                    <span>{win.name}</span>
                    <b>{win.value}</b> <small>{win.gain}</small>
                  </li>
                ))}
              </ul>
            )}

            <Link to={`/dashboard/sessions/${saved.id}`} className="glowstone-panel glowstone-row">
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 7 10 16.5 5 12" />
                </svg>
              </i>
              <span>
                {/* Without a record the sign says it's saved already */}
                <b>{first ? savedTitle : saved.title}</b>
                <small>{keepTogether(summary)}</small>
                <small>{(onFoot || activity) && saved.visibility === 'public' ? t('tracker.foot.savedPublic') : t(`tracker.log.savedVisibility.${saved.visibility}`)}</small>
              </span>
              <RowArrow />
            </Link>

            {/* "That's 3 sessions this week, so your streak is now 7 weeks." */}
            {dashboard && <p className="glowstone-week">{weekLine(t, dashboard, 'saved')}</p>}

            <SeeIsland saved={saved} dashboard={dashboard} />

            {ratePlace && (
              <div className="glowstone-panel glowstone-rate">
                {rated === null ? (
                  <>
                    <p id="rate-place">{t('tracker.bouldering.rateAsk', { name: placeName(ratePlace) })}</p>
                    <div role="group" aria-labelledby="rate-place">
                      {STARS.map((star) => (
                        <button key={star} type="button" aria-label={t('tracker.review.stars', { count: star })} onClick={() => setRatingWith(star)}>
                          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                            <path d="m12 2.5 2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5Z" />
                          </svg>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p>{t('tracker.bouldering.rated', { name: placeName(ratePlace), stars: rated })}</p>
                )}
              </div>
            )}
          </div>

          <div className="glowstone-end">
            <Link to={`/dashboard/sessions/${saved.id}/share`} className="glowstone-other">
              <ShareIcon />
              {t('tracker.share.button')}
            </Link>
            <Link to="/dashboard" className="foot-review">
              {t('tracker.log.done')}
            </Link>
          </div>
        </div>
      </div>

      {ratingWith !== null && ratePlace && (
        <ReviewDialog
          board
          place={ratePlace}
          startStars={ratingWith}
          onSaved={(stars) => {
            setRatingWith(null)
            setRated(stars)
          }}
          onClose={() => setRatingWith(null)}
        />
      )}
    </Scene>
  )
}
