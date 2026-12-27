import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { exerciseName } from '../../lib/builtInNames'
import { activityLine } from '../../lib/activityStats'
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
import SeeIsland from '../island/SeeIsland'
import ReviewDialog from './ReviewDialog'
import ShareIcon from './ShareIcon'
import { bigAccentButton } from './trackerStyles'

type Props = {
  saved: SavedSession
  ratePlace: PendingPlace | null // the place, when you haven't rated it yet
  dashboard: Dashboard | null // your numbers with this session counted, once they answer
}

const STARS = [1, 2, 3, 4, 5]

const recordGainClass = 'text-[15px] font-semibold text-accent-700 dark:text-accent-300'

// The screen once a session is saved, top to bottom: your new records (if any), the session in a
// card that opens it, your week, the way to your island, a rating for a place you haven't rated yet, then
// Share to Stories and Done. A session without records starts at its card.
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
  const hasRecords = records.length > 0 || sportOnes.length > 0 || (bouldering && saved.climbRecord !== null)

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

  const savedTitle = t('tracker.log.isSaved', { title: saved.title })
  // The page's heading is the first big thing on it: the record, or else the session's card
  const TitleTag = hasRecords ? 'h2' : 'h1'

  return (
    <div className="flex flex-col max-sm:min-h-[calc(100dvh-4.5rem)] sm:max-w-md">
      <meta name="robots" content="noindex" />
      <Link
        to="/dashboard"
        aria-label={t('tracker.log.close')}
        className="-mt-3 -ml-2 inline-flex size-11 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </Link>

      <div role="status" className="flex flex-1 flex-col items-center pt-2 text-center">
        {hasRecords && (
          <>
            <span aria-hidden="true" className="flex size-21 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-500/45 ring-inset dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/40">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
            </span>
            {sportOnes.length === 1 ? (
              <>
                <p className="mt-4 text-xs font-bold tracking-[0.12em] text-amber-800 uppercase dark:text-amber-300">
                  {t('tracker.log.recordsTitle', { count: 1 })}
                </p>
                <h1 className="mt-1 text-lg font-medium text-slate-900 dark:text-white">{t(`tracker.foot.records.${sportOnes[0].kind}`)}</h1>
                <p className="font-display text-5xl leading-tight font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                  {sportRecordValue(sportOnes[0].kind, sportOnes[0].value)}
                </p>
                <p className={`mt-1 ${recordGainClass}`}>{sportRecordGain(t, sportOnes[0])}</p>
              </>
            ) : sportOnes.length > 1 ? (
              <>
                <h1 className="mt-4 text-xs font-bold tracking-[0.12em] text-amber-800 uppercase dark:text-amber-300">
                  {t('tracker.log.recordsTitle', { count: sportOnes.length })}
                </h1>
                <ul className="mt-3 w-full space-y-2 text-left">
                  {sportOnes.map((record) => (
                    <li key={record.kind} className="rounded-2xl bg-amber-50 px-4 py-2.5 dark:bg-amber-400/10">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{t(`tracker.foot.records.${record.kind}`)}</p>
                      <p className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">{sportRecordValue(record.kind, record.value)}</span>
                        <span className="text-sm font-semibold text-accent-700 dark:text-accent-300">{sportRecordGain(t, record)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : bouldering && saved.climbRecord ? (
              <>
                <p className="mt-4 text-xs font-bold tracking-[0.12em] text-amber-800 uppercase dark:text-amber-300">
                  {t('tracker.bouldering.newHardest')}
                </p>
                <h1 className="mt-1 font-display text-[44px] leading-tight font-bold tracking-tight text-slate-900 dark:text-white">
                  {t('tracker.bouldering.firstGrade', { grade: gradeLabel(t, system, saved.climbRecord.grade) })}
                </h1>
                <p className={`mt-1 ${recordGainClass}`}>
                  {t('tracker.bouldering.previousBest', { grade: gradeLabel(t, system, saved.climbRecord.previousBest) })}
                </p>
              </>
            ) : records.length === 1 ? (
              <>
                <p className="mt-4 text-xs font-bold tracking-[0.12em] text-amber-800 uppercase dark:text-amber-300">
                  {t('tracker.log.recordsTitle', { count: 1 })}
                </p>
                <h1 className="mt-1 text-lg font-medium text-slate-900 dark:text-white">{exerciseName(records[0].exerciseId, records[0].name)}</h1>
                <p className="font-display text-5xl leading-tight font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                  {t('tracker.log.setText', { weight: formatKg(records[0].weightKg), reps: records[0].reps })}
                </p>
                <p className={`mt-1 ${recordGainClass}`}>{recordGain(records[0])}</p>
              </>
            ) : (
              <>
                <h1 className="mt-4 text-xs font-bold tracking-[0.12em] text-amber-800 uppercase dark:text-amber-300">
                  {t('tracker.log.recordsTitle', { count: records.length })}
                </h1>
                <ul className="mt-3 w-full space-y-2 text-left">
                  {records.map((record) => (
                    <li key={record.exerciseId} className="rounded-2xl bg-amber-50 px-4 py-2.5 dark:bg-amber-400/10">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{exerciseName(record.exerciseId, record.name)}</p>
                      <p className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                          {t('tracker.log.setText', { weight: formatKg(record.weightKg), reps: record.reps })}
                        </span>
                        <span className="text-sm font-semibold text-accent-700 dark:text-accent-300">{recordGain(record)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}

        <Link
          to={`/dashboard/sessions/${saved.id}`}
          className={`${hasRecords ? 'mt-6' : 'mt-2'} block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-left transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700`}
        >
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-300">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <TitleTag className="text-base font-semibold text-slate-900 dark:text-white">{savedTitle}</TitleTag>
              <p className="text-[13px] text-slate-500 dark:text-slate-400">{summary}</p>
            </div>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </div>
          <p className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2.5 text-[13px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            {(onFoot || activity) && saved.visibility === 'public' ? t('tracker.foot.savedPublic') : t(`tracker.log.savedVisibility.${saved.visibility}`)}
          </p>
        </Link>

        {/* "That's 3 sessions this week, so your streak is now 7 weeks." */}
        {dashboard && <p className="mt-3.5 text-sm text-slate-600 dark:text-slate-300">{weekLine(t, dashboard, 'saved')}</p>}

        <SeeIsland saved={saved} dashboard={dashboard} />

        {ratePlace &&
          (rated === null ? (
            <div className="mt-4 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
              <p id="rate-place" className="font-medium text-slate-900 dark:text-white">
                {t('tracker.bouldering.rateAsk', { name: placeName(ratePlace) })}
              </p>
              <div role="group" aria-labelledby="rate-place" className="mt-1 flex justify-center gap-1">
                {STARS.map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={t('tracker.review.stars', { count: star })}
                    onClick={() => setRatingWith(star)}
                    className="inline-flex size-11 items-center justify-center rounded-xl text-slate-300 transition hover:text-amber-400 dark:text-slate-600"
                  >
                    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                      <path d="m12 2.5 2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5Z" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{t('tracker.bouldering.rated', { name: placeName(ratePlace), stars: rated })}</p>
          ))}
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <Link
          to={`/dashboard/sessions/${saved.id}/share`}
          className="flex min-h-13 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-base font-semibold text-slate-900 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
        >
          <ShareIcon />
          {t('tracker.share.button')}
        </Link>
        <Link to="/dashboard" className={bigAccentButton}>
          {t('tracker.log.done')}
        </Link>
      </div>

      {ratingWith !== null && ratePlace && (
        <ReviewDialog
          place={ratePlace}
          startStars={ratingWith}
          onSaved={(stars) => {
            setRatingWith(null)
            setRated(stars)
          }}
          onClose={() => setRatingWith(null)}
        />
      )}
    </div>
  )
}
