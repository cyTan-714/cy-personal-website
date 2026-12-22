import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import ApiPing from '../components/ApiPing'
import ScreenGallery from '../components/ScreenGallery'
import WorldProjectPicture from '../components/world/WorldProjectPicture'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'
import NotFound from './NotFound'

// A project's own page in CY's World (Part 116), one template for every project:
// the title and summary, the picture as a big banner, the overview, then the story on the left
// (what I built, what I learned) and the quick facts on the right (my role, tech, links, the API demo).
// A project with screenshots shows its gallery between the overview and the two columns.
// Phones: one column with the quick facts BEFORE the long lists, so role and tech are found first.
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

  const work = project.kind === 'work'
  // Some overviews say exactly what the summary under the title already says: show it once
  const showOverview = project.overview.trim() !== project.summary.trim()
  const hasStory = Boolean(project.highlights || project.learned)

  return (
    <article className="space-y-5 sm:space-y-6">
      <div>
        <Link to="/projects" className="world-back">
          <span aria-hidden="true">←</span> {t('world.projectsPage.all')}
        </Link>
        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="world-chip">{work ? t('world.work') : t('world.personal')}</span>
          {project.context && <span className="world-chip">{project.context}</span>}
          {project.inProgress && (
            <span className="world-chip world-chip-live">
              <span aria-hidden="true" className="world-pulse" />
              {t('world.inProgress')}
            </span>
          )}
        </div>
        <h1 className="world-title world-detail-title mt-3">{project.title}</h1>
        <p className="world-ink2 mt-3 max-w-5xl leading-relaxed sm:text-[1.05rem]">{project.summary}</p>
      </div>

      {/* A project with screenshots shows them in its gallery instead, so it has no banner */}
      {project.cover && !project.gallery && (
        <div className="world-card world-detail-banner">
          <WorldProjectPicture cover={project.cover} big />
        </div>
      )}

      {showOverview && (
        <section aria-labelledby="project-overview" className="world-card p-5 sm:p-6">
          <h2 id="project-overview" className="world-h3">
            {t('projects.overview')}
          </h2>
          <p className="world-ink2 mt-2 leading-relaxed">{project.overview}</p>
        </section>
      )}

      {project.gallery && (
        <ScreenGallery title={project.gallery.title} intro={project.gallery.intro} screens={project.gallery.screens} />
      )}

      <div className={`world-detail-grid ${hasStory ? '' : 'world-detail-grid-solo'}`}>
        {/* First in the page so phones see it first; from 1024px the grid moves it to the right */}
        <aside className="world-detail-side space-y-5">
          {project.role && (
            <section aria-labelledby="project-role" className="world-card world-detail-role p-5 sm:p-6">
              <h2 id="project-role" className="world-h3">
                {t('projects.role')}
              </h2>
              <p className="world-ink mt-2 leading-relaxed">{project.role}</p>
            </section>
          )}

          <section aria-labelledby="project-tech" className="world-card p-5 sm:p-6">
            <h2 id="project-tech" className="world-h3">
              {t('projects.tech')}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {project.tech.map((tech) => (
                <li key={tech} className="world-chip world-chip-lg">
                  {tech}
                </li>
              ))}
            </ul>
          </section>

          {project.links && (
            <section aria-labelledby="project-links" className="world-card p-5 sm:p-6">
              <h2 id="project-links" className="world-h3">
                {t('projects.links')}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {project.links.map((link) => (
                  <li key={link.url}>
                    {/* A page of this site (a path like /tracker) stays in the same tab, without a reload.
                        Other sites open in a new tab. rel="noopener" without "noreferrer",
                        so GitHub's traffic stats can see that visitors came from this site. */}
                    {link.url.startsWith('/') ? (
                      <Link to={link.url} className="world-btn">
                        {link.label} <span aria-hidden="true">→</span>
                      </Link>
                    ) : (
                      <a href={link.url} target="_blank" rel="noopener" className="world-btn">
                        {link.label} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project.showApiPing && (
            <section aria-labelledby="project-api" className="world-card p-5 sm:p-6">
              <h2 id="project-api" className="world-h3">
                {t('projects.tryApi')}
              </h2>
              <div className="mt-3">
                <ApiPing />
              </div>
            </section>
          )}
        </aside>

        {hasStory && (
          <div className="world-card world-detail-main p-5 sm:p-7">
            {project.highlights && (
              <section aria-labelledby="project-built">
                <h2 id="project-built" className="world-h3">
                  {project.highlights.heading}
                </h2>
                <ul className="world-ink2 world-list mt-3 space-y-2.5 leading-relaxed">
                  {project.highlights.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
            {project.highlights && project.learned && <hr className="world-rule my-6" />}
            {project.learned && (
              <section aria-labelledby="project-learned">
                <h2 id="project-learned" className="world-h3">
                  {t('projects.learned')}
                </h2>
                <p className="world-ink2 mt-2 leading-relaxed">{project.learned}</p>
              </section>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
