import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { saveCoachNote } from '../../lib/coachNote'
import Switch from './Switch'

// Settings > Coach's note (Part 110): the weekly AI note on Home, on or off. It saves at once on its own
// endpoint, and turning it off deletes the saved notes, so it's its own section rather than part of the
// settings Save. On goes back if saving fails.
export default function CoachNoteSetting({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const { t } = useTranslation()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  async function change(next: boolean) {
    onChange(next)
    setSaving(true)
    setError(false)
    try {
      onChange((await saveCoachNote(next)).on)
    } catch {
      onChange(!next)
      setError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p id="coach-setting-label" className="font-medium text-slate-900 dark:text-white">
            {t('tracker.coach.settingLabel')}
          </p>
          <p id="coach-setting-hint" className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('tracker.coach.settingHint')}
          </p>
        </div>
        <Switch on={on} onChange={change} labelledBy="coach-setting-label" describedBy="coach-setting-hint" disabled={saving} />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
          {t('tracker.coach.couldntSave')}
        </p>
      )}
    </>
  )
}
