import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { placeOf } from '../../lib/island/kinds'
import { PLACE_ON_MAP } from '../../lib/island/map'
import { nextMoment, recordLine, type JustSaved } from '../../lib/island/moments'
import type { Dashboard, SavedSession } from '../../lib/tracker'
import PlaceIcon from './PlaceIcon'

type Props = {
  saved: SavedSession
  dashboard: Dashboard | null // with this session counted; null until it answers
}

// The way from a saved session to the island (Part 137). It opens where something is about to happen, or else at
// the place you trained at, where Pip cheers. What's new is not said yet, only that there is something.
export default function SeeIsland({ saved, dashboard }: Props) {
  const { t } = useTranslation()
  const island = dashboard?.island
  const trainedAt = placeOf(saved.type, saved.sport)
  const next = dashboard && nextMoment(t, dashboard, island?.unseen ?? [], null)
  const place = next?.place ?? trainedAt
  const here = island?.places.find((one) => one.place === trainedAt)
  const nextAt = here?.nextAt ?? null
  const justSaved: JustSaved = { startedAt: saved.startedAt, record: recordLine(t, saved) }

  return (
    <Link
      to={place === 'home' ? '/dashboard' : `/dashboard?place=${place}`}
      state={{ justSaved }}
      // Phones only until the island is on wider screens too (Part 138)
      className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-slate-300 sm:hidden dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
    >
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full text-white" style={{ background: PLACE_ON_MAP[trainedAt].colour }}>
        <PlaceIcon place={trainedAt} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-slate-900 dark:text-white">{t('tracker.island.see')}</span>
        <span className={`block text-[13px] leading-snug ${next ? 'font-semibold text-accent-700 dark:text-accent-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {next
            ? t('tracker.island.somethingNew')
            : here && nextAt !== null
              ? t('tracker.island.placeGrows', { count: nextAt - here.sessions, place: t(`tracker.island.names.${trainedAt}`) })
              : t(`tracker.island.names.${trainedAt}`)}
        </span>
      </span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </Link>
  )
}
