import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AccentSheet from './AccentSheet'

// The round button at the end of Home's greeting: a ring of all six colours around a dot in your
// current accent (accent-orb in index.css). It opens the sheet to pick another (Part 93).
export default function AccentButton() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const label = t('tracker.dashboard.accentButton')
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={label} title={label} className="accent-orb relative size-11 shrink-0 rounded-full">
        <span aria-hidden="true" className="absolute inset-2.5 rounded-full bg-accent-500 dark:bg-accent-400" />
      </button>
      {open && <AccentSheet onClose={() => setOpen(false)} />}
    </>
  )
}
