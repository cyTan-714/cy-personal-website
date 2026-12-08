import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSaveAvatar } from '../../hooks/useSaveAvatar'
import { parseAvatar, sameAvatar } from '../../lib/avatars'
import { accentButton, secondaryButton } from '../buttonStyles'
import Dialog from '../Dialog'
import { formError } from '../formStyles'
import AvatarPicker from './AvatarPicker'
import PhotoCropper from './PhotoCropper'

type Props = {
  onClose: () => void
}

// Changing your picture from More: the same choices as Settings > Sharing, in a sheet on phones and a
// window in the middle from sm up. Save closes it once the new picture is saved; Cancel changes nothing.
// Choosing a photo swaps the sheet for the crop window; saving the crop uploads it and closes both.
export default function AvatarSheet({ onClose }: Props) {
  const { t } = useTranslation()
  const { displayName, current, storedPhoto, status, error, save, upload, remove, touched } = useSaveAvatar()
  const [choice, setChoice] = useState(current)
  const [file, setFile] = useState<File | null>(null)
  const saving = status === 'saving'

  async function handleSave() {
    // Nothing new: no need to ask the API
    if (sameAvatar(choice, current) || (await save(choice))) onClose()
  }

  async function handleUpload(photo: Blob) {
    if (await upload(photo)) onClose()
  }

  async function handleRemove() {
    const updated = await remove()
    if (updated) setChoice(parseAvatar(updated.avatar))
  }

  if (file) {
    return (
      <PhotoCropper
        file={file}
        saving={saving}
        error={status === 'failed' ? error : null}
        // Back to the sheet, with the choices as they were
        onCancel={() => {
          setFile(null)
          touched()
        }}
        onSave={handleUpload}
      />
    )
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
      <AvatarPicker
        value={choice}
        displayName={displayName}
        storedPhoto={storedPhoto}
        disabled={saving}
        onChange={setChoice}
        onPickFile={(next) => {
          touched()
          setFile(next)
        }}
        onRemovePhoto={handleRemove}
      />
    </Dialog>
  )
}
