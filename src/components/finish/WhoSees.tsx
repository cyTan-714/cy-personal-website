import { useTranslation } from 'react-i18next'
import { VISIBILITIES, type Visibility } from '../../lib/tracker'

type Props = {
  value: Visibility
  usual: Visibility | null // your default from the settings, which gets a small mark
  hint: string // what the chosen one shows others
  disabled: boolean
  onChange: (value: Visibility) => void
}

// Who can see it? Four big buttons, and under them what the chosen one means. They're radio buttons underneath, so the
// arrow keys work and a screen reader says which one is chosen.
export default function WhoSees({ value, usual, hint, disabled, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <fieldset disabled={disabled} className="glowstone-panel glowstone-who">
      <legend>{t('tracker.log.whoSees')}</legend>
      <div>
        {VISIBILITIES.map((option) => (
          <label key={option}>
            <input type="radio" name="visibility" value={option} checked={value === option} onChange={() => onChange(option)} />
            <span>
              {t(`tracker.visibility.${option}`)}
              {option === usual && <small>{t('tracker.log.yourDefault')}</small>}
            </span>
          </label>
        ))}
      </div>
      <p aria-live="polite">{hint}</p>
    </fieldset>
  )
}
