import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { primaryButton, secondaryButton } from '../components/buttonStyles'
import { labelRow } from '../components/layoutStyles'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'

type ContactRow = {
  label: string
  value: string
  href?: string // makes the value a link
  external?: boolean // opens in a new tab
}

type CopyStatus = 'idle' | 'copied' | 'failed'

const linkClass =
  'font-medium text-slate-900 dark:text-white underline decoration-slate-300 dark:decoration-slate-600 underline-offset-4 transition hover:decoration-slate-900 dark:hover:decoration-white'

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
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')

  async function copyEmail() {
    try {
      // The browser's clipboard. It only works on https:// pages and localhost.
      await navigator.clipboard.writeText(profile.email)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  // Two seconds after "Copied!" appears, hide it again. The function we return
  // is the cleanup: React runs it if copyStatus changes again or the visitor
  // leaves the page first, so an old timer never fires late.
  useEffect(() => {
    if (copyStatus !== 'copied') return
    const timer = setTimeout(() => setCopyStatus('idle'), 2000)
    return () => clearTimeout(timer)
  }, [copyStatus])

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
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{t('contact.title')}</h1>
        <p className="mt-4 max-w-2xl leading-relaxed">{profile.contactIntro}</p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href={`mailto:${profile.email}`} className={primaryButton}>
            {t('contact.emailMe')}
          </a>
          <button type="button" onClick={copyEmail} className={secondaryButton}>
            {t('contact.copyEmail')}
          </button>
          {/* aria-live: screen readers announce the message when it appears */}
          <p aria-live="polite" className="text-sm font-medium">
            {copyStatus === 'copied' && <span className="text-emerald-700 dark:text-emerald-400">{t('contact.copied')}</span>}
            {copyStatus === 'failed' && <span className="text-red-700 dark:text-red-400">{t('contact.copyFailed')}</span>}
          </p>
        </div>
      </section>

      {/* target and rel are only set on external links. React leaves out
          any attribute whose value is undefined. */}
      <dl className="max-w-2xl divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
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
