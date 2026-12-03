import { useTranslation } from 'react-i18next'
import { useContent } from '../../content'
import { useCopyToClipboard, type CopyStatus } from '../../hooks/useCopyToClipboard'
import { track } from '../../lib/track'
import SectionHeading from '../SectionHeading'

type Props = {
  className?: string
}

// This tile flips the colours: dark in light mode, light in dark mode.
// The normal buttons would disappear on it, so it has its own flipped pair.
const emailButton =
  'inline-flex min-h-11 items-center rounded-xl bg-white px-4 text-sm font-medium text-slate-900 transition hover:bg-slate-200 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-700'
// min-w-28 keeps the Copy button from shrinking when its text changes to "Copied!"
const copyButton =
  'inline-flex min-h-11 min-w-28 items-center justify-center rounded-xl border border-white/30 px-4 text-sm font-medium transition hover:bg-white/10 dark:border-slate-900/30 dark:hover:bg-slate-900/10'

export default function ContactTile({ className = '' }: Props) {
  const { t } = useTranslation()
  const { profile } = useContent()
  const { status, copy } = useCopyToClipboard()

  // What the Copy button says in each state
  const copyLabels: Record<CopyStatus, string> = {
    idle: t('contact.copyEmail'),
    copied: t('contact.copied'),
    failed: t('home.copyFailed'),
  }

  // [--focus-color:…] changes the keyboard outline colour for everything inside
  // this tile (the :focus-visible rule in index.css reads --focus-color),
  // so the outline stays easy to see on the flipped background.
  // reveal: fades in on scroll like the other tiles (this one doesn't use the tile class).
  return (
    <section
      className={`reveal flex flex-col gap-2.5 rounded-2xl bg-slate-900 p-6 text-white [--focus-color:var(--color-accent-400)] dark:bg-slate-50 dark:text-slate-900 dark:[--focus-color:var(--color-accent-700)] ${className}`}
    >
      <SectionHeading variant="inverted">{t('nav.contact')}</SectionHeading>
      <p className="font-display text-3xl font-semibold">{t('contact.title')}</p>
      <p className="break-words text-white/80 dark:text-slate-900/80">{profile.email}</p>

      {/* mt-auto pushes the buttons to the bottom when the tile is stretched taller */}
      <div className="mt-auto flex flex-wrap gap-2 pt-1.5">
        <a href={`mailto:${profile.email}`} className={emailButton}>
          {t('contact.emailMe')}
        </a>
        <button
          type="button"
          onClick={() => {
            track('email_copy')
            void copy(profile.email) // void: start copying, without waiting for it here
          }}
          className={copyButton}
        >
          {copyLabels[status]}
        </button>
      </div>

      {/* Screen readers don't always notice a button's text changing, so the result is also
          put in an aria-live area. sr-only hides it on screen but not from screen readers. */}
      <p aria-live="polite" className="sr-only">
        {status !== 'idle' && copyLabels[status]}
      </p>
    </section>
  )
}
