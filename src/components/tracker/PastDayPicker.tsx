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
}

// Picks the day of a session you're adding afterwards. Most are from the last few days, so
// those are one tap: Today, Yesterday, Wed 2… Earlier… opens the browser's date field.
export default function PastDayPicker({ value, onChange }: Props) {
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

  return (
    <fieldset>
      <legend className={fieldLabel}>{t('tracker.log.day')}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {recent.map((day, index) => {
          const chosen = !earlier && value === day.date
          return (
            <button
              key={day.date}
              type="button"
              aria-pressed={chosen}
              onClick={() => pickRecent(day.date)}
              className={`${choiceButton} ${chosen ? choiceChosen : choiceIdle}`}
            >
              {label(index, day.weekday, day.day)}
            </button>
          )
        })}
        <button
          type="button"
          aria-pressed={earlier}
          onClick={pickEarlier}
          className={`${choiceButton} ${earlier ? choiceChosen : choiceIdle}`}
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
