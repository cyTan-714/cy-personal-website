import { useTranslation } from 'react-i18next'
import { useContent } from '../../content'
import { useCopyToClipboard, type CopyStatus } from '../../hooks/useCopyToClipboard'
import { track } from '../../lib/track'

// Get in touch (CY's World, Part 113): a warm orange card at the end of Home with the ways to reach me
export default function WorldContact() {
  const { t } = useTranslation()
  const { profile } = useContent()
  const { status, copy } = useCopyToClipboard()
  const copyLabels: Record<CopyStatus, string> = {
    idle: t('contact.copyEmail'),
    copied: t('contact.copied'),
    failed: t('home.copyFailed'),
  }

  return (
    <section aria-labelledby="world-contact" className="world-contact">
      <div className="min-w-0">
        <h2 id="world-contact" className="font-world text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t('world.contactTitle')}
        </h2>
        <p className="mt-2 max-w-xl leading-relaxed text-white/90">{profile.contactIntro}</p>
        <p className="mt-2 font-semibold break-words">{profile.email}</p>
      </div>
      <div className="flex flex-wrap gap-2.5 lg:justify-end">
        <a href={`mailto:${profile.email}`} className="world-contact-main">
          {t('contact.emailMe')}
        </a>
        <button
          type="button"
          onClick={() => {
            track('email_copy')
            void copy(profile.email)
          }}
          className="world-contact-btn min-w-32"
        >
          {copyLabels[status]}
        </button>
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="world-contact-btn">
          {t('contact.linkedin')}
        </a>
        <a href={profile.github} target="_blank" rel="noopener noreferrer" className="world-contact-btn">
          {t('contact.github')}
        </a>
      </div>
      <p aria-live="polite" className="sr-only">
        {status !== 'idle' && copyLabels[status]}
      </p>
    </section>
  )
}
