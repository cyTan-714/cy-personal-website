import { useTranslation } from 'react-i18next'
import { useContent } from '../../content'
import WorldHeading from './WorldHeading'

// What I work with (CY's World, Part 113): what I use in production, and what I'm building with now
export default function WorldStack() {
  const { t } = useTranslation()
  const { profile } = useContent()
  const groups = [
    { title: t('home.inProduction'), items: profile.skills.shortlist.production, tone: 'world-dot-ink' },
    { title: t('home.buildingWith'), items: profile.skills.shortlist.building, tone: 'world-dot-accent' },
  ]

  return (
    <section aria-labelledby="world-stack" className="flex flex-col">
      <WorldHeading id="world-stack" title={t('world.stackTitle')} sub={t('world.stackSub')} />
      <div className="world-card mt-6 flex-1 space-y-5 p-5 sm:p-6">
        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="world-ink flex items-center gap-2 text-sm font-bold">
              <span aria-hidden="true" className={`size-2.5 rounded-full ${group.tone}`} />
              {group.title}
            </h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {group.items.map((item) => (
                <li key={item} className="world-tag">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
