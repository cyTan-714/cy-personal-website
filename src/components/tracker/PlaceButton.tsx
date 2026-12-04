import { useTranslation } from 'react-i18next'
import type { PendingPlace } from '../../lib/pendingSession'
import { placeName, type GradeSystem } from '../../lib/tracker'
import { plainTile } from '../layoutStyles'

type Props = {
  place: PendingPlace | null
  system: GradeSystem // the grade system the problems are logged in
  onClick: () => void // opens the place chooser
}

// Where a bouldering session is, and the grade system its problems are in. Tap it to change the
// place. Logging a session and changing a saved one share it.
export default function PlaceButton({ place, system, onClick }: Props) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${plainTile} flex w-full max-w-2xl items-center gap-3 px-4 py-3 text-left transition hover:border-slate-300 dark:hover:border-slate-700`}
    >
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900 dark:text-white">
          {place ? placeName(place) : t('tracker.bouldering.noPlace')}
        </span>
        <span className="block text-sm text-slate-500 dark:text-slate-400">
          {t(`tracker.grading.${system}`)} · {t('tracker.bouldering.tapToChange')}
        </span>
      </span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  )
}
