import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { ACTIVITY_ICONS, MAX_ACTIVITY_NAME, type ActivityIcon } from '../../../lib/activities'
import { OWN_ICONS, ownPicture } from '../../../lib/sportIcons'
import { choiceChosen, choiceIdle } from '../../buttonStyles'
import LineIcon from '../LineIcon'
import { smallField, smallLabel } from '../UnitField'

type Props = {
  name: string
  icon: ActivityIcon
  clay?: boolean // the icons as clay tiles, on the board beside Pip's chest
  onChange: (next: { name: string; icon: ActivityIcon }) => void
}

// The name and icon of an activity of your own: on the form for a new one, and when you change one
export default function OwnActivityFields({ name, icon, clay = false, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  return (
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
          value={name}
          onChange={(event) => onChange({ name: event.target.value, icon })}
          className={`${smallField} pr-3 placeholder:text-slate-400 dark:placeholder:text-slate-500`}
        />
      </div>
      <div role="group" aria-labelledby={`${id}-icon`}>
        <p id={`${id}-icon`} className={smallLabel}>
          {t('tracker.activity.icon')}
        </p>
        <div className={clay ? 'chest-icons' : 'mt-1.5 flex flex-wrap gap-1.5'}>
          {ACTIVITY_ICONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={t(`tracker.activity.icons.${option}`)}
              aria-pressed={icon === option}
              onClick={() => onChange({ name, icon: option })}
              className={clay ? undefined : `inline-flex size-11 items-center justify-center rounded-xl border transition ${icon === option ? choiceChosen : choiceIdle}`}
            >
              {clay ? <img src={ownPicture(option)} alt="" draggable={false} /> : <LineIcon path={OWN_ICONS[option]} size={22} />}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
