import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSaveAvatar } from '../../hooks/useSaveAvatar'
import { parseAvatar, sameAvatar } from '../../lib/avatars'
import { secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'
import AvatarPicker from './AvatarPicker'
import PhotoCropper from './PhotoCropper'

// Your picture, at the top of Settings > Sharing. Like the display name it has a Save button, so
// trying pictures out changes nothing anyone else sees until you choose one. A new photo is the
// exception: saving it in the crop window uploads it and makes it your picture straight away.
export default function AvatarSetting() {
  const { t } = useTranslation()
  const { displayName, current, storedPhoto, status, error, save, upload, remove, touched } = useSaveAvatar()
  const [choice, setChoice] = useState(current)
  // The photo being cropped, between choosing it and saving (or cancelling) the crop window
  const [file, setFile] = useState<File | null>(null)
  const changed = !sameAvatar(choice, current)
  const saving = status === 'saving'

  async function handleUpload(photo: Blob) {
    const updated = await upload(photo)
    if (updated) {
      setChoice(parseAvatar(updated.avatar))
      setFile(null)
    }
  }

  async function handleRemove() {
    const updated = await remove()
    // Your picture goes back to the default if it was the photo; an icon you'd picked stays
    if (updated) setChoice(parseAvatar(updated.avatar))
  }

  return (
    <div>
      <p className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">{t('avatar.title')}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('avatar.hint')}</p>
      <div className="mt-3">
        <AvatarPicker
          value={choice}
          displayName={displayName}
          storedPhoto={storedPhoto}
          disabled={saving}
          onChange={(next) => {
            setChoice(next)
            touched()
          }}
          onPickFile={(next) => {
            touched()
            setFile(next)
          }}
          onRemovePhoto={handleRemove}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => save(choice)}
          disabled={!changed || saving}
          className={`${secondaryButton} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {saving && !file ? t('avatar.saving') : t('avatar.save')}
        </button>
        <p aria-live="polite" className="text-sm">
          {status === 'saved' && <span className="text-accent-700 dark:text-accent-400">{t('avatar.saved')}</span>}
          {/* An upload that failed says so in the crop window instead */}
          {status === 'failed' && error && !file && <span className={formError}>{error}</span>}
        </p>
      </div>
      {file && (
        <PhotoCropper
          file={file}
          saving={saving}
          error={status === 'failed' ? error : null}
          onCancel={() => {
            setFile(null)
            touched()
          }}
          onSave={handleUpload}
        />
      )}
    </div>
  )
}
