import { Link } from 'react-router'
import type { Project } from '../content/types'
import ProjectBadges from './ProjectBadges'
import ProjectCover from './ProjectCover'
import SectionHeading from './SectionHeading'
import TagList from './TagList'
import { tile } from './layoutStyles'

type Props = {
  project: Project
  label?: string // an optional small heading inside the card, e.g. "Currently building"
  showCover?: boolean // false leaves out the picture at the top
  className?: string // extra classes from the parent, e.g. where the card sits in a grid
}

// Cards stay tidy by showing only the first few technologies
const MAX_TAGS = 4

// On hover the card lifts a little and gets a soft shadow.
// motion-safe: skips the movement for visitors who asked for less motion.
// hover: only applies on devices with a mouse, so a tap on a phone doesn't leave it "stuck".
const hoverLift =
  'transition hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5 motion-safe:hover:-translate-y-1 dark:hover:border-slate-700 dark:hover:shadow-black/40'

export default function ProjectCard({ project, label, showCover = true, className = '' }: Props) {
  return (
    <Link to={`/projects/${project.slug}`} className={`${tile} ${hoverLift} group flex flex-col overflow-hidden ${className}`}>
      {showCover && project.cover && <ProjectCover cover={project.cover} />}

      <div className="p-6">
        {label && (
          <div className="mb-3">
            <SectionHeading>{label}</SectionHeading>
          </div>
        )}
        <ProjectBadges project={project} />

        <h3 className="mt-3 text-lg font-semibold text-slate-900 group-hover:underline dark:text-white">
          {project.title}
        </h3>
        {project.context && <p className="text-sm text-slate-500 dark:text-slate-400">{project.context}</p>}
        <p className="mt-2 text-sm leading-relaxed">{project.summary}</p>

        <div className="mt-4">
          <TagList items={project.tech} max={MAX_TAGS} />
        </div>
      </div>
    </Link>
  )
}
