import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useScreen } from '../../hooks/useScreen'
import { dayLabel, formatDate, formatWeight, type WeighIn, type WeightOverview } from '../../lib/tracker'
import { formError } from '../formStyles'

// How many weigh-ins the board shows before "Show all": as many as fit without a long scroll
const FEW = { computer: 8, phone: 6 }

type Props = {
  overview: WeightOverview
  onEdit: (entry: WeighIn) => void
  onDelete: (date: string) => Promise<void>
}

// The board under the picture: your last weigh-ins with their 7-day averages, to change or delete, and one button for
// all of them. The chart's numbers, readable without pointing at it.
export default function RecentWeighIns({ overview, onEdit, onDelete }: Props) {
  const { t } = useTranslation()
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const few = useScreen() === 'desk' ? FEW.computer : FEW.phone
  const newestFirst = [...overview.entries].reverse()
  const shown = all ? newestFirst : newestFirst.slice(0, few)
  const { goal } = overview

  async function remove(date: string) {
    setDeleting(true)
    setError(null)
    try {
      await onDelete(date)
      setConfirmDelete(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section aria-labelledby="recent-weigh-ins" className="weigh-recent">
      <div className="weigh-board">
        <div aria-hidden="true" className="weigh-board-garden" />
        <div className="weigh-board-head">
          <h2 id="recent-weigh-ins">{t('tracker.weight.recent')}</h2>
          {goal && (
            <p>
              {t('tracker.weight.started', {
                weight: formatWeight(goal.startKg),
                date: formatDate(goal.startDate, { day: 'numeric', month: 'short' }),
              })}
              {goal.targetDate &&
                ` · ${t('tracker.weight.by', { date: formatDate(goal.targetDate, { day: 'numeric', month: 'short', year: 'numeric' }) })}`}
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className={`mt-3 ${formError}`}>
            {error}
          </p>
        )}
        {shown.length === 0 ? (
          <p className="mt-3 text-sm">{t('tracker.weight.noEntries')}</p>
        ) : (
          <>
            {/* The words over the numbers, once for each column of weigh-ins; every row says them to screen readers */}
            <div aria-hidden="true" className="weigh-board-names">
              {shown.slice(0, 2).map((entry) => (
                <p key={entry.date} className="weigh-board-row">
                  <span />
                  <span>{t('tracker.weight.weightColumn')}</span>
                  <span>{t('tracker.weight.averageShort')}</span>
                </p>
              ))}
            </div>
            <ul>
              {shown.map((entry) => (
                <li key={entry.date}>
                  {confirmDelete === entry.date ? (
                    <div className="py-3">
                      <p className="text-sm">{t('tracker.weight.deleteConfirm', { day: dayLabel(entry.date) })}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" disabled={deleting} onClick={() => remove(entry.date)} className="weigh-board-button">
                          {t('tracker.weight.deleteYes')}
                        </button>
                        <button type="button" autoFocus onClick={() => setConfirmDelete(null)} className="weigh-board-button">
                          {t('tracker.weight.deleteNo')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button type="button" onClick={() => onEdit(entry)} className="weigh-board-row">
                        <span>{dayLabel(entry.date)}</span>
                        <b>{t('tracker.weight.pointValue', { weight: formatWeight(entry.weightKg) })}</b>
                        <span>
                          <span className="sr-only">{t('tracker.weight.averageColumn')} </span>
                          {formatWeight(entry.averageKg)}
                        </span>
                        <span className="sr-only">{t('tracker.weight.editHint')}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={t('tracker.weight.delete', { day: dayLabel(entry.date) })}
                        onClick={() => setConfirmDelete(entry.date)}
                        className="weigh-board-bin"
                      >
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="M19 6l-1 14H6L5 6" />
                        </svg>
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
            {newestFirst.length > few && (
              <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="weigh-board-button weigh-board-all">
                {all ? t('tracker.weight.showFewer') : t('tracker.weight.showAll', { count: newestFirst.length })}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
