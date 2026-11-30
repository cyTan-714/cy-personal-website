import { useTranslation } from 'react-i18next'
import PageHeader from '../components/PageHeader'
import ProjectCard from '../components/ProjectCard'
import SectionHeading from '../components/SectionHeading'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'

export default function Projects() {
  const { t } = useTranslation()
  const { projects } = useContent()
  usePageMeta({ title: t('nav.projects') })

  // One section per kind of project. filter() keeps the order from projects.ts.
  const groups = [
    {
      kind: 'work',
      heading: t('projects.work'),
      items: projects.filter((project) => project.kind === 'work'),
    },
    {
      kind: 'personal',
      heading: t('projects.personal'),
      items: projects.filter((project) => project.kind === 'personal'),
    },
  ]

  return (
    <div className="space-y-12">
      <PageHeader title={t('projects.title')} intro={t('projects.intro')} />

      {groups.map((group) => (
        <section key={group.kind}>
          <SectionHeading>{group.heading}</SectionHeading>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {group.items.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
