import { Trans, useTranslation } from 'react-i18next'
import WorldProjectCard from '../components/world/WorldProjectCard'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'

// Projects in CY's World (Part 115): the title, then Personal first (what I'm building now)
// and Work after it, two wide cards per row from 1024px and one column below that.
export default function Projects() {
  const { t } = useTranslation()
  const { projects } = useContent()
  usePageMeta({ title: t('nav.projects') })

  // What I'm building now comes first (sort keeps the rest in their projects.ts order)
  const personal = projects
    .filter((project) => project.kind === 'personal')
    .sort((a, b) => Number(Boolean(b.inProgress)) - Number(Boolean(a.inProgress)))
  const work = projects.filter((project) => project.kind === 'work')
  // "Work · DCAP Digital · Fintech": the company and industry, once, from the work projects
  const workContexts = [...new Set(work.map((project) => project.context).filter(Boolean))]

  const groups = [
    { id: 'projects-personal', heading: t('projects.personal'), sub: [], items: personal },
    { id: 'projects-work', heading: t('projects.work'), sub: workContexts, items: work },
  ]

  return (
    <div className="space-y-10 sm:space-y-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <p className="world-h2 text-2xl! sm:text-3xl!">{t('world.projectsPage.eyebrow')}</p>
          {/* The title with its orange pill: <pill> in the translation marks where it goes */}
          <h1 className="world-title world-about-title mt-3">
            <Trans i18nKey="world.projectsPage.title" components={{ pill: <span className="world-name" /> }} />
          </h1>
          <p className="world-ink2 mt-5 leading-relaxed sm:text-[1.05rem]">{t('projects.intro')}</p>
        </div>
        {/* Pip peeking out from the bushes, drawn by CY's image generator and cut out */}
        <img
          src="/images/world/projects/pip-projects-360.webp"
          srcSet="/images/world/projects/pip-projects-360.webp 360w, /images/world/projects/pip-projects-720.webp 720w"
          sizes="(width >= 1024px) 18rem, 12rem"
          alt=""
          width={720}
          height={419}
          className="world-art w-48 shrink-0 self-end sm:w-56 lg:w-72"
        />
      </header>

      {groups.map((group) => (
        <section key={group.id} aria-labelledby={group.id}>
          <h2 id={group.id} className="world-h2">
            {group.heading}
            {group.sub.map((part) => (
              <span key={part} className="world-ink2 text-[0.7em]">
                {' · '}
                {part}
              </span>
            ))}
          </h2>
          <div className="mt-5 grid gap-4 lg:grid-cols-2 lg:gap-5">
            {group.items.map((project) => (
              <WorldProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
