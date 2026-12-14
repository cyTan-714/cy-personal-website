import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WORKOUT_COVERS } from '../../lib/workoutCovers'
import { accentButton } from '../buttonStyles'
import Dialog from '../Dialog'
import CoverArt from './CoverArt'

type Props = {
  cover: string | null // the workout's cover now
  onPick: (cover: string | null) => void // null: no cover
  onClose: () => void
}

// "Choose a cover": the 8 pictures and No cover, in two columns in a sheet from the bottom on
// phones, three from sm so all nine fit in the window. Tapping one only marks it; "Use this cover" hands it to the form, which saves it with
// the workout. A key this site doesn't know marks nothing, and is kept unless you pick another.
export default function CoverPicker({ cover, onPick, onClose }: Props) {
  const { t } = useTranslation()
  const [chosen, setChosen] = useState(cover)
  const options = [...WORKOUT_COVERS, null]

  return (
    <Dialog
      title={t('tracker.edit.coverPickTitle')}
      onClose={onClose}
      sheet
      rise
      footer={
        <button type="button" onClick={() => onPick(chosen)} className={`${accentButton} w-full`}>
          {t('tracker.edit.coverUse')}
        </button>
      }
    >
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.edit.coverPickHint')}</p>
      <div role="group" aria-label={t('tracker.edit.coverPickTitle')} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {options.map((option) => {
          const on = chosen === option
          return (
            <button
              key={option ?? 'none'}
              type="button"
              aria-pressed={on}
              onClick={() => setChosen(option)}
              className={`rounded-2xl text-left transition ${
                on ? 'ring-3 ring-accent-600 ring-offset-2 ring-offset-white dark:ring-accent-400 dark:ring-offset-slate-900' : ''
              }`}
            >
              <CoverArt cover={option} className="h-28 rounded-2xl sm:h-32">
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-blue-950/90 to-transparent" />
                <span className="absolute bottom-2.5 left-3 text-sm font-semibold text-white">
                  {t(`tracker.covers.${option ?? 'none'}`)}
                </span>
                {on && (
                  <span aria-hidden="true" className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-accent-400 text-slate-950">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  </span>
                )}
              </CoverArt>
            </button>
          )
        })}
      </div>
    </Dialog>
  )
}
