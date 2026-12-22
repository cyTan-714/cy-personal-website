import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useContent } from '../../content'
import type { Project } from '../../content/types'
import ProjectCover from '../ProjectCover'
import WorldHeading from './WorldHeading'

// Cards stay tidy with the first few technologies
const MAX_TAGS = 4

// Selected projects (CY's World, Part 113): what I'm building now first, then the featured ones.
// Each card says what it is, my part in it and the stack. The first is wider from 1024px.
export default function WorldProjects() {
  const { t } = useTranslation()
  const { projects } = useContent()
  const building = projects.find((project) => project.inProgress)
  const shown = [...(building ? [building] : []), ...projects.filter((project) => project.featured && project !== building)].slice(0, 3)

  return (
    <section aria-labelledby="world-projects">
      <WorldHeading id="world-projects" title={t('world.projectsTitle')} sub={t('world.projectsSub')} link={{ to: '/projects', label: t('world.allProjects') }} />
      <div className="world-projects mt-6">
        {shown.map((project) => (
          <ProjectTile key={project.slug} project={project} />
        ))}
      </div>
      <Link to="/projects" className="world-btn mt-5 w-full sm:hidden">
        {t('world.allProjects')} <span aria-hidden="true">→</span>
      </Link>
    </section>
  )
}

function ProjectTile({ project }: { project: Project }) {
  const { t } = useTranslation()
  const meta = [project.kind === 'work' ? t('world.work') : t('world.personal'), project.inProgress ? t('world.inProgress') : project.context]
    .filter(Boolean)
    .join(' · ')
  return (
    <Link to={`/projects/${project.slug}`} className="world-card world-lift group flex flex-col overflow-hidden">
      {project.cover && (
        <div className="world-cover">
          <ProjectCover cover={project.cover} />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="world-muted text-xs font-bold tracking-[0.06em] uppercase">{meta}</p>
        <h3 className="world-ink mt-1 font-world text-2xl font-extrabold tracking-tight">{project.title}</h3>
        <p className="world-ink2 mt-2 text-[15px] leading-relaxed">{project.summary}</p>
        {project.role && (
          <p className="world-ink2 mt-2 text-sm">
            <span className="world-ink font-semibold">{t('world.myPart')}:</span> {project.role}
          </p>
        )}
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
          {project.tech.slice(0, MAX_TAGS).map((tech) => (
            <li key={tech} className="world-chip">
              {tech}
            </li>
          ))}
          {project.tech.length > MAX_TAGS && <li className="world-chip world-muted">+{project.tech.length - MAX_TAGS}</li>}
        </ul>
      </div>
    </Link>
  )
}
