import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useContent } from '../../content'
import ProfilePhoto from '../ProfilePhoto'
import { primaryButton, secondaryButton } from '../buttonStyles'
import { tile } from '../layoutStyles'

type Props = {
  className?: string // where the tile sits in the grid, decided by the homepage
}

// The big first tile: availability, name, headline, intro, buttons and photo
export default function IntroTile({ className = '' }: Props) {
  const { t } = useTranslation()
  const { profile } = useContent()

  return (
    <section className={`relative ${tile} p-6 sm:p-8 ${className}`}>
      {/* Dots in the top-right corner. The mask fades them out towards the rest
          of the tile, and rounded-2xl keeps them inside the tile's round corners. */}
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute inset-0 rounded-2xl [mask-image:radial-gradient(ellipse_at_88%_18%,black,transparent_65%)]"
      />

      {/* relative keeps this content above the dots. On phones the photo sits on top. */}
      <div className="relative flex flex-col-reverse items-start gap-7 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 py-1 pr-3 pl-2.5 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <span className="size-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
              {profile.availability}
            </span>
            <span>{profile.location}</span>
          </div>

          <h1 className="mt-5 text-4xl leading-tight font-semibold tracking-tight text-slate-900 md:text-5xl dark:text-white">
            {profile.name}
          </h1>
          <p className="mt-3 text-xl font-medium text-slate-900 dark:text-white">
            {profile.headline.title} · <span className="text-accent-700 dark:text-accent-300">{profile.headline.focus}</span>
          </p>
          <p className="mt-4 max-w-xl leading-relaxed">{profile.intro}</p>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link to="/projects" className={primaryButton}>
              {t('home.viewWork')}
              <span aria-hidden="true">→</span>
            </Link>
            {/* A plain <a> for a file in /public; it opens in a new tab */}
            <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className={secondaryButton}>
              {t('home.downloadResume')}
            </a>
            <Link to="/contact" className={secondaryButton}>
              {t('home.contactMe')}
            </Link>
          </div>
        </div>

        <ProfilePhoto name={profile.name} initials={profile.initials} photo={profile.photo} />
      </div>
    </section>
  )
}
