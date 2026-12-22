import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { Cover, Project } from '../../content/types'
import ProjectCover from '../ProjectCover'
import FlowIcon from './FlowIcon'

// Cards stay tidy with the first few technologies
const MAX_TAGS = 4

// One card on the Projects page (CY's World, Part 115): the picture on the left and the words on
// the right once the card itself is at least 36rem wide (a container query, so it follows the card,
// not the screen), the picture on top when it's narrower. Personal projects get a peach picture area,
// work projects a plain cream one. The whole card is one link; "Read more" only looks like a button.
export default function WorldProjectCard({ project }: { project: Project }) {
  const { t } = useTranslation()
  const work = project.kind === 'work'
  return (
    <Link to={`/projects/${project.slug}`} className="world-card world-lift group @container block p-3 sm:p-3.5">
      <div className="world-proj-grid">
        {project.cover && (
          <div className={`world-proj-art ${work ? 'world-proj-art-work' : ''}`}>
            <Picture cover={project.cover} />
          </div>
        )}
        <div className="flex flex-col px-2 pb-2 @xl:py-2 @xl:pr-3 @xl:pl-0">
          <div className="flex flex-wrap gap-1.5">
            <span className="world-chip">{work ? t('world.work') : t('world.personal')}</span>
            {work && project.context && <span className="world-chip">{project.context}</span>}
            {project.inProgress && (
              <span className="world-chip world-chip-live">
                <span aria-hidden="true" className="world-pulse" />
                {t('world.inProgress')}
              </span>
            )}
          </div>
          <h3 className="world-ink mt-2.5 font-world text-2xl font-extrabold tracking-tight sm:text-[1.7rem]">{project.title}</h3>
          <p className="world-ink2 mt-1.5 text-[15px] leading-relaxed">{project.summary}</p>
          {project.role && (
            <p className="world-ink2 mt-2 text-sm leading-relaxed">
              <span className="world-ink font-semibold">{t('world.myPart')}:</span> {project.role}
            </p>
          )}
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {project.tech.slice(0, MAX_TAGS).map((tech) => (
              <li key={tech} className="world-chip">
                {tech}
              </li>
            ))}
            {project.tech.length > MAX_TAGS && <li className="world-chip world-muted">+{project.tech.length - MAX_TAGS}</li>}
          </ul>
          <div className="mt-auto pt-5">
            <span className="world-btn-main">
              {t('world.projectsPage.readMore')}{' '}
              <span aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1">
                →
              </span>
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

// Work flows with icons are drawn here; every other picture reuses the site's project covers.
function Picture({ cover }: { cover: Cover }) {
  if (cover.kind === 'flow' && cover.icons) {
    const icons = cover.icons
    return (
      <ol aria-hidden="true" className="world-flow" style={{ '--steps': cover.steps.length } as CSSProperties}>
        {cover.steps.map((step, index) => (
          <li key={step} className="world-flow-step">
            <span className={`world-flow-icon ${index === cover.steps.length - 1 ? 'world-flow-icon-last' : ''}`}>
              {icons[index] && <FlowIcon name={icons[index]} />}
            </span>
            <span className="world-flow-label">{step}</span>
          </li>
        ))}
      </ol>
    )
  }
  return <ProjectCover cover={cover} />
}
