import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import ApiPing from '../components/ApiPing'
import PageHeader from '../components/PageHeader'
import ProjectBadges from '../components/ProjectBadges'
import ProjectCover from '../components/ProjectCover'
import ScreenGallery from '../components/ScreenGallery'
import TagList from '../components/TagList'
import TileSection from '../components/TileSection'
import { secondaryButton } from '../components/buttonStyles'
import { tile } from '../components/layoutStyles'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'
import NotFound from './NotFound'

export default function ProjectDetail() {
  const { t } = useTranslation()
  const { projects } = useContent()

  // Read :slug from the URL, like $slug in a Laravel controller.
  // /projects/this-website gives slug = 'this-website'
  const { slug } = useParams()
  const project = projects.find((item) => item.slug === slug)

  // Hooks must run on every render in the same order, so this goes before
  // the early return below, never after it
  usePageMeta({
    title: project ? project.title : t('notFound.title'),
    description: project?.summary,
  })

  // No project with that slug (a typo or an old link): show the 404 page instead
  if (!project) {
    return <NotFound />
  }

  // Each section once, placed below in one of two orders
  const overview = (
    <TileSection title={t('projects.overview')}>
      <p className="leading-relaxed">{project.overview}</p>
    </TileSection>
  )
  const highlights = project.highlights && (
    <TileSection title={project.highlights.heading}>
      <ul className="list-disc space-y-2 pl-5 leading-relaxed marker:text-slate-400 dark:marker:text-slate-600">
        {project.highlights.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </TileSection>
  )
  const learned = project.learned && (
    <TileSection title={t('projects.learned')}>
      <p className="leading-relaxed">{project.learned}</p>
    </TileSection>
  )
  const role = project.role && (
    <TileSection title={t('projects.role')}>
      <p className="leading-relaxed">{project.role}</p>
    </TileSection>
  )
  const tech = (
    <TileSection title={t('projects.tech')}>
      <TagList items={project.tech} />
    </TileSection>
  )
  const links = project.links && (
    <TileSection title={t('projects.links')}>
      <ul className="flex flex-wrap gap-2">
        {project.links.map((link) => (
          <li key={link.url}>
            {/* A page of this site (a path like /tracker) stays in the same tab, without a reload.
                Other sites open in a new tab. rel="noopener" without "noreferrer",
                so GitHub's traffic stats can see that visitors came from this site. */}
            {link.url.startsWith('/') ? (
              <Link to={link.url} className={secondaryButton}>
                {link.label}
                <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <a href={link.url} target="_blank" rel="noopener" className={secondaryButton}>
                {link.label}
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </TileSection>
  )

  return (
    <article className="space-y-8">
      <Link
        to="/projects"
        className="inline-block text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <span aria-hidden="true">←</span> {t('projects.back')}
      </Link>

      <PageHeader eyebrow={<ProjectBadges project={project} />} title={project.title} intro={project.context} />

      {project.gallery ? (
        // A project with screenshots: the short story and its tech first, then the screenshots,
        // which fill most of a screen, then the details. On phones it's the same order, one column.
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {/* [&>section]:h-full: the Overview tile stretches to the Tech tile's height beside it */}
            <div className="lg:col-span-2 [&>section]:h-full">{overview}</div>
            {tech}
          </div>

          <ScreenGallery title={project.gallery.title} intro={project.gallery.intro} screens={project.gallery.screens} />

          <div className="grid items-start gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {highlights}
              {learned}
            </div>
            {(role || links) && (
              <div className="space-y-4">
                {role}
                {links}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* The same picture as on the project's card, as a wide banner */}
          {project.cover && (
            <div className={`${tile} overflow-hidden`}>
              <ProjectCover cover={project.cover} size="banner" />
            </div>
          )}

          {/* Large screens: the story on the left (2 columns), quick facts on the right (1 column).
              items-start lets each column keep its own height instead of stretching. */}
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {overview}
              {highlights}
              {learned}
            </div>
            <div className="space-y-4">
              {role}
              {tech}
              {links}
            </div>
          </div>
        </>
      )}

      {project.showApiPing && (
        <TileSection title={t('projects.tryApi')}>
          <ApiPing />
        </TileSection>
      )}
    </article>
  )
}
