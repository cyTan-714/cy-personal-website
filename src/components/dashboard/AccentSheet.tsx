import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/authContext'
import { ACCENT_COLOURS, DEFAULT_ACCENT, isAccentColour, saveAccent, showAccent, type AccentColour } from '../../lib/accent'
import Dialog from '../Dialog'
import { formError } from '../formStyles'

type Props = {
  onClose: () => void
}

// Each colour's dot, in that colour whatever the site's accent is now. Whole class names, so Tailwind
// finds them here.
const DOT: Record<AccentColour, string> = {
  green: 'bg-emerald-400 shadow-emerald-400/50',
  blue: 'bg-blue-400 shadow-blue-400/50',
  violet: 'bg-violet-400 shadow-violet-400/50',
  pink: 'bg-pink-400 shadow-pink-400/50',
  coral: 'bg-red-400 shadow-red-400/50',
  orange: 'bg-orange-400 shadow-orange-400/50',
}

// Picking your accent colour, from the button beside the greeting on Home (Part 93). A tap recolours
// the site at once with a short fade and saves it to your account in the background, so it follows you
// to your other devices. If saving fails, the colour goes back and the sheet says so.
export default function AccentSheet({ onClose }: Props) {
  const { t } = useTranslation()
  const { auth, updateUser } = useAuth()
  const saved = auth.status === 'signedIn' && isAccentColour(auth.user.accentColour) ? auth.user.accentColour : DEFAULT_ACCENT
  const [chosen, setChosen] = useState<AccentColour>(saved)
  const [failed, setFailed] = useState(false)

  function pick(colour: AccentColour) {
    if (colour === chosen) return
    const before = chosen
    setChosen(colour)
    setFailed(false)
    showAccent(colour)
    saveAccent(colour)
      .then(updateUser)
      .catch(() => {
        setChosen(before)
        showAccent(before)
        setFailed(true)
      })
  }

  return (
    <Dialog sheet closeOnBackdrop title={t('tracker.dashboard.accentTitle')} onClose={onClose}>
      <p className="text-sm">{t('tracker.dashboard.accentIntro')}</p>
      <div role="radiogroup" aria-label={t('tracker.dashboard.accentTitle')} className="mt-5 mb-2 grid grid-cols-6 gap-1">
        {ACCENT_COLOURS.map((colour) => {
          const on = colour === chosen
          return (
            <button
              key={colour}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => pick(colour)}
              className={`flex min-h-11 flex-col items-center gap-2 rounded-xl py-1 text-xs ${on ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
            >
              <span
                aria-hidden="true"
                className={`flex size-11 items-center justify-center rounded-full shadow-md ${DOT[colour]} ${on ? 'ring-2 ring-current ring-offset-3 ring-offset-white dark:ring-offset-slate-900' : ''}`}
              >
                {on && (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-slate-950">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </span>
              {t(`tracker.dashboard.accentColours.${colour}`)}
            </button>
          )
        })}
      </div>
      {failed && (
        <p role="alert" className={`mt-3 ${formError}`}>
          {t('tracker.dashboard.accentSaveError')}
        </p>
      )}
    </Dialog>
  )
}
