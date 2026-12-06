import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { recentDays, today } from '../../lib/pendingSession'
import { choiceButton, choiceChosen, choiceIdle } from '../buttonStyles'
import { fieldLabel, textInput } from '../formStyles'

// Today and the four days before get a button each; anything older goes through Earlier….
// Five days plus Earlier… fit in one row on a laptop and two on a phone.
const RECENT_DAYS = 5

type Props = {
  value: string // the chosen day, like "2026-12-03", or empty while none is chosen
  onChange: (date: string) => void
  // buttons: rows of buttons under a "Day" label (the weight page). pills: one row of round buttons
  // that scrolls sideways, labelled for screen readers only (the When card on the logging screens).
  look?: 'buttons' | 'pills'
}

// A pill: the round look of a day button in the When card
const pill = 'inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition'

// Picks the day of a session you're adding afterwards. Most are from the last few days, so
// those are one tap: Today, Yesterday, Wed 2… Earlier… opens the browser's date field.
export default function PastDayPicker({ value, onChange, look = 'buttons' }: Props) {
  const { t } = useTranslation()
  const recent = recentDays(RECENT_DAYS)
  // Starts on Earlier… when the chosen day is older than the buttons (coming back to change it)
  const [earlier, setEarlier] = useState(() => value !== '' && !recent.some((day) => day.date === value))
  const dateInput = useRef<HTMLInputElement>(null)
  const focusDateInput = useRef(false)

  // After tapping Earlier…, the date field appears and gets the focus, ready to pick
  useEffect(() => {
    if (earlier && focusDateInput.current) {
      focusDateInput.current = false
      dateInput.current?.focus()
    }
  }, [earlier])

  function pickRecent(date: string) {
    setEarlier(false)
    onChange(date)
  }

  function pickEarlier() {
    if (earlier) return
    focusDateInput.current = true
    setEarlier(true)
    onChange('') // no day until you pick one, so a recent day isn't saved by mistake
  }

  function label(index: number, weekday: string, day: number) {
    if (index === 0) return t('tracker.log.today')
    if (index === 1) return t('tracker.log.yesterday')
    return t('tracker.log.dayButton', { weekday, day })
  }

  const pills = look === 'pills'
  const buttonClass = (chosen: boolean) =>
    pills ? `${pill} ${chosen ? choiceChosen : choiceIdle}` : `${choiceButton} ${chosen ? choiceChosen : choiceIdle}`

  // min-w-0: a fieldset is as wide as its content by default, so without it the scrolling row of
  // pills would stretch the card and the page past the screen instead of scrolling
  return (
    <fieldset className="min-w-0">
      <legend className={pills ? 'sr-only' : fieldLabel}>{t('tracker.log.day')}</legend>
      {/* Pills: the negative margins let the row scroll to the card's edges */}
      <div className={pills ? '-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 pb-0.5' : 'mt-1.5 flex flex-wrap gap-2'}>
        {recent.map((day, index) => {
          const chosen = !earlier && value === day.date
          return (
            <button
              key={day.date}
              type="button"
              aria-pressed={chosen}
              onClick={() => pickRecent(day.date)}
              className={buttonClass(chosen)}
            >
              {label(index, day.weekday, day.day)}
            </button>
          )
        })}
        <button
          type="button"
          aria-pressed={earlier}
          onClick={pickEarlier}
          className={buttonClass(earlier)}
        >
          {t('tracker.log.earlier')}
        </button>
      </div>

      {earlier && (
        <div className="mt-3 max-w-xs">
          <label htmlFor="past-date" className={fieldLabel}>
            {t('tracker.log.earlierLabel')}
          </label>
          <input
            id="past-date"
            ref={dateInput}
            type="date"
            required
            min="2020-01-01"
            max={today()}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className={textInput}
          />
        </div>
      )}
    </fieldset>
  )
}
