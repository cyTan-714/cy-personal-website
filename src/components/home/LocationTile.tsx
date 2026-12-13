import { useTranslation } from 'react-i18next'
import { useContent } from '../../content'
import SectionHeading from '../SectionHeading'
import { tile } from '../layoutStyles'

type Props = {
  className?: string
}

// Where I'm based and how I'd like to work, next to a small map-like picture
export default function LocationTile({ className = '' }: Props) {
  const { t } = useTranslation()
  const { profile } = useContent()

  return (
    <section className={`${tile} flex items-center gap-4 p-6 ${className}`}>
      <div className="min-w-0 flex-1">
        <SectionHeading>{t('home.basedIn')}</SectionHeading>
        <p className="mt-1.5 font-display text-2xl font-semibold text-slate-900 dark:text-white">{profile.city}</p>
        {/* text-balance: if this wraps, both lines get a similar length instead of one lonely word.
            break-keep: Chinese can break between any two characters, so this keeps place names whole
            and wraps only at the punctuation (English wraps at spaces as before). */}
        <p className="mt-1 text-sm text-balance break-keep text-slate-500 dark:text-slate-400">{profile.workPreference}</p>
      </div>

      {/* Just decoration: the dot pattern with smaller gaps, and a marker on top */}
      <div
        aria-hidden="true"
        className="dot-grid relative size-18 shrink-0 rounded-2xl bg-slate-100 [--dot-size:9px] dark:bg-slate-800"
      >
        <span className="absolute top-7 left-10 size-2.5 rounded-full bg-accent-500 ring-4 ring-accent-500/25" />
      </div>
    </section>
  )
}
