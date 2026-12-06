import { useTranslation } from 'react-i18next'
import type { PendingClimb } from '../../lib/pendingSession'
import { formatTime, gradeLabel, type GradeSystem } from '../../lib/tracker'
import { plainTile } from '../layoutStyles'
import { holdSwatch } from './holdColours'

type Props = {
  climbs: PendingClimb[] // in the order to show them
  system: GradeSystem
  // Tapping a problem opens it, to change or remove it. Left out, the list is only to read.
  onOpen?: (id: string) => void
}

const row = 'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left'

// The problems of a bouldering session: the grade with its hold colour, how it went and the note.
// Logging a session, a saved session's page and changing a saved session share it.
export default function ProblemList({ climbs, system, onOpen }: Props) {
  const { t } = useTranslation()

  // "Flash", "Sent in 3 attempts" or "Not yet · 4 attempts"
  function outcome(climb: PendingClimb) {
    if (climb.sent && climb.attempts === 1) return t('tracker.bouldering.flash')
    return climb.sent
      ? t('tracker.bouldering.sentIn', { count: climb.attempts })
      : t('tracker.bouldering.notYet', { count: climb.attempts })
  }

  return (
    <ul className={`${plainTile} mt-2 divide-y divide-slate-200 dark:divide-slate-800`}>
      {climbs.map((climb) => {
        const flash = climb.sent && climb.attempts === 1
        const content = (
          <>
            <span className="inline-flex h-8 min-w-14 shrink-0 items-center gap-1.5 rounded-lg bg-slate-100 px-2 font-display text-sm font-semibold text-slate-900 dark:bg-slate-800 dark:text-white">
              <span
                aria-hidden="true"
                className={`size-2.5 shrink-0 rounded-full ${climb.holdColour ? holdSwatch[climb.holdColour] : 'border border-dashed border-slate-400'}`}
              />
              <span aria-hidden="true">{climb.grade}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="sr-only">
                {gradeLabel(t, system, climb.grade)}
                {climb.holdColour ? `, ${t('tracker.bouldering.holds', { colour: t(`tracker.holdColours.${climb.holdColour}`) })}` : ''}
                :{' '}
              </span>
              <span className="block text-sm text-slate-900 dark:text-white">{outcome(climb)}</span>
              {climb.note && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{climb.note}</span>}
              {onOpen && <span className="sr-only"> {t('tracker.bouldering.tapToChangeProblem')}</span>}
            </span>
            {climb.loggedAt && (
              <span className="shrink-0 text-[13px] text-slate-500 tabular-nums dark:text-slate-400">{formatTime(climb.loggedAt)}</span>
            )}
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`shrink-0 ${flash ? 'text-amber-500' : climb.sent ? 'text-accent-700 dark:text-accent-400' : 'text-slate-400'}`}
            >
              {flash ? (
                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
              ) : climb.sent ? (
                <path d="M20 6 9 17l-5-5" />
              ) : (
                <circle cx="12" cy="12" r="8" />
              )}
            </svg>
          </>
        )
        return (
          <li key={climb.id}>
            {onOpen ? (
              <button type="button" onClick={() => onOpen(climb.id)} className={row}>
                {content}
              </button>
            ) : (
              <div className={row}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
