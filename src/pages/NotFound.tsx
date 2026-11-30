import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../components/buttonStyles'
import { tile } from '../components/layoutStyles'
import { usePageMeta } from '../hooks/usePageMeta'

// Shown for any URL that doesn't match a page, and for unknown project slugs
export default function NotFound() {
  const { t } = useTranslation()
  usePageMeta({ title: t('notFound.title') })

  return (
    <section className={`relative ${tile} px-6 py-16 text-center sm:py-24`}>
      {/* Asks search engines not to list this page. React 19 moves <meta> tags
          into <head> for us, and removes this one when you leave the page. */}
      <meta name="robots" content="noindex" />
      {/* Faint dots behind the text, fading out towards the edges, like on the homepage */}
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute inset-0 rounded-2xl [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
      />

      <div className="relative">
        {/* Decoration only: the heading below says the same thing for screen readers */}
        <p aria-hidden="true" className="font-display text-7xl font-bold tracking-tight text-slate-300 dark:text-slate-700">
          404
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">{t('notFound.title')}</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">{t('notFound.message')}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className={primaryButton}>
            {t('notFound.backHome')}
          </Link>
          <Link to="/projects" className={secondaryButton}>
            {t('notFound.viewProjects')}
          </Link>
        </div>
      </div>
    </section>
  )
}
