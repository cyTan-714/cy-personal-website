import { Link } from 'react-router'
import type { Project } from '../content/types'
import ProjectBadges from './ProjectBadges'
import SectionHeading from './SectionHeading'
import TagList from './TagList'
import { tile } from './layoutStyles'

type Props = {
  project: Project
  label?: string // an optional small heading inside the card, e.g. "Currently building"
  className?: string // extra classes from the parent, e.g. where the card sits in a grid
}

// Cards stay tidy by showing only the first few technologies
const MAX_TAGS = 4

export default function ProjectCard({ project, label, className = '' }: Props) {
  return (
    <Link
      to={`/projects/${project.slug}`}
      className={`${tile} group block p-6 transition hover:border-slate-300 dark:hover:border-slate-700 ${className}`}
    >
      {label && (
        <div className="mb-3">
          <SectionHeading>{label}</SectionHeading>
        </div>
      )}
      <ProjectBadges project={project} />

      <h3 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white group-hover:underline">
        {project.title}
      </h3>
      {project.context && <p className="text-sm text-slate-500 dark:text-slate-400">{project.context}</p>}
      <p className="mt-2 text-sm leading-relaxed">{project.summary}</p>

      <div className="mt-4">
        <TagList items={project.tech} max={MAX_TAGS} />
      </div>
    </Link>
  )
}
