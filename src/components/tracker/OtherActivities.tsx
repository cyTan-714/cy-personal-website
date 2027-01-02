import { useTranslation } from 'react-i18next'
import type { Sport } from '../../lib/activities'
import { activityIcon } from '../../lib/sportIcons'
import LineIcon from './LineIcon'
import { SPORT_COLOURS } from './sportColours'

type Props = {
  sports: Sport[]
  disabled: boolean
  starting: { sport: Sport; ownId: number | null } | null // the one that was tapped
  onStart: (sport: Sport, own: null) => void
}

// The other sports of a place on the island, as small tiles on its start sheet
export default function OtherActivities({ sports, disabled, starting, onStart }: Props) {
  const { t } = useTranslation()
  return (
    <ul className="mt-1.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {sports.map((sport) => (
        <li key={sport}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onStart(sport, null)}
            className="phone-slab desk-inset flex h-full min-h-16 w-full items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-slate-300 disabled:cursor-wait dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${SPORT_COLOURS[sport]}`}>
              <LineIcon path={activityIcon(sport, null)} size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-sm leading-tight font-semibold break-words text-slate-900 dark:text-white">{t(`tracker.activity.names.${sport}`)}</span>
              <span className="block text-xs leading-tight text-slate-500 dark:text-slate-400">
                {starting?.sport === sport ? t('tracker.log.starting') : t(`tracker.activity.lines.${sport}`)}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
