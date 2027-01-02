import { useTranslation } from 'react-i18next'
import type { OwnActivity } from '../../lib/activities'
import { ownPicture } from '../../lib/sportIcons'

type Props = {
  activity: OwnActivity
  asking: boolean // Remove was tapped: it asks first
  removing: boolean
  error: string | null // why it couldn't be removed
  onEdit: () => void
  onAsk: () => void
  onRemove: () => void
  onKeep: () => void
}

// One of your own activities on the board beside Pip's chest: its tile, its name, and the buttons to change it or take it
// off your list. Taking it off is asked right here, so you see which one it's about.
export default function ChestRow({ activity, asking, removing, error, onEdit, onAsk, onRemove, onKeep }: Props) {
  const { t } = useTranslation()
  const { name, icon } = activity
  return (
    <li className="chest-row">
      <div>
        <img src={ownPicture(icon)} width={168} height={168} alt="" draggable={false} />
        <b>{name}</b>
        {!asking && (
          <>
            <button type="button" aria-label={t('tracker.activity.manage.editLabel', { name })} onClick={onEdit} className="chest-edit">
              {t('tracker.activity.manage.edit')}
            </button>
            <button type="button" aria-label={t('tracker.activity.manage.removeLabel', { name })} onClick={onAsk} className="chest-bin">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5M14 11v5" />
              </svg>
            </button>
          </>
        )}
      </div>
      {asking && (
        <div role="group" aria-label={t('tracker.activity.manage.removeLabel', { name })} className="chest-ask">
          <p>{t('tracker.activity.manage.confirm')}</p>
          <div>
            <button type="button" disabled={removing} onClick={onRemove} className="chest-remove">
              {removing ? t('tracker.activity.manage.removing') : t('tracker.activity.manage.remove')}
            </button>
            <button type="button" autoFocus onClick={onKeep}>
              {t('tracker.activity.manage.keep')}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </li>
  )
}
