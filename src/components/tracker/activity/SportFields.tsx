import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ACTIVITY_ICONS,
  BADMINTON_FORMATS,
  MAX_ACTIVITY_NAME,
  MAX_GAMES,
  MUAY_THAI_WORK,
  RIDE_PLACES,
  SWIM_PLACES,
  SWIM_STROKES,
  YOGA_FOCUS,
  YOGA_STYLES,
  gamesWon,
} from '../../../lib/activities'
import { activityDistance, type PendingActivity } from '../../../lib/pendingActivity'
import { OWN_ICONS } from '../../../lib/sportIcons'
import { formatPace100, formatSpeed } from '../../../lib/tracker'
import { choiceChosen, choiceIdle } from '../../buttonStyles'
import LineIcon from '../LineIcon'
import SegmentPicker from '../SegmentPicker'
import UnitField, { smallField, smallLabel, unitInput } from '../UnitField'
import { accentLink } from '../trackerStyles'
import ChipPicker from './ChipPicker'
import CountStepper from './CountStepper'

type Props = {
  activity: PendingActivity
  onChange: (activity: PendingActivity) => void
}

const hint = 'text-[13px] text-slate-500 dark:text-slate-400'
const digits = (text: string) => text.replace(/[^\d]/g, '')
const decimals = (text: string) => text.replace(/[^\d.,]/g, '')

// A list of choices with one added, or taken out when it's in there already
function toggled<T>(chosen: T[], value: T) {
  return chosen.includes(value) ? chosen.filter((item) => item !== value) : [...chosen, value]
}

// "Climb (optional)"
function Optional({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <>
      {children} <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.foot.optionalShort')}</span>
    </>
  )
}

// How long it was, in seconds, from what's typed so far (0 until then), for the pace and the speed
function typedSeconds(activity: PendingActivity) {
  return (Number(activity.hours.trim() || 0) * 60 + Number(activity.minutes.trim() || 0)) * 60
}

const scoreBox =
  'h-11 w-14 rounded-xl border border-slate-300 bg-white text-center font-display text-lg font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500'

// Singles, doubles or mixed, and each game's score, if you kept it. Who won is worked out.
function BadmintonFields({ activity, onChange }: Props) {
  const { t } = useTranslation()
  const { games } = activity
  const id = useId()
  const scored = games.filter((game) => game.you !== '' && game.them !== '').map((game) => ({ you: Number(game.you), them: Number(game.them) }))

  function score(index: number, side: 'you' | 'them', text: string) {
    onChange({ ...activity, games: games.map((game, at) => (at === index ? { ...game, [side]: digits(text) } : game)) })
  }

  return (
    <>
      <SegmentPicker
        label={t('tracker.activity.format')}
        options={BADMINTON_FORMATS.map((value) => ({ value, label: t(`tracker.activity.formats.${value}`) }))}
        value={activity.format}
        onChange={(format) => onChange({ ...activity, format })}
      />
      <div role="group" aria-labelledby={id}>
        <div className="flex items-baseline justify-between gap-3">
          <p id={id} className={smallLabel}>
            <Optional>{t('tracker.activity.games')}</Optional>
          </p>
          {scored.length > 0 && (
            <p aria-live="polite" className="text-[13px] font-semibold text-accent-700 dark:text-accent-400">
              {t('tracker.activity.wonOf', { won: gamesWon(scored), count: scored.length })}
            </p>
          )}
        </div>
        <div aria-hidden="true" className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="w-15" />
          <span className="w-14 text-center">{t('tracker.activity.you')}</span>
          <span className="w-2" />
          <span className="w-14 text-center">{t('tracker.activity.them')}</span>
        </div>
        <ul className="mt-1 space-y-2">
          {games.map((game, index) => {
            const done = game.you !== '' && game.them !== ''
            const gap = Number(game.you) - Number(game.them)
            return (
              <li key={index} className="flex items-center gap-2">
                <span aria-hidden="true" className="w-15 shrink-0 text-sm whitespace-nowrap text-slate-500 dark:text-slate-400">
                  {t('tracker.activity.gameNumber', { number: index + 1 })}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={2}
                  placeholder="–"
                  aria-label={t('tracker.activity.yourScore', { number: index + 1 })}
                  value={game.you}
                  onChange={(event) => score(index, 'you', event.target.value)}
                  className={scoreBox}
                />
                <span aria-hidden="true" className="w-2 text-center text-slate-400">
                  –
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={2}
                  placeholder="–"
                  aria-label={t('tracker.activity.theirScore', { number: index + 1 })}
                  value={game.them}
                  onChange={(event) => score(index, 'them', event.target.value)}
                  className={scoreBox}
                />
                {done && (
                  <span
                    className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${
                      gap > 0 ? 'bg-accent-50 text-accent-800 dark:bg-accent-400/10 dark:text-accent-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {t(gap > 0 ? 'tracker.activity.won' : gap < 0 ? 'tracker.activity.lost' : 'tracker.activity.tied')}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
        {games.length < MAX_GAMES && (
          <button type="button" onClick={() => onChange({ ...activity, games: [...games, { you: '', them: '' }] })} className={accentLink}>
            + {t('tracker.activity.addGame')}
          </button>
        )}
      </div>
    </>
  )
}

// The pool and its laps, which give the distance, or open water with a distance of its own; then the
// main stroke. The pace per 100 m shows once it's known.
function SwimmingFields({ activity, onChange }: Props) {
  const { t, i18n } = useTranslation()
  const id = useId()
  const inPool = activity.pool !== 'openWater'
  const distance = activityDistance(activity)
  const pace = formatPace100(distance, typedSeconds(activity))

  return (
    <>
      <SegmentPicker
        label={t('tracker.activity.pool')}
        options={SWIM_PLACES.map((value) => ({ value, label: t(`tracker.activity.pools.${value}`) }))}
        value={activity.pool}
        onChange={(pool) => onChange({ ...activity, pool })}
      />
      {inPool ? (
        <div className="grid grid-cols-2 gap-4">
          <CountStepper
            name={t('tracker.activity.laps')}
            label={<Optional>{t('tracker.activity.laps')}</Optional>}
            value={activity.laps}
            max={1000}
            step={2}
            first={20}
            onChange={(laps) => onChange({ ...activity, laps })}
          />
          <div className="min-w-0">
            <p className={smallLabel}>{t('tracker.foot.distance')}</p>
            <p aria-live="polite" className="mt-1 flex h-11 items-center gap-1 whitespace-nowrap">
              <span className="font-display text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
                {distance === null ? '–' : distance.toLocaleString(i18n.language)}
              </span>
              {distance !== null && <span className="text-[13px] text-slate-500 dark:text-slate-400">{t('tracker.foot.metresUnit')}</span>}
            </p>
          </div>
        </div>
      ) : (
        <UnitField id={`${id}-distance`} text={<Optional>{t('tracker.foot.distance')}</Optional>} unit={t('tracker.foot.metresUnit')}>
          <input
            id={`${id}-distance`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            placeholder="–"
            value={activity.distance}
            onChange={(event) => onChange({ ...activity, distance: digits(event.target.value) })}
            className={unitInput}
          />
        </UnitField>
      )}
      <ChipPicker
        label={<Optional>{t('tracker.activity.stroke')}</Optional>}
        options={SWIM_STROKES.map((value) => ({ value, label: t(`tracker.activity.strokes.${value}`) }))}
        chosen={activity.stroke ? [activity.stroke] : []}
        onToggle={(stroke) => onChange({ ...activity, stroke: activity.stroke === stroke ? null : stroke })}
      />
      {(pace || (inPool && activity.laps === '')) && (
        <p aria-live="polite" className={hint}>
          {pace ? t('tracker.activity.per100', { pace }) : t('tracker.activity.lapHint')}
        </p>
      )}
    </>
  )
}

// What you trained, and the rounds, if you counted them
function MuayThaiFields({ activity, onChange }: Props) {
  const { t } = useTranslation()
  const total = Number(activity.rounds || 0) * Number(activity.roundMinutes || 0)
  return (
    <>
      <ChipPicker
        label={t('tracker.activity.work')}
        options={MUAY_THAI_WORK.map((value) => ({ value, label: t(`tracker.activity.works.${value}`) }))}
        chosen={activity.work}
        onToggle={(work) => onChange({ ...activity, work: toggled(activity.work, work) })}
      />
      <div className="grid grid-cols-2 gap-4">
        <CountStepper
          name={t('tracker.activity.rounds')}
          label={<Optional>{t('tracker.activity.rounds')}</Optional>}
          value={activity.rounds}
          max={50}
          first={5}
          onChange={(rounds) => onChange({ ...activity, rounds })}
        />
        <CountStepper
          name={t('tracker.activity.roundMinutes')}
          value={activity.roundMinutes}
          max={30}
          first={3}
          onChange={(roundMinutes) => onChange({ ...activity, roundMinutes })}
        />
      </div>
      <p aria-live="polite" className={hint}>
        {total > 0 ? t('tracker.activity.roundsTotal', { count: total }) : t('tracker.activity.roundsHint')}
      </p>
    </>
  )
}

// Outdoors, with a distance and a climb, or an indoor bike, which doesn't climb
function CyclingFields({ activity, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const outdoors = activity.ride === 'outdoors'
  const speed = formatSpeed(activityDistance(activity), typedSeconds(activity))
  return (
    <>
      <SegmentPicker
        label={t('tracker.activity.ride')}
        options={RIDE_PLACES.map((value) => ({ value, label: t(`tracker.activity.rides.${value}`) }))}
        value={activity.ride}
        onChange={(ride) => onChange({ ...activity, ride })}
      />
      <div className={`grid gap-2.5 ${outdoors ? 'grid-cols-2' : ''}`}>
        <DistanceField activity={activity} onChange={onChange} />
        {outdoors && (
          <UnitField id={`${id}-climb`} text={<Optional>{t('tracker.foot.climb')}</Optional>} unit={t('tracker.foot.metresUnit')}>
            <input
              id={`${id}-climb`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              placeholder="–"
              value={activity.climb}
              onChange={(event) => onChange({ ...activity, climb: digits(event.target.value) })}
              className={unitInput}
            />
          </UnitField>
        )}
      </div>
      {speed && (
        <p aria-live="polite" className={hint}>
          {t('tracker.activity.speedLine', { speed })}
        </p>
      )}
    </>
  )
}

function DistanceField({ activity, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <UnitField id={id} text={<Optional>{t('tracker.foot.distance')}</Optional>} unit={t('tracker.foot.kmUnit')}>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        maxLength={7}
        placeholder="–"
        value={activity.distance}
        onChange={(event) => onChange({ ...activity, distance: decimals(event.target.value) })}
        className={unitInput}
      />
    </UnitField>
  )
}

function YogaFields({ activity, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <>
      <ChipPicker
        label={t('tracker.activity.style')}
        options={YOGA_STYLES.map((value) => ({ value, label: t(`tracker.activity.styles.${value}`) }))}
        chosen={activity.style ? [activity.style] : []}
        onToggle={(style) => onChange({ ...activity, style })}
      />
      <ChipPicker
        label={<Optional>{t('tracker.activity.focus')}</Optional>}
        options={YOGA_FOCUS.map((value) => ({ value, label: t(`tracker.activity.focuses.${value}`) }))}
        chosen={activity.focus}
        onToggle={(focus) => onChange({ ...activity, focus: toggled(activity.focus, focus) })}
      />
    </>
  )
}

// An activity of your own: a new one gets a name and an icon first; one from your list has them already
function OwnFields({ activity, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <>
      {activity.own === null && (
        <>
          <div>
            <label htmlFor={`${id}-name`} className={smallLabel}>
              {t('tracker.activity.ownName')}
            </label>
            <input
              id={`${id}-name`}
              type="text"
              maxLength={MAX_ACTIVITY_NAME}
              autoComplete="off"
              placeholder={t('tracker.activity.ownPlaceholder')}
              value={activity.newName}
              onChange={(event) => onChange({ ...activity, newName: event.target.value })}
              className={`${smallField} pr-3 placeholder:text-slate-400 dark:placeholder:text-slate-500`}
            />
          </div>
          <div role="group" aria-labelledby={`${id}-icon`}>
            <p id={`${id}-icon`} className={smallLabel}>
              {t('tracker.activity.icon')}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ACTIVITY_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  aria-label={t(`tracker.activity.icons.${icon}`)}
                  aria-pressed={activity.newIcon === icon}
                  onClick={() => onChange({ ...activity, newIcon: icon })}
                  className={`inline-flex size-11 items-center justify-center rounded-xl border transition ${activity.newIcon === icon ? choiceChosen : choiceIdle}`}
                >
                  <LineIcon path={OWN_ICONS[icon]} size={22} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      <DistanceField activity={activity} onChange={onChange} />
      {activity.own === null && <p className={hint}>{t('tracker.activity.ownHint')}</p>}
    </>
  )
}

const FIELDS = {
  badminton: BadmintonFields,
  swimming: SwimmingFields,
  muayThai: MuayThaiFields,
  cycling: CyclingFields,
  yoga: YogaFields,
  other: OwnFields,
}

// The details of the activity's own sport
export default function SportFields({ activity, onChange }: Props) {
  const Fields = FIELDS[activity.sport]
  return (
    <div className="space-y-4">
      <Fields activity={activity} onChange={onChange} />
    </div>
  )
}
