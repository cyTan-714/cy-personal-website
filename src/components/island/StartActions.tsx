import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useSessionClock } from '../../hooks/useSessionClock'
import { useStartSession } from '../../hooks/useStartSession'
import { pendingTitle, resumePath, type PendingSession } from '../../lib/pendingSession'
import { sessionProgress } from '../../lib/sessionProgress'
import type { WorkoutListItem } from '../../lib/tracker'
import { workoutLine } from '../../lib/upNext'
import { accentButton } from '../buttonStyles'
import { boardEyebrow, boardLine, boardTitle } from './boardStyles'

// What you can start from Pip's Home: some words and a button. The place card (PlaceCard) shows them beside each
// other. On the painted sign (NextSign, Part 139) they stand under each other, in the sign's own sizes (sign-next in
// index.css), with less to say because the board is small.

const words = (sign: boolean) => ({
  box: sign ? 'sign-words' : 'min-w-0 flex-1',
  eyebrow: sign ? 'sign-title' : boardEyebrow,
  title: sign ? 'sign-number' : boardTitle,
  line: sign ? 'sign-line' : boardLine,
  button: `${accentButton} first-glow ${sign ? 'sign-button' : 'min-h-12 shrink-0'}`,
  id: sign ? 'sign-next' : undefined, // names the sign for a screen reader
})

// Opens the page where you pick what to log, or with onLog the start sheet of a place
export function LogButton({ sign = false, onLog }: { sign?: boolean; onLog?: () => void }) {
  const { t } = useTranslation()
  if (!onLog) {
    return (
      <Link to="/dashboard/log" className={words(sign).button}>
        {t('tracker.island.log')}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onLog} aria-haspopup="dialog" className={words(sign).button}>
      {t('tracker.island.log')}
    </button>
  )
}

// The workout you did longest ago, or a way to log anything when you have no workouts
export function UpNext({ sign = false, workout }: { sign?: boolean; workout: WorkoutListItem | null }) {
  const { t } = useTranslation()
  const { start, startingId, error } = useStartSession()
  const starting = startingId !== null
  const look = words(sign)

  if (!workout) {
    return (
      <>
        <div className={look.box}>
          <p id={look.id} className={look.eyebrow}>
            {t('tracker.start.upNext')}
          </p>
          <p className={look.title}>{t('tracker.logSession')}</p>
          <Link
            to="/dashboard/workouts/new"
            className={sign ? 'sign-line sign-link' : '-my-2.5 inline-flex min-h-11 items-center text-[13px] text-(--sign-ink-2) underline underline-offset-2'}
          >
            {t('tracker.island.orMake')}
          </Link>
        </div>
        <LogButton sign={sign} />
      </>
    )
  }

  function line(workout: WorkoutListItem) {
    if (starting) return t('tracker.log.starting')
    return sign ? t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length }) : workoutLine(t, workout)
  }

  return (
    <>
      <div className={look.box}>
        <p id={look.id} className={look.eyebrow}>
          {t('tracker.start.upNext')}
        </p>
        <p className={look.title} title={sign ? workout.name : undefined}>
          {workout.name}
        </p>
        {error ? (
          <p role="alert" className={sign ? 'sign-line sign-error' : 'mt-0.5 text-[13px] leading-snug font-medium text-red-800'}>
            {error}
          </p>
        ) : (
          <p className={look.line}>{line(workout)}</p>
        )}
      </div>
      <button
        type="button"
        disabled={starting}
        onClick={() => start('live', workout)}
        aria-label={t('tracker.workouts.startLabel', { name: workout.name })}
        className={look.button}
      >
        {t('tracker.workouts.start')}
      </button>
    </>
  )
}

// A session in progress comes first, at every place
export function Continue({ sign = false, session }: { sign?: boolean; session: PendingSession }) {
  const { t } = useTranslation()
  const clock = useSessionClock(session)
  const look = words(sign)
  return (
    <>
      <div className={look.box}>
        <p id={look.id} className={look.eyebrow}>
          {sessionProgress(t, session)}
        </p>
        <p className={look.title}>{pendingTitle(session)}</p>
        {clock && <p className={`${look.line} tabular-nums`}>{clock}</p>}
      </div>
      <Link to={resumePath(session)} className={look.button}>
        {t('tracker.log.continue')}
      </Link>
    </>
  )
}
