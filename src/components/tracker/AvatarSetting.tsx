import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSaveAvatar } from '../../hooks/useSaveAvatar'
import { sameAvatar } from '../../lib/avatars'
import { secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'
import AvatarPicker from './AvatarPicker'

// Your picture, at the top of Settings > Sharing. Like the display name it has a Save button, so
// trying pictures out changes nothing anyone else sees until you choose one.
export default function AvatarSetting() {
  const { t } = useTranslation()
  const { displayName, current, status, error, save, touched } = useSaveAvatar()
  const [choice, setChoice] = useState(current)
  const changed = !sameAvatar(choice, current)

  return (
    <div>
      <p className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">{t('avatar.title')}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('avatar.hint')}</p>
      <div className="mt-3">
        <AvatarPicker
          value={choice}
          displayName={displayName}
          disabled={status === 'saving'}
          onChange={(next) => {
            setChoice(next)
            touched()
          }}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => save(choice)}
          disabled={!changed || status === 'saving'}
          className={`${secondaryButton} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {status === 'saving' ? t('avatar.saving') : t('avatar.save')}
        </button>
        <p aria-live="polite" className="text-sm">
          {status === 'saved' && <span className="text-accent-700 dark:text-accent-400">{t('avatar.saved')}</span>}
          {status === 'failed' && error && <span className={formError}>{error}</span>}
        </p>
      </div>
    </div>
  )
}
