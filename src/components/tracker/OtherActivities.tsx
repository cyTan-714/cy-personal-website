import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { SPORTS, getOwnActivities, type OwnActivity, type Sport } from '../../lib/activities'
import { activityIcon } from '../../lib/sportIcons'
import LineIcon from './LineIcon'
import { SPORT_COLOURS } from './sportColours'
import { accentLink, quietLink } from './trackerStyles'

type Props = {
  only?: Sport[] // just these, without your own activities
  disabled: boolean
  starting: { sport: Sport; ownId: number | null } | null // the one that was tapped
  onStart: (sport: Sport, own: OwnActivity | null) => void
}

// How many of your own activities show at first; the rest are a tap away
const OWN_SHOWN = 4

const LISTED = SPORTS.filter((sport) => sport !== 'other')

// The other sports on the start sheet, as small tiles: the five on the list, your own activities, then
// Other, which adds a new one. Your own load by themselves: until then, or if they don't, the rest works.
export default function OtherActivities({ only, disabled, starting, onStart }: Props) {
  const { t } = useTranslation()
  const [own, setOwn] = useState<OwnActivity[]>([])
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    if (only) return
    let cancelled = false
    getOwnActivities()
      .then((list) => {
        if (!cancelled) setOwn(list)
      })
      .catch(() => {
        // Only the tiles of your own depend on it
      })
    return () => {
      cancelled = true
    }
  }, [only])

  // One more than fits shows anyway: a button to show one tile would take as much room as the tile
  const shown = showAll || own.length <= OWN_SHOWN + 1 ? own : own.slice(0, OWN_SHOWN)
  const hidden = own.length - shown.length

  function tile(sport: Sport, activity: OwnActivity | null) {
    const busy = starting !== null && starting.sport === sport && starting.ownId === (activity?.id ?? null)
    const line = activity ? t('tracker.activity.ownLine') : t(`tracker.activity.lines.${sport}`)
    return (
      <li key={activity ? activity.id : sport}>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onStart(sport, activity)}
          className="phone-slab desk-inset flex h-full min-h-16 w-full items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-slate-300 disabled:cursor-wait dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        >
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${SPORT_COLOURS[sport]}`}>
            <LineIcon path={activityIcon(sport, activity)} size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-sm leading-tight font-semibold break-words text-slate-900 dark:text-white">
              {activity?.name ?? t(`tracker.activity.names.${sport}`)}
            </span>
            <span className="block text-xs leading-tight text-slate-500 dark:text-slate-400">{busy ? t('tracker.log.starting') : line}</span>
          </span>
        </button>
      </li>
    )
  }

  return (
    <>
      <ul className="mt-1.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {(only ?? LISTED).map((sport) => tile(sport, null))}
        {shown.map((activity) => tile('other', activity))}
        {!only && tile('other', null)}
      </ul>
      {hidden > 0 && (
        <button type="button" onClick={() => setShowAll(true)} className={accentLink}>
          {t('tracker.activity.showAll', { count: hidden })}
        </button>
      )}
      {own.length > 0 && (
        <Link to="/dashboard/log/activities" className={`${quietLink} max-sm:mt-1`}>
          {t('tracker.activity.manage.link')}
        </Link>
      )}
    </>
  )
}
