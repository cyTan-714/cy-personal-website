import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { PendingFoot } from '../../lib/pendingSession'
import { formatPace } from '../../lib/tracker'
import PastDayPicker from './PastDayPicker'
import UnitField, { smallField, smallLabel, unitInput } from './UnitField'

type Props = {
  foot: PendingFoot
  onChange: (foot: PendingFoot) => void
  disabled?: boolean
}

// A run or hike typed in by hand: the day (one tap for the last few), the start time, the distance,
// how long it took and, if you know it, the climb. Adding one and editing one share it. A session
// whose totals came from its route shows them without fields, as the route keeps them.
export default function FootFields({ foot, onChange, disabled = false }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const hours = Number(foot.hours.trim() || 0)
  const minutes = Number(foot.minutes.trim() || 0)
  const km = Number(foot.distance.trim().replace(',', '.'))
  const pace = Number.isFinite(km) && km > 0 ? formatPace(km * 1000, (hours * 60 + minutes) * 60) : null

  // Changing a time lets go of the exact start and end a saved session or a file had, to the second
  function changeTime(next: Partial<Pick<PendingFoot, 'date' | 'time' | 'hours' | 'minutes'>>) {
    onChange({ ...foot, ...next, fileTimes: null })
  }

  const numeric = (text: string) => text.replace(/[^\d]/g, '')

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">{t('tracker.foot.details')}</legend>
      <h2 className="mb-2 font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">{t('tracker.log.when')}</h2>
      <PastDayPicker look="pills" value={foot.date} onChange={(date) => changeTime({ date })} />

      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <div className="min-w-0">
          <label htmlFor={`${id}-time`} className={smallLabel}>
            {t('tracker.log.started')}
          </label>
          <input
            id={`${id}-time`}
            type="time"
            required
            value={foot.time}
            onChange={(event) => changeTime({ time: event.target.value })}
            className={`${smallField} pr-3`}
          />
        </div>
        {foot.fromRoute ? (
          <div className="min-w-0">
            <p className={smallLabel}>{t('tracker.foot.distance')}</p>
            <p className="mt-1 flex h-11 items-center font-display text-lg font-semibold text-slate-900 tabular-nums dark:text-white">
              {t('tracker.foot.km', { value: foot.distance })}
            </p>
          </div>
        ) : (
          <UnitField id={`${id}-distance`} text={t('tracker.foot.distance')} unit={t('tracker.foot.kmUnit')}>
            <input
              id={`${id}-distance`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={foot.distance}
              onChange={(event) => onChange({ ...foot, distance: event.target.value.replace(/[^\d.,]/g, '') })}
              className={unitInput}
            />
          </UnitField>
        )}
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2.5">
        <UnitField id={`${id}-hours`} text={t('tracker.foot.hours')} unit={t('tracker.foot.hoursUnit')}>
          <input
            id={`${id}-hours`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={foot.hours}
            onChange={(event) => changeTime({ hours: numeric(event.target.value) })}
            className={unitInput}
          />
        </UnitField>
        <UnitField id={`${id}-minutes`} text={t('tracker.foot.minutes')} unit={t('tracker.log.min')}>
          <input
            id={`${id}-minutes`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={foot.minutes}
            onChange={(event) => changeTime({ minutes: numeric(event.target.value) })}
            className={unitInput}
          />
        </UnitField>
        {foot.fromRoute ? (
          <div className="flex min-w-0 flex-col justify-end">
            <p className={smallLabel}>{t('tracker.foot.climb')}</p>
            <p className="mt-1 flex h-11 items-center font-display text-lg font-semibold text-slate-900 tabular-nums dark:text-white">
              {foot.climb === '' ? '–' : t('tracker.foot.metres', { value: foot.climb })}
            </p>
          </div>
        ) : (
          <UnitField
            id={`${id}-climb`}
            text={
              <>
                {t('tracker.foot.climb')} <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.foot.optionalShort')}</span>
              </>
            }
            unit={t('tracker.foot.metresUnit')}
          >
            <input
              id={`${id}-climb`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="–"
              value={foot.climb}
              onChange={(event) => onChange({ ...foot, climb: numeric(event.target.value) })}
              className={unitInput}
            />
          </UnitField>
        )}
      </div>

      <p aria-live="polite" className="mt-2.5 text-[13px] text-slate-500 dark:text-slate-400">
        {foot.fromRoute ? t('tracker.foot.fromRouteNote') : pace ? t('tracker.foot.paceLine', { pace }) : t('tracker.foot.noRouteNote')}
      </p>
    </fieldset>
  )
}
