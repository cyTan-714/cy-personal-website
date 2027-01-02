import { useTranslation } from 'react-i18next'
import { HOLD_COLOURS, type HoldColour } from '../../lib/tracker'
import { holdSwatch } from '../tracker/holdColours'

type Props = {
  labelledBy: string
  value: HoldColour | null
  onChange: (value: HoldColour | null) => void
}

// The colour of a problem's holds, if you want to keep it. Tapping the chosen colour again clears it.
export default function HoldColours({ labelledBy, value, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <div role="group" aria-labelledby={labelledBy} className="boulder-colours">
      {HOLD_COLOURS.map((colour) => (
        <button
          key={colour}
          type="button"
          aria-pressed={value === colour}
          aria-label={t('tracker.bouldering.holds', { colour: t(`tracker.holdColours.${colour}`) })}
          onClick={() => onChange(value === colour ? null : colour)}
        >
          <span aria-hidden="true" className={holdSwatch[colour]} />
        </button>
      ))}
    </div>
  )
}
