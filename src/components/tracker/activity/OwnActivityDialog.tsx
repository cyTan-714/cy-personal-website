import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { updateOwnActivity, type OwnActivity } from '../../../lib/activities'
import Dialog from '../../Dialog'
import { accentButton, secondaryButton } from '../../buttonStyles'
import { formError } from '../../formStyles'
import OwnActivityFields from './OwnActivityFields'

type Props = {
  activity: OwnActivity
  onSaved: (activity: OwnActivity) => void
  onClose: () => void
}

// Renames an activity of your own, or changes its icon. A name another one has is refused by the API,
// whose message shows here. It's a wooden board, like the other pop-ups on the painted pages.
export default function OwnActivityDialog({ activity, onSaved, onClose }: Props) {
  const { t } = useTranslation()
  const formId = useId()
  const [name, setName] = useState(activity.name)
  const [icon, setIcon] = useState(activity.icon)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !name.trim()) return
    setSaving(true)
    setError(null)
    try {
      onSaved(await updateOwnActivity(activity.id, { name: name.trim(), icon }))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  return (
    <Dialog
      board
      sheet
      title={t('tracker.activity.manage.editTitle')}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className={secondaryButton}>
            {t('tracker.exercise.cancel')}
          </button>
          {/* form={formId}: this button sits outside the form, in the dialog's footer */}
          <button type="submit" form={formId} disabled={saving || !name.trim()} className={accentButton}>
            {saving ? t('tracker.exercise.saving') : t('tracker.exercise.save')}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <OwnActivityFields
          name={name}
          icon={icon}
          clay
          onChange={(next) => {
            setName(next.name)
            setIcon(next.icon)
            setError(null)
          }}
        />
        {error && (
          <p role="alert" className={formError}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  )
}
