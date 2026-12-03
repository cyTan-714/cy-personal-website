import { useTranslation } from 'react-i18next'
import PageHeader from '../components/PageHeader'
import { primaryButton, secondaryButton } from '../components/buttonStyles'
import { labelRow, tile } from '../components/layoutStyles'
import { useContent } from '../content'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { usePageMeta } from '../hooks/usePageMeta'
import { track } from '../lib/track'

type ContactRow = {
  label: string
  value: string
  href?: string // makes the value a link
  external?: boolean // opens in a new tab
}

const linkClass =
  'font-medium text-slate-900 dark:text-white underline decoration-accent-300 dark:decoration-accent-700 underline-offset-4 transition hover:decoration-accent-600 dark:hover:decoration-accent-400'

// Shorter, easier-to-read links, a bit like PHP's parse_url():
// "https://www.linkedin.com/in/cy-tan" becomes "linkedin.com/in/cy-tan"
function displayUrl(url: string) {
  const { hostname, pathname } = new URL(url)
  return hostname.replace(/^www\./, '') + pathname
}

export default function Contact() {
  const { t } = useTranslation()
  const { profile } = useContent()
  usePageMeta({ title: t('nav.contact') })
  // The copy logic lives in a hook, shared with the Contact tile on the homepage.
  // `status: copyStatus` renames `status` to `copyStatus` for this page.
  const { status: copyStatus, copy } = useCopyToClipboard()

  // Prepared here, then looped over below, like building an array in a
  // Laravel controller and using @foreach in the Blade view
  const rows: ContactRow[] = [
    { label: t('contact.email'), value: profile.email, href: `mailto:${profile.email}` },
    {
      label: t('contact.linkedin'),
      value: displayUrl(profile.linkedin),
      href: profile.linkedin,
      external: true,
    },
    {
      label: t('contact.github'),
      value: displayUrl(profile.github),
      href: profile.github,
      external: true,
    },
    { label: t('contact.location'), value: profile.location },
  ]

  return (
    <div className="space-y-8">
      <PageHeader title={t('contact.title')} intro={profile.contactIntro}>
        <div className="flex flex-wrap items-center gap-3">
          <a href={`mailto:${profile.email}`} className={primaryButton}>
            {t('contact.emailMe')}
          </a>
          <button
            type="button"
            onClick={() => {
              track('email_copy')
              void copy(profile.email)
            }}
            className={secondaryButton}
          >
            {t('contact.copyEmail')}
          </button>
          {/* aria-live: screen readers announce the message when it appears */}
          <p aria-live="polite" className="text-sm font-medium">
            {copyStatus === 'copied' && <span className="text-emerald-700 dark:text-emerald-400">{t('contact.copied')}</span>}
            {copyStatus === 'failed' && <span className="text-red-700 dark:text-red-400">{t('contact.copyFailed')}</span>}
          </p>
        </div>
      </PageHeader>

      {/* target and rel are only set on external links. React leaves out
          any attribute whose value is undefined. */}
      <dl className={`max-w-2xl divide-y divide-slate-200 dark:divide-slate-800 ${tile}`}>
        {rows.map((row) => (
          <div key={row.label} className={`${labelRow} items-baseline px-5 py-4`}>
            <dt className="text-sm font-medium text-slate-900 dark:text-white">{row.label}</dt>
            <dd className="min-w-0 break-words">
              {row.href ? (
                <a
                  href={row.href}
                  target={row.external ? '_blank' : undefined}
                  rel={row.external ? 'noopener' : undefined}
                  className={linkClass}
                >
                  {row.value}
                  {row.external && <span aria-hidden="true" className="ml-1">↗</span>}
                </a>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
