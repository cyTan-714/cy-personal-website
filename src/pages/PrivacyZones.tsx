import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { accentButton } from '../components/buttonStyles'
import { fieldHint, fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import SegmentPicker from '../components/tracker/SegmentPicker'
import Switch from '../components/tracker/Switch'
import type { Spot } from '../components/tracker/ZoneMap'
import { useLastRoute } from '../hooks/useLastRoute'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRouteForOthers } from '../hooks/useRouteForOthers'
import { ApiError } from '../lib/api'
import { addPrivacyZone, deletePrivacyZone, getPrivacyZones, MAX_ZONES, saveRouteEnds, type PrivacyZone, type PrivacyZones as Zones } from '../lib/tracker'

// The map is a download of its own (MapLibre), like the one on a run's page
const ZoneMap = lazy(() => import('../components/tracker/ZoneMap').catch(() => ({ default: MapDownloadFailed })))

function MapDownloadFailed({ onFail }: { onFail: () => void }) {
  useEffect(() => onFail(), [onFail])
  return <></>
}

const SIZES = ['200', '500', '1000'] as const
type Size = (typeof SIZES)[number]

const h2 = 'font-display text-lg font-semibold text-slate-900 dark:text-white'

// The first message the API gave for a field, or its general message
function problemText(error: unknown) {
  if (error instanceof ApiError) {
    const first = Object.values(error.problem?.errors ?? {})[0]?.[0]
    return first ?? error.message
  }
  return error instanceof Error ? error.message : String(error)
}

// Settings > Privacy zones: the places hidden from your routes when anyone else sees them, and whether
// the first and last 200 m of every route are hidden too. Only you ever see this page's zones.
export default function PrivacyZones() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.zones.title') })
  const [data, setData] = useState<Zones | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const lastRoute = useLastRoute()

  // The zone being added. 'start' (to begin with) puts it where your last run or hike started; after
  // a save it's 'none' until you tap the map again.
  const [spotChoice, setSpotChoice] = useState<Spot | 'start' | 'none'>('start')
  const [size, setSize] = useState<Size>('500')
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedName, setSavedName] = useState<string | null>(null)
  const [mapFailed, setMapFailed] = useState(false)

  const [endsError, setEndsError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<number | null>(null)
  const [removing, setRemoving] = useState<number | null>(null)
  const [removeError, setRemoveError] = useState<string | null>(null)

  // "See what others see": 0 while off; a new number each time it should load again (switched on,
  // a zone saved or removed, the ends switched), so it always shows your zones as they are now
  const [previewAsk, setPreviewAsk] = useState(0)
  const [askCount, setAskCount] = useState(0)
  const others = useRouteForOthers(lastRoute.status === 'ready' ? lastRoute.sessionId : null, previewAsk)

  useEffect(() => {
    let cancelled = false
    getPrivacyZones()
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(problemText(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  function askPreview() {
    setAskCount(askCount + 1)
    setPreviewAsk(askCount + 1)
  }
  function refreshPreview() {
    if (previewAsk > 0) askPreview()
  }

  const start = lastRoute.status === 'ready' ? { lat: lastRoute.points[0][0], lon: lastRoute.points[0][1] } : null
  const spot = spotChoice === 'start' ? start : spotChoice === 'none' ? null : spotChoice
  const radiusM = Number(size)

  function pick(next: Spot) {
    setSpotChoice(next)
    setSaveError(null)
    setSavedName(null)
  }

  function toggleEnds(hide: boolean) {
    if (!data) return
    const before = data
    setData({ ...data, hideRouteEnds: hide })
    setEndsError(null)
    saveRouteEnds(hide)
      .then((confirmed) => {
        setData(confirmed)
        refreshPreview()
      })
      .catch((err: unknown) => {
        setData(before)
        setEndsError(t('tracker.zones.notSaved', { message: problemText(err) }))
      })
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!data || saving) return
    setSavedName(null)
    if (!spot) {
      setSaveError(t('tracker.zones.spotNeeded'))
      return
    }
    const zoneName = name.trim()
    if (!zoneName) {
      setSaveError(t('tracker.zones.nameNeeded'))
      return
    }
    setSaving(true)
    setSaveError(null)
    addPrivacyZone({ name: zoneName, lat: spot.lat, lon: spot.lon, radiusM })
      .then((zone) => {
        setData((current) => (current ? { ...current, zones: [...current.zones, zone] } : current))
        setName('')
        setSpotChoice('none')
        setSavedName(zone.name)
        refreshPreview()
      })
      .catch((err: unknown) => setSaveError(problemText(err)))
      .finally(() => setSaving(false))
  }

  function remove(zone: PrivacyZone) {
    setRemoving(zone.id)
    setRemoveError(null)
    deletePrivacyZone(zone.id)
      .catch((err: unknown) => {
        // Already gone (removed on another device): the same as removed here
        if (!(err instanceof ApiError && err.status === 404)) throw err
      })
      .then(() => {
        setData((current) => (current ? { ...current, zones: current.zones.filter((other) => other.id !== zone.id) } : current))
        setConfirming(null)
        refreshPreview()
      })
      .catch((err: unknown) => setRemoveError(t('tracker.zones.removeFailed', { message: problemText(err) })))
      .finally(() => setRemoving(null))
  }

  const sizeLabel = (radius: number) => t(radius === 1000 ? 'tracker.zones.size1000' : radius === 500 ? 'tracker.zones.size500' : 'tracker.zones.size200')
  const full = data !== null && data.zones.length >= MAX_ZONES

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/settings">{t('tracker.settings.title')}</BackLink>
      <PageHeader title={t('tracker.zones.title')} intro={t('tracker.zones.intro')} />

      {!data && loadError && (
        <p role="alert" className={formError}>
          {loadError}
        </p>
      )}
      {!data && !loadError && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.zones.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {data && (
        <div className="max-w-2xl space-y-8">
          <div>
            <div className={`${plainTile} flex items-center gap-3 py-3 pr-2 pl-4`}>
              <div className="min-w-0 flex-1">
                <p id="ends-label" className="font-medium text-slate-900 dark:text-white">
                  {t('tracker.zones.ends')}
                </p>
                <p id="ends-hint" className="text-sm text-slate-500 dark:text-slate-400">
                  {t('tracker.zones.endsHint')}
                </p>
              </div>
              <Switch on={data.hideRouteEnds} onChange={toggleEnds} labelledBy="ends-label" describedBy="ends-hint" />
            </div>
            {endsError && (
              <p role="alert" className={`${formError} mt-2`}>
                {endsError}
              </p>
            )}
          </div>

          {full ? (
            <p className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-400">{t('tracker.zones.full', { count: MAX_ZONES })}</p>
          ) : (
            <section aria-labelledby="add-zone">
              <h2 id="add-zone" className={h2}>
                {t('tracker.zones.add')}
              </h2>
              <div className="relative mt-3 h-60 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-80 dark:border-slate-800 dark:bg-slate-900">
                {mapFailed ? (
                  <p className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500 dark:text-slate-400">{t('tracker.zones.mapFailed')}</p>
                ) : (
                  <section aria-label={t('tracker.zones.mapLabel')} className="h-full">
                    <Suspense fallback={<p className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">{t('tracker.foot.route.loadingMap')}</p>}>
                      {/* Waits for your last route, so the map opens around it */}
                      {lastRoute.status !== 'loading' && (
                        <ZoneMap
                          route={lastRoute.status === 'ready' ? lastRoute : null}
                          others={others.status === 'ready' ? others.pieces : null}
                          zones={data.zones}
                          spot={spot}
                          radiusM={radiusM}
                          onPick={pick}
                          onFail={() => setMapFailed(true)}
                        />
                      )}
                    </Suspense>
                  </section>
                )}
              </div>

              {lastRoute.status === 'ready' && !mapFailed && (
                <div className={`${plainTile} mt-2.5 flex items-center gap-3 py-2 pr-2 pl-4`}>
                  <div className="min-w-0 flex-1 py-1">
                    <p id="preview-label" className="font-medium text-slate-900 dark:text-white">
                      {t('tracker.foot.route.others')}
                    </p>
                    <p id="preview-hint" aria-live="polite" className={`text-sm ${others.status === 'failed' ? 'text-red-700 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
                      {others.status === 'loading' && t('tracker.foot.route.othersLoading')}
                      {others.status === 'failed' && t('tracker.foot.route.othersFailed')}
                      {(others.status === 'none' || others.status === 'ready') && t(lastRoute.type === 'hike' ? 'tracker.zones.previewHike' : 'tracker.zones.previewRun')}
                    </p>
                  </div>
                  <Switch on={previewAsk > 0} onChange={(on) => (on ? askPreview() : setPreviewAsk(0))} labelledBy="preview-label" describedBy="preview-hint" />
                </div>
              )}

              {!mapFailed && (
                <form onSubmit={save} noValidate className="mt-5 space-y-4">
                  <div>
                    <p id="size-label" className={fieldLabel}>
                      {t('tracker.zones.size')}
                    </p>
                    <div className="mt-1.5">
                      <SegmentPicker
                        label={t('tracker.zones.size')}
                        options={SIZES.map((value) => ({ value, label: sizeLabel(Number(value)) }))}
                        value={size}
                        onChange={setSize}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="zone-name" className={fieldLabel}>
                      {t('tracker.zones.name')}
                    </label>
                    <input
                      id="zone-name"
                      type="text"
                      value={name}
                      maxLength={40}
                      autoComplete="off"
                      placeholder={t('tracker.zones.namePlaceholder')}
                      onChange={(event) => {
                        setName(event.target.value)
                        setSaveError(null)
                      }}
                      className={textInput}
                    />
                    <p className={fieldHint}>{t('tracker.zones.nameHint')}</p>
                  </div>
                  <div aria-live="polite">
                    {saveError && <p className={formError}>{saveError}</p>}
                    {savedName && <p className="text-sm font-medium text-accent-700 dark:text-accent-400">{t('tracker.zones.saved', { name: savedName })}</p>}
                  </div>
                  <button type="submit" disabled={saving} className={`${accentButton} w-full sm:w-auto`}>
                    {saving ? t('tracker.zones.saving') : t('tracker.zones.save')}
                  </button>
                </form>
              )}
            </section>
          )}

          <section aria-labelledby="your-zones">
            <h2 id="your-zones" className={h2}>
              {t('tracker.zones.yours')}
            </h2>
            {data.zones.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.zones.none')}</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {data.zones.map((zone) => (
                  <li key={zone.id} className="py-2">
                    <div className="flex min-h-11 items-center gap-3">
                      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                        <ZoneIcon home={/home|house|rumah/i.test(zone.name)} />
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">
                        <span className="block font-semibold break-words text-slate-900 dark:text-white">{zone.name}</span>
                        <span className="block text-[13px] text-slate-500 dark:text-slate-400">{t('tracker.zones.hidden', { size: sizeLabel(zone.radiusM) })}</span>
                      </span>
                      {confirming !== zone.id && (
                        <button
                          type="button"
                          aria-label={t('tracker.zones.removeLabel', { name: zone.name })}
                          onClick={() => {
                            setConfirming(zone.id)
                            setRemoveError(null)
                          }}
                          className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          {t('tracker.zones.remove')}
                        </button>
                      )}
                    </div>
                    {confirming === zone.id && (
                      <div role="group" aria-label={t('tracker.zones.removeLabel', { name: zone.name })} className="mt-1 mb-1 rounded-xl bg-slate-100 p-3 dark:bg-slate-900">
                        <p className="text-sm text-slate-700 dark:text-slate-300">{t('tracker.zones.confirmRemove', { name: zone.name })}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={removing === zone.id}
                            onClick={() => remove(zone)}
                            className="inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-50 dark:bg-red-500 dark:text-slate-950 dark:hover:bg-red-400"
                          >
                            {removing === zone.id ? t('tracker.zones.removing') : t('tracker.zones.remove')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirming(null)}
                            className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            {t('tracker.zones.keep')}
                          </button>
                        </div>
                        {removeError && (
                          <p role="alert" className={`${formError} mt-2`}>
                            {removeError}
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 flex gap-2 text-sm text-slate-600 dark:text-slate-400">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500">
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
              </svg>
              {t('tracker.zones.note')}
            </p>
          </section>
        </div>
      )}
    </div>
  )
}

// A house for a zone called home, a pin for the rest
function ZoneIcon({ home }: { home: boolean }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {home ? (
        <>
          <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
          <path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </>
      ) : (
        <>
          <path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0" />
          <circle cx="12" cy="10" r="3" />
        </>
      )}
    </svg>
  )
}
