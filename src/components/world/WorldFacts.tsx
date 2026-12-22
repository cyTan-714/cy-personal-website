import type { ReactNode, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { useContent } from '../../content'
import type { useApiPing } from '../../hooks/useApiPing'
import { useLatelyTraining } from '../../hooks/useLatelyTraining'
import type { LastSession } from '../../lib/latelyTraining'

type Props = {
  api: ReturnType<typeof useApiPing> // the page's ping, shared with the room's monitor
}

// How many weeks of bars the streak card shows
const BAR_WEEKS = 8

// Four small facts under the room (CY's World, Part 113): my training streak and my last shared
// session (live from the public tracker), the live API ping, and my career steps.
// Two by two on phones, four in a row from 1024px.
export default function WorldFacts({ api }: Props) {
  const { t } = useTranslation()
  const { experience } = useContent()
  const { ref, state, tryAgain } = useLatelyTraining()
  const { ping, sendPing } = api
  const job = experience.find((each) => each.progression)
  const steps = job?.progression ?? []

  const summary = state.status === 'ready' ? state.summary : null
  // Before the numbers arrive: … while loading, then a short reason with Try again
  const trainingNote =
    state.status === 'empty' ? t('world.notShared') : state.status === 'error' ? t('world.noReply') : t('world.loading')

  return (
    <div ref={ref as RefObject<HTMLDivElement>} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Fact label={t('world.streak')} live={!!summary}>
        {summary ? (
          <>
            <p className="world-fact-value">{t('world.weeks', { count: summary.streakWeeks })}</p>
            <p className="world-fact-sub">{t('world.streakSub', { done: summary.thisWeek, target: summary.target })}</p>
            <div aria-hidden="true" className="mt-3 flex gap-1">
              {summary.weeks.slice(-BAR_WEEKS).map((days, week) => (
                <span key={week} className={`h-2.5 flex-1 rounded ${days.some((day) => day > 0) ? 'world-bar-on' : 'world-bar'}`} />
              ))}
            </div>
          </>
        ) : (
          <Waiting note={trainingNote} onRetry={state.status === 'error' ? tryAgain : undefined} />
        )}
      </Fact>

      <Fact label={t('world.api')}>
        <p className="world-fact-value" aria-live="polite">
          {ping.status === 'success' ? t('world.seconds', { value: ping.seconds }) : ping.status === 'loading' ? '…' : '—'}
        </p>
        <p className="world-fact-sub">
          {ping.status === 'success'
            ? t('world.apiOk', { code: ping.code, number: ping.data.pingCount })
            : ping.status === 'loading'
              ? t('world.apiWait')
              : ping.status === 'error'
                ? t('world.apiFail')
                : t('world.apiIdle')}
        </p>
        <button type="button" onClick={sendPing} disabled={ping.status === 'loading'} className="world-mini mt-3 disabled:cursor-wait disabled:opacity-60">
          {ping.status === 'idle' ? t('world.pingIt') : t('world.pingAgain')}
        </button>
      </Fact>

      {job && steps.length > 1 && (
        <Fact label={t('world.career')}>
          <p className="world-fact-value">
            {steps[0].title} → {steps[steps.length - 1].title}
          </p>
          {job.progressionSummary && <p className="world-fact-sub">{job.progressionSummary}</p>}
          {/* one bar per title, taller each time */}
          <div aria-hidden="true" className="mt-3 flex h-8 items-end gap-1.5">
            {steps.map((step, index) => (
              <span key={step.title} className="world-bar-on w-4 rounded-md" style={{ height: `${((index + 1) / steps.length) * 100}%` }} />
            ))}
          </div>
        </Fact>
      )}

      <Fact label={t('world.lastShared')} live={!!summary?.last}>
        {summary ? (
          summary.last ? (
            <LastShared last={summary.last} />
          ) : (
            <p className="world-fact-sub">{t('home.training.nothingYet')}</p>
          )
        ) : (
          <Waiting note={trainingNote} />
        )}
      </Fact>
    </div>
  )
}

function Fact({ label, live = false, children }: { label: string; live?: boolean; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <section className="world-card relative flex flex-col p-4 sm:p-5">
      <h3 className="world-muted text-xs font-bold tracking-[0.08em] uppercase">{label}</h3>
      {live && (
        <span className="world-live absolute top-4 right-4 sm:top-5 sm:right-5">
          <span className="max-sm:sr-only">{t('world.live')}</span>
        </span>
      )}
      <div className="mt-2 flex flex-1 flex-col">{children}</div>
    </section>
  )
}

function Waiting({ note, onRetry }: { note: string; onRetry?: () => void }) {
  const { t } = useTranslation()
  return (
    <>
      <p className="world-fact-value world-muted">…</p>
      <p className="world-fact-sub">{note}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="world-mini mt-3">
          {t('world.tryAgain')}
        </button>
      )}
    </>
  )
}

// The big number for the last session: kilometres for a run, a hike or a ride, tonnes lifted, sends,
// or how long another sport was
function LastShared({ last }: { last: LastSession }) {
  const { t, i18n } = useTranslation()
  const one = (value: number) => value.toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const value =
    last.type === 'gym'
      ? t('world.tonnes', { value: one(last.volumeKg / 1000) })
      : last.type === 'bouldering'
        ? t('world.sends', { count: last.sends })
        : last.distanceM > 0 || last.type === 'run' || last.type === 'hike'
          ? t('world.km', { value: one(last.distanceM / 1000) })
          : last.minutes
            ? last.minutes < 60
              ? t('tracker.duration.minutes', { minutes: last.minutes })
              : last.minutes % 60 === 0
                ? t('tracker.duration.hours', { hours: last.minutes / 60 })
                : t('tracker.duration.hoursMinutes', { hours: Math.floor(last.minutes / 60), minutes: last.minutes % 60 })
            : t('tracker.activity.trained')
  const when =
    last.daysAgo === 0 ? t('home.training.today') : last.daysAgo === 1 ? t('home.training.yesterday') : t('home.training.daysAgo', { count: last.daysAgo })
  return (
    <>
      <p className="world-fact-value">{value}</p>
      <p className="world-fact-sub">
        {last.title} · {when}
        {last.hasRecord && (
          <span className="ml-1.5 inline-flex h-5 items-center rounded-md bg-amber-400 px-1.5 align-middle text-[11px] font-bold text-slate-950">
            <span aria-hidden="true">{t('home.training.pr')}</span>
            <span className="sr-only">{t('home.training.prLabel')}</span>
          </span>
        )}
      </p>
    </>
  )
}
