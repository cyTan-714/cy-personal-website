import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useFootGuide } from '../../hooks/useFootGuide'
import { useRouteForOthers } from '../../hooks/useRouteForOthers'
import type { RoutePoint } from '../../lib/tracker'
import Coachmark from './Coachmark'
import RouteOutline from './RouteOutline'
import Switch from './Switch'

// The map and MapLibre are a download of their own, fetched only when a route is shown. If that
// download fails (no signal), the route's shape shows instead, like when the map itself can't start.
const RouteMap = lazy(() => import('./RouteMap').catch(() => ({ default: MapDownloadFailed })))

function MapDownloadFailed({ onFail }: { onFail: () => void }) {
  useEffect(() => onFail(), [onFail])
  return <></>
}

type Props = {
  sessionId: number
  points: readonly RoutePoint[]
  type: 'run' | 'hike'
}

const frame = 'relative h-64 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-80 dark:border-slate-800 dark:bg-slate-900'

// A run's or hike's route on a map, on its page. You see all of it; "See what others see" shows it
// cut the way everyone else gets it, so you can check your privacy zones before sharing.
export default function RouteMapCard({ sessionId, points, type }: Props) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  // 0 while the switch is off; each time it's turned on, a new number, so the cut route loads again
  const [othersAsk, setOthersAsk] = useState(0)
  const [lastAsk, setLastAsk] = useState(0)
  const others = useRouteForOthers(sessionId, othersAsk)
  // The guide's last tip, once on this browser, the first time you open a route of yours
  const guide = useFootGuide()
  const navigate = useNavigate()
  const label = t(type === 'hike' ? 'tracker.foot.route.mapHike' : 'tracker.foot.route.mapRun')

  function toggleOthers(on: boolean) {
    if (on) {
      setOthersAsk(lastAsk + 1)
      setLastAsk(lastAsk + 1)
    } else {
      setOthersAsk(0)
    }
  }

  if (failed) {
    return (
      <figure className="max-w-2xl">
        <div className={`${frame} flex items-center justify-center p-4`}>
          <RouteOutline points={points} type={type} label={label} className="h-full w-full" />
        </div>
        <figcaption className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.foot.route.mapFailed')}</figcaption>
      </figure>
    )
  }
  return (
    <div className="max-w-2xl space-y-2.5">
      <section aria-label={label} className={frame}>
        <Suspense fallback={<p className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">{t('tracker.foot.route.loadingMap')}</p>}>
          <RouteMap points={points} type={type} others={others.status === 'ready' ? others.pieces : null} onFail={() => setFailed(true)} />
        </Suspense>
      </section>
      <div data-guide="foot-others" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white py-2 pr-2 pl-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0 flex-1 py-1">
          <p id="others-label" className="font-medium text-slate-900 dark:text-white">
            {t('tracker.foot.route.others')}
          </p>
          <p id="others-hint" aria-live="polite" className={`text-sm ${others.status === 'failed' ? 'text-red-700 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {others.status === 'loading' && t('tracker.foot.route.othersLoading')}
            {others.status === 'failed' && t('tracker.foot.route.othersFailed')}
            {(others.status === 'none' || others.status === 'ready') && (
              <>
                {t('tracker.foot.route.othersHintStart')}
                <Link
                  to="/dashboard/settings/privacy-zones"
                  className="font-semibold text-accent-700 underline-offset-2 hover:underline dark:text-accent-400"
                >
                  {t('tracker.foot.route.othersHintLink')}
                </Link>
                {t('tracker.foot.route.othersHintEnd')}
              </>
            )}
          </p>
        </div>
        <Switch on={othersAsk > 0} onChange={toggleOthers} labelledBy="others-label" describedBy="others-hint" />
      </div>
      {!guide.tipSeen && (
        <Coachmark
          target="foot-others"
          kicker={t('tracker.foot.guide.lastTip')}
          title={t('tracker.foot.guide.others.title')}
          body={t('tracker.foot.guide.others.body')}
          primary={{
            label: t('tracker.foot.guide.setUpZones'),
            onClick: () => {
              guide.seeTip()
              navigate('/dashboard/settings/privacy-zones')
            },
          }}
          secondary={{ label: t('tracker.foot.guide.notNow'), onClick: guide.seeTip }}
          onSkip={guide.seeTip}
        />
      )}
    </div>
  )
}
