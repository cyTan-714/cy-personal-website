import { useTranslation } from 'react-i18next'
import { formatKm, formatMetres, formatPace, type RouteSplit } from '../../lib/tracker'

type Props = {
  splits: readonly RouteSplit[]
  type: 'run' | 'hike'
  hasHeights: boolean // the route had heights, so each kilometre's climb means something
}

// Pace and climb for each kilometre. The bar shows how quick each one was next to the quickest (a
// full bar). Without times there's no pace; without heights no climb; with neither, no table.
export default function SplitsTable({ splits, type, hasHeights }: Props) {
  const { t } = useTranslation()
  const paced = splits.map((split) => (split.seconds && split.distanceM > 0 ? split.seconds / (split.distanceM / 1000) : null))
  const hasTimes = paced.some((pace) => pace !== null)
  if (splits.length === 0 || (!hasTimes && !hasHeights)) return null
  const quickest = Math.min(...paced.filter((pace): pace is number => pace !== null))
  const bar = type === 'hike' ? 'bg-violet-600 dark:bg-violet-400' : 'bg-sky-600 dark:bg-sky-400'
  const head = 'pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400'

  return (
    <section aria-labelledby="splits-title" className="max-w-2xl">
      <h2 id="splits-title" className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
        {t('tracker.foot.route.splits')}
      </h2>
      <table className="mt-3 w-full text-sm tabular-nums">
        <caption className="sr-only">{t('tracker.foot.route.splitsCaption')}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${head} w-14 text-left lg:min-w-11`}>
              {t('tracker.foot.route.km')}
            </th>
            {hasTimes && (
              <th scope="col" className={`${head} text-left`}>
                {t('tracker.foot.route.pace')}
              </th>
            )}
            {hasHeights && (
              <th scope="col" className={`${head} text-right`}>
                {t('tracker.foot.route.climb')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {splits.map((split, index) => {
            const pace = paced[index]
            // The last one is shorter than a kilometre: it says how long, like "0.21"
            const label = split.distanceM < 1000 ? formatKm(split.distanceM, 2) : String(index + 1)
            return (
              <tr key={index} className="border-t border-slate-100 dark:border-slate-800">
                <th scope="row" className="py-2.5 text-left font-medium text-slate-900 dark:text-white">
                  {label}
                </th>
                {hasTimes && (
                  <td className="py-2.5 pr-3 lg:w-full">
                    {pace === null ? (
                      '–'
                    ) : (
                      <span className="flex items-center gap-2.5">
                        <span aria-hidden="true" className="h-2 w-24 shrink-0 sm:w-40 lg:w-auto lg:min-w-8 lg:flex-1">
                          <span className={`block h-full rounded-full opacity-80 ${bar}`} style={{ width: `${Math.round((quickest / pace) * 100)}%` }} />
                        </span>
                        <span className="text-slate-700 dark:text-slate-300">{formatPace(split.distanceM, split.seconds ?? 0)}</span>
                      </span>
                    )}
                  </td>
                )}
                {hasHeights && (
                  <td className="py-2.5 text-right whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {split.climbM > 0 ? t('tracker.foot.route.climbUp', { climb: formatMetres(split.climbM) }) : formatMetres(0)}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
