import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import WorldRibbon, { CardStraps } from '../components/world/WorldRibbon'
import { useContent } from '../content'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { usePageMeta } from '../hooks/usePageMeta'
import { TOOLBOX } from '../lib/techLogos'
import { track } from '../lib/track'

// Pip posting a letter (CY's World, Part 117), drawn by CY's image generator and cut out
const IMG = '/images/world/contact'

type Channel = {
  label: string
  value: string
  icon: ReactNode
  href?: string // makes the value a link
  external?: boolean // opens in a new tab
}

// Shorter, easier-to-read links, a bit like PHP's parse_url():
// "https://www.linkedin.com/in/cy-tan" becomes "linkedin.com/in/cy-tan"
function displayUrl(url: string) {
  const { hostname, pathname } = new URL(url)
  return hostname.replace(/^www\./, '') + pathname
}

// Contact as Pip's little mailbox (CY's World, Part 117): the invitation and buttons beside Pip
// posting a letter, then the four ways to reach me as envelopes. Copying the email makes Pip hop
// and say so.
export default function Contact() {
  const { t } = useTranslation()
  const { profile } = useContent()
  usePageMeta({ title: t('nav.contact') })
  // The copy logic lives in a hook, shared with the Contact card on the homepage.
  // `status: copyStatus` renames `status` to `copyStatus` for this page.
  const { status: copyStatus, copy } = useCopyToClipboard()

  // Prepared here, then looped over below, like building an array in a
  // Laravel controller and using @foreach in the Blade view
  const channels: Channel[] = [
    { label: t('contact.email'), value: profile.email, href: `mailto:${profile.email}`, icon: <MailIcon /> },
    {
      label: t('contact.linkedin'),
      value: displayUrl(profile.linkedin),
      href: profile.linkedin,
      external: true,
      icon: <LinkedInMark />,
    },
    {
      label: t('contact.github'),
      value: displayUrl(profile.github),
      href: profile.github,
      external: true,
      icon: <GitHubMark />,
    },
    { label: t('contact.location'), value: profile.location, icon: <PinIcon /> },
  ]

  return (
    <div className="space-y-12 sm:space-y-14">
      <div className="world-contact-top">
        <div>
          <h1 className="world-title world-dot-title">{t('contact.title')}</h1>
          <p className="world-ink2 mt-5 max-w-xl text-lg leading-relaxed">{profile.contactIntro}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a href={`mailto:${profile.email}`} className="world-btn-main">
              {t('contact.emailMe')}
            </a>
            <button
              type="button"
              onClick={() => {
                track('email_copy')
                void copy(profile.email)
              }}
              className="world-btn"
            >
              {t('contact.copyEmail')}
            </button>
            {/* aria-live: screen readers announce the message when it appears */}
            <p aria-live="polite" className="text-sm font-semibold">
              {copyStatus === 'copied' && <span className="world-good-text">{t('contact.copied')}</span>}
              {copyStatus === 'failed' && <span className="text-red-700 dark:text-red-400">{t('contact.copyFailed')}</span>}
            </p>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          {/* The class is only there while "Copied!" shows, so every copy plays the hop again */}
          <img
            src={`${IMG}/mailbox-560.webp`}
            srcSet={`${IMG}/mailbox-560.webp 560w, ${IMG}/mailbox-1120.webp 1120w`}
            sizes="(min-width: 1024px) 36rem, 100vw"
            width={560}
            height={332}
            alt=""
            className={`world-art world-mailbox w-full ${copyStatus === 'copied' ? 'world-hop' : ''}`}
          />
          {copyStatus === 'copied' && (
            <span aria-hidden="true" className="world-bubble" style={{ '--bx': '14%', '--by': '6%' } as CSSProperties}>
              {t('contact.copied')}
            </span>
          )}
        </div>
      </div>

      <section aria-labelledby="contact-channels" className="world-card relative p-4 pt-12 sm:p-7 sm:pt-14">
        <CardStraps />
        <WorldRibbon id="contact-channels" icon="mail">
          {t('world.contactPage.channels')}
        </WorldRibbon>
        <ul className="grid gap-5 md:grid-cols-2 md:gap-6">
          {channels.map((channel) => (
            <li key={channel.label} className="world-envelope">
              <div className="world-envelope-inner">
                <span aria-hidden="true" className="world-envelope-seal" />
                <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center">
                  {channel.icon}
                </span>
                <span aria-hidden="true" className="world-envelope-line" />
                <div className="min-w-0">
                  <p className="world-ink font-world text-xl font-extrabold tracking-tight sm:text-[1.4rem]">{channel.label}</p>
                  {/* target and rel are only set on external links. React leaves out
                      any attribute whose value is undefined. */}
                  {channel.href ? (
                    <a
                      href={channel.href}
                      target={channel.external ? '_blank' : undefined}
                      rel={channel.external ? 'noopener' : undefined}
                      className="world-ink2 world-link-line break-words"
                    >
                      {channel.value}
                      {channel.external && <span aria-hidden="true" className="ml-1">↗</span>}
                    </a>
                  ) : (
                    <p className="world-ink2 break-words">{channel.value}</p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function MailIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="var(--w-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
    </svg>
  )
}

function PinIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="38" height="38">
      <path d="M12 22s7-6.6 7-12.5a7 7 0 0 0-14 0C5 15.4 12 22 12 22z" fill="var(--w-accent)" />
      <circle cx="12" cy="9.5" r="2.8" fill="var(--w-card)" />
    </svg>
  )
}

// LinkedIn's "in" square in its blue. Simple Icons doesn't carry LinkedIn, so it's drawn here.
function LinkedInMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="38" height="38">
      <rect width="24" height="24" rx="4.5" fill="#0A66C2" />
      <circle cx="7" cy="7.2" r="1.7" fill="#fff" />
      <path d="M5.5 10h3v8.5h-3zM10.5 10h2.9v1.3c.5-.9 1.6-1.6 3.1-1.6 2.6 0 3.5 1.6 3.5 4.1v4.7h-3v-4.2c0-1.1-.3-2-1.5-2s-1.9.9-1.9 2v4.2h-3.1z" fill="#fff" />
    </svg>
  )
}

function GitHubMark() {
  const github = TOOLBOX.find((logo) => logo.name === 'GitHub')
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="38" height="38" className="world-ink" fill="currentColor">
      <path d={github?.path} />
    </svg>
  )
}
