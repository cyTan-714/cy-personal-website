import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import PageHeader from '../components/PageHeader'
import TileSection from '../components/TileSection'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import DailyChart from '../components/stats/DailyChart'
import RankedBars from '../components/stats/RankedBars'
import { usePageMeta } from '../hooks/usePageMeta'
import { apiFetch } from '../lib/api'
import type { VisitStats } from '../lib/stats'
import { CLICK_EVENTS } from '../lib/track'

// The date ranges you can pick, in days
const RANGES = [7, 30, 90] as const
type Range = (typeof RANGES)[number]

const rangeButton = 'inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-medium transition'
const rangeIdle =
  'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800'
const rangeChosen = 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'

type StatTileProps = {
  label: string
  value: string
}

// One headline number
function StatTile({ label, value }: StatTileProps) {
  return (
    <div className={`${tile} p-5`}>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">{value}</p>
    </div>
  )
}

// The private visitor stats page. RequireAuth (in App.tsx) only lets a signed-in user in.
export default function Stats() {
  const { t, i18n } = useTranslation()
  usePageMeta({ title: t('stats.title') })
  const [range, setRange] = useState<Range>(30)
  const [stats, setStats] = useState<VisitStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch the stats for the chosen range, and again each time the range changes.
  // `cancelled` ignores an answer that arrives after you've picked another range.
  useEffect(() => {
    let cancelled = false
    apiFetch<VisitStats>(`/api/stats?days=${range}`)
      .then((result) => {
        if (!cancelled) {
          setStats(result)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [range])

  function chooseRange(next: Range) {
    if (next !== range) {
      setLoading(true) // set in the click, so the effect above only fetches
      setRange(next)
    }
  }

  const format = (value: number) => value.toLocaleString(i18n.language)

  // Every kind of click, including ones nobody has made yet (as 0), biggest first
  const clicks = CLICK_EVENTS.map((name) => ({
    name,
    count: stats?.clicks.find((click) => click.name === name)?.count ?? 0,
  })).sort((a, b) => b.count - a.count)
  const resumeDownloads = clicks.find((click) => click.name === 'resume_download')?.count ?? 0
  const pagesPerVisit =
    stats && stats.visits > 0
      ? (stats.pageViews / stats.visits).toLocaleString(i18n.language, { maximumFractionDigits: 1 })
      : '–'

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <Link
        to="/dashboard"
        className="inline-block text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <span aria-hidden="true">←</span> {t('nav.dashboard')}
      </Link>
      <PageHeader title={t('stats.title')} intro={t('stats.intro')} />

      {/* The range buttons sit in one row above everything they change */}
      <div role="group" aria-label={t('stats.range')} className="flex flex-wrap gap-2">
        {RANGES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === range}
            onClick={() => chooseRange(option)}
            className={`${rangeButton} ${option === range ? rangeChosen : rangeIdle}`}
          >
            {t('stats.lastDays', { count: option })}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className={formError}>
          {error}
        </p>
      )}

      {!stats && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('stats.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {/* While another range loads, the current numbers stay on screen, faded, so nothing jumps */}
      {stats && (
        <div aria-busy={loading} className={`space-y-4 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label={t('stats.visits')} value={format(stats.visits)} />
            <StatTile label={t('stats.pageViews')} value={format(stats.pageViews)} />
            <StatTile label={t('stats.pagesPerVisit')} value={pagesPerVisit} />
            <StatTile label={t('stats.resumeDownloads')} value={format(resumeDownloads)} />
          </div>

          <TileSection title={t('stats.visitsPerDay')}>
            <DailyChart days={stats.daily} />
          </TileSection>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <TileSection title={t('stats.topPages')}>
              <RankedBars
                rows={stats.topPages.map((page) => ({
                  label: page.path === '/' ? t('stats.homepage') : page.path,
                  value: page.views,
                }))}
                emptyText={t('stats.noPages')}
              />
            </TileSection>
            <TileSection title={t('stats.referrers')}>
              <RankedBars
                rows={stats.referrers.map((referrer) => ({ label: referrer.site, value: referrer.visits }))}
                emptyText={t('stats.noReferrers')}
              />
            </TileSection>
            <TileSection title={t('stats.clicks')}>
              <RankedBars rows={clicks.map((click) => ({ label: t(`stats.events.${click.name}`), value: click.count }))} />
            </TileSection>
          </div>
        </div>
      )}
    </div>
  )
}
