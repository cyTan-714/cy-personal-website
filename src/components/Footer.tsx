import { useTranslation } from 'react-i18next'
import { useContent } from '../content'

// The same footer on every page, in CY's World's colours (Parts 111 and 121). On the tracker's pages it
// steps aside on phones, where the tab bar takes the bottom of the screen, and lines up with the page
// beside the tab rail (desk-main) on a computer.
export default function Footer({ tracker }: { tracker: boolean }) {
  const { t } = useTranslation()
  const { profile } = useContent()

  const links = [
    { label: t('contact.github'), href: profile.github, external: true },
    { label: t('contact.linkedin'), href: profile.linkedin, external: true },
    { label: t('contact.email'), href: `mailto:${profile.email}`, external: false },
  ]

  return (
    <footer className={`world-footer relative ${tracker ? 'world-colours max-sm:hidden' : ''}`}>
      {/* Stacked on phones; from 640px wide, copyright on the left and links on the right */}
      <div
        className={`mx-auto flex flex-col gap-3 px-6 pt-6 pb-10 text-sm sm:flex-row sm:items-center sm:justify-between ${tracker ? 'desk-main max-w-5xl' : 'max-w-[82rem]'}`}
      >
        <div className="space-y-1">
          <p>
            © {new Date().getFullYear()} {profile.name} · {t('footer.builtWith')}
          </p>
          <p className="text-xs">{t('footer.privacy')}</p>
        </div>
        <ul className="flex gap-5">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener' : undefined}
                className="font-medium transition"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
