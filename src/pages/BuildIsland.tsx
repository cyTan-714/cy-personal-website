import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/authContext'
import OfflineCard from '../components/OfflineCard'
import Isle from '../components/community/Isle'
import PlotPicker from '../components/community/PlotPicker'
import GardenPip from '../components/island/GardenPip'
import Scene from '../components/scene/Scene'
import { useInView } from '../hooks/useInView'
import { useIsDark } from '../hooks/useIsDark'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  PLOT_NAMES,
  clearMyIsland,
  getMyIsland,
  islandPath,
  keepDraft,
  plotBox,
  plotRing,
  readDraft,
  sameIsland,
  saveMyIsland,
  signFit,
  type Draft,
  type MyIsland,
  type PlotName,
} from '../lib/community'
import { pictureUrl } from '../lib/island/map'

// Building your own small island in the Community (/dashboard/build-island, Part 164): tap a place on it, then what should
// stand there. Everything is free from the start. Your neighbours see it once you save.
export default function BuildIsland() {
  const { t } = useTranslation()
  const { auth } = useAuth()
  const user = auth.status === 'signedIn' ? auth.user : null
  const email = user?.email ?? '' // only to know whose unsaved changes these are; it isn't stored or sent
  const navigate = useNavigate()
  const night = useIsDark()
  const online = useOnline()
  const isle = useRef<HTMLElement>(null)
  const { visible } = useInView(isle)
  const [mine, setMine] = useState<MyIsland | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [draft, setDraft] = useState<Draft | null>(() => readDraft(email)) // null: nothing changed
  const [plot, setPlot] = useState<PlotName>('house')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getMyIsland()
      .then((answer) => {
        if (!cancelled) setMine(answer)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  function reload() {
    setError(null)
    setAttempt((count) => count + 1)
  }

  const title = t('community.build')
  usePageMeta({ title })
  const page = user && islandPath(user)
  const back = page ? { to: page, label: t('community.yourIsland') } : { to: '/dashboard/feed', label: t('community.neighbourhood') }

  const island = draft?.island ?? mine?.island
  const auto = draft ? draft.auto : mine ? !mine.built : false

  // The same as what's saved is no change
  function change(next: Draft | null) {
    const changed = next && mine && !(next.auto === !mine.built && sameIsland(next.island, mine.island)) ? next : null
    setDraft(changed)
    keepDraft(email, changed)
    setSaveError(null)
  }

  async function save() {
    if (!draft) return
    setSaving(true)
    setSaveError(null)
    try {
      await (draft.auto ? clearMyIsland() : saveMyIsland(draft.island))
      keepDraft(email, null)
      navigate(back.to) // there it is, as your neighbours see it
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  return (
    <Scene look="sea visit build" title={title} fit={signFit(title)} back={back}>
      {!mine && !error && (
        <div aria-live="polite" className="scene-note sea-quiet">
          <img src={pictureUrl('isle-boat', night)} width={116} height={50} alt="" />
          <p>{t('community.buildLoading')}</p>
          <p>{t('auth.wakeNote')}</p>
        </div>
      )}
      {!mine && error && !online && (
        <div className="cream sea-quiet">
          <OfflineCard onRetry={reload} />
        </div>
      )}
      {!mine && error && online && (
        <div className="scene-note sea-quiet">
          <img src={pictureUrl('isle-boat', night)} width={116} height={50} alt="" />
          <p role="alert" className="scene-problem">
            {error}
          </p>
          <button type="button" onClick={reload} className="clay-button mt-2">
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}

      {mine && island && (
        <>
          <section ref={isle} aria-label={t('community.places')} className="visit-isle">
            <Isle
              island={island}
              ground={PLOT_NAMES.map((name) => (
                <i key={name} data-on={name === plot || undefined} className="build-ring" style={plotRing(name)} />
              ))}
            />
            {PLOT_NAMES.map((name) => {
              const thing = island[name]
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === plot}
                  aria-label={`${t(`community.plots.${name}`)}: ${thing ? t(`community.things.${thing}`) : t('community.nothingHere')}`}
                  onClick={() => setPlot(name)}
                  className="build-plot"
                  style={plotBox(name)}
                >
                  {!thing && <span aria-hidden="true">+</span>}
                </button>
              )
            })}
            <GardenPip visible={visible} className="isle-pip" />
          </section>

          <section aria-labelledby="build-plot" className="sea-board build-board">
            <div className="cream build-panel">
              <header>
                <h2 id="build-plot" aria-live="polite">
                  {t(`community.plots.${plot}`)}
                </h2>
                <button type="button" disabled={!draft || saving} onClick={save} className="clay-button clay-orange">
                  {saving ? t('community.buildSaving') : t('community.buildSave')}
                </button>
              </header>
              {saveError ? (
                <p role="alert" className="scene-problem">
                  {saveError}
                </p>
              ) : (
                <p>{auto ? t('community.buildAuto') : t('community.buildHint')}</p>
              )}
              <PlotPicker
                key={plot}
                plot={plot}
                value={island[plot]}
                onPick={(thing) => change({ island: { ...island, [plot]: thing }, auto: false })}
              />
              <div className="build-buttons">
                {draft && (
                  <button type="button" disabled={saving} onClick={() => change(null)} className="clay-button">
                    {t('community.buildUndo')}
                  </button>
                )}
                {!auto && (
                  <button type="button" disabled={saving} onClick={() => change({ island: mine.suggested, auto: true })} className="clay-button">
                    {t('community.buildFill')}
                  </button>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </Scene>
  )
}
