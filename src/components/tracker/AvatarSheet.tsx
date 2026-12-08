import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSaveAvatar } from '../../hooks/useSaveAvatar'
import { sameAvatar } from '../../lib/avatars'
import { accentButton, secondaryButton } from '../buttonStyles'
import Dialog from '../Dialog'
import { formError } from '../formStyles'
import AvatarPicker from './AvatarPicker'

type Props = {
  onClose: () => void
}

// Changing your picture from More: the same choices as Settings > Sharing, in a sheet on phones and a
// window in the middle from sm up. Save closes it once the new picture is saved; Cancel changes nothing.
export default function AvatarSheet({ onClose }: Props) {
  const { t } = useTranslation()
  const { displayName, current, status, error, save } = useSaveAvatar()
  const [choice, setChoice] = useState(current)
  const saving = status === 'saving'

  async function handleSave() {
    // Nothing new: no need to ask the API
    if (sameAvatar(choice, current) || (await save(choice))) onClose()
  }

  return (
    <Dialog
      sheet
      title={t('avatar.title')}
      onClose={onClose}
      footer={
        <div className="space-y-2">
          {status === 'failed' && error && (
            <p role="alert" className={formError}>
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onClose} className={`${secondaryButton} justify-center`}>
              {t('avatar.cancel')}
            </button>
            <button type="button" onClick={handleSave} disabled={saving} className={accentButton}>
              {saving ? t('avatar.saving') : t('avatar.saveShort')}
            </button>
          </div>
        </div>
      }
    >
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">{t('avatar.hintShort')}</p>
      <AvatarPicker value={choice} displayName={displayName} disabled={saving} onChange={setChoice} />
    </Dialog>
  )
}
