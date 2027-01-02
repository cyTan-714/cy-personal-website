import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { EFFORTS, type Effort } from '../../../lib/activities'
import type { PendingActivity } from '../../../lib/pendingActivity'
import { activityIcon } from '../../../lib/sportIcons'
import { plainTile } from '../../layoutStyles'
import LineIcon from '../LineIcon'
import PastDayPicker from '../PastDayPicker'
import SegmentPicker from '../SegmentPicker'
import UnitField, { smallField, smallLabel, unitInput } from '../UnitField'
import { SPORT_COLOURS } from '../sportColours'
import SportFields from './SportFields'

type Props = {
  activity: PendingActivity
  onChange: (activity: PendingActivity) => void
  disabled?: boolean
}

const heading = 'mb-2 font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400'

// Everything about a session of another sport but its title: the sport's own details, when it was and
// for how long, and how hard it was. Adding one (LogActivity) and editing one (SessionEdit) share it;
// the park's own look for it is in index.css (park-sheet).
export default function ActivityForm({ activity, onChange, disabled = false }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const icon = activity.sport === 'other' && !activity.own ? { icon: activity.newIcon } : activity.own

  // Changing a time lets go of the exact start and end a saved session had, to the second
  function changeTime(next: Partial<Pick<PendingActivity, 'date' | 'time' | 'hours' | 'minutes'>>) {
    onChange({ ...activity, ...next, fileTimes: null })
  }

  const digits = (text: string) => text.replace(/[^\d]/g, '')

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-4">
      <legend className="sr-only">{t(`tracker.activity.yours.${activity.sport}`)}</legend>
      <section aria-labelledby={`${id}-sport`} className={`${plainTile} p-3.5`}>
        <div className="mb-3 flex items-center gap-3">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${SPORT_COLOURS[activity.sport]}`}>
            <LineIcon path={activityIcon(activity.sport, icon)} size={22} />
          </span>
          <h2 id={`${id}-sport`} className="min-w-0 font-sans text-base font-semibold break-words text-slate-900 dark:text-white">
            {activity.own?.name ?? t(`tracker.activity.yours.${activity.sport}`)}
          </h2>
        </div>
        <SportFields activity={activity} onChange={onChange} />
      </section>

      <section aria-labelledby={`${id}-when`} className={`${plainTile} p-3.5`}>
        <h2 id={`${id}-when`} className={heading}>
          {t('tracker.log.when')}
        </h2>
        <PastDayPicker look="pills" value={activity.date} onChange={(date) => changeTime({ date })} />
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 board-two">
          <div className="min-w-0 max-sm:col-span-2">
            <label htmlFor={`${id}-time`} className={smallLabel}>
              {t('tracker.log.started')}
            </label>
            <input
              id={`${id}-time`}
              type="time"
              required
              value={activity.time}
              onChange={(event) => changeTime({ time: event.target.value })}
              className={`${smallField} pr-3`}
            />
          </div>
          <UnitField id={`${id}-hours`} text={t('tracker.foot.hours')} unit={t('tracker.foot.hoursUnit')}>
            <input
              id={`${id}-hours`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={activity.hours}
              onChange={(event) => changeTime({ hours: digits(event.target.value) })}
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
              value={activity.minutes}
              onChange={(event) => changeTime({ minutes: digits(event.target.value) })}
              className={unitInput}
            />
          </UnitField>
        </div>
      </section>

      <div className="park-effort">
        <h2 className={heading}>
          {t('tracker.activity.effort')} <span className="font-normal tracking-normal normal-case">{t('tracker.foot.optionalShort')}</span>
        </h2>
        {/* '' is no answer: tapping the chosen one again takes it back */}
        <SegmentPicker<Effort | ''>
          label={t('tracker.activity.effort')}
          options={EFFORTS.map((value) => ({ value, label: t(`tracker.activity.efforts.${value}`) }))}
          value={activity.effort ?? ''}
          onChange={(effort) => onChange({ ...activity, effort: effort === '' || effort === activity.effort ? null : effort })}
        />
      </div>
    </fieldset>
  )
}
