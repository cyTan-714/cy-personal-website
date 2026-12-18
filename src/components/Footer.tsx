import { useTranslation } from 'react-i18next'
import { useContent } from '../content'

type Props = {
  hideOnPhones?: boolean // the tracker's pages, where the tab bar takes the bottom of a phone's screen
  world?: boolean // the public pages (CY's World, Part 111): no rule, warm text, as wide as the page
}

export default function Footer({ hideOnPhones = false, world = false }: Props) {
  const { t } = useTranslation()
  const { profile } = useContent()

  const links = [
    { label: t('contact.github'), href: profile.github, external: true },
    { label: t('contact.linkedin'), href: profile.linkedin, external: true },
    { label: t('contact.email'), href: `mailto:${profile.email}`, external: false },
  ]

  return (
    <footer
      className={`relative ${world ? 'world-footer' : 'border-t border-slate-200 dark:border-slate-800'} ${hideOnPhones ? 'max-sm:hidden' : ''}`}
    >
      {/* Stacked on phones; from 640px wide, copyright on the left and links on the right */}
      <div
        className={`mx-auto flex flex-col gap-3 px-6 py-6 text-sm sm:flex-row sm:items-center sm:justify-between ${world ? 'max-w-[82rem] pb-10' : 'max-w-5xl text-slate-500 dark:text-slate-400'}`}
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
                className={world ? 'font-medium transition' : 'transition hover:text-slate-900 dark:hover:text-white'}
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
