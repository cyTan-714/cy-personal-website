import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import ProjectCard from '../components/ProjectCard'
import ApiTile from '../components/home/ApiTile'
import CareerTile from '../components/home/CareerTile'
import ContactTile from '../components/home/ContactTile'
import IntroTile from '../components/home/IntroTile'
import LatelyTrainingTile from '../components/home/LatelyTrainingTile'
import LocationTile from '../components/home/LocationTile'
import StackTile from '../components/home/StackTile'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'

export default function Home() {
  const { t } = useTranslation()
  const { projects, experience } = useContent()
  // No title on the homepage: it uses the full site title from profile.meta
  usePageMeta()

  const featured = projects.filter((project) => project.featured)
  // The first unfinished project, and the first job with promotions.
  // find() gives undefined when nothing matches, and then that tile is left out.
  const building = projects.find((project) => project.inProgress)
  const promotedJob = experience.find((job) => job.progression)

  return (
    <div className="space-y-16">
      {/* The tiles (a "bento grid"). Each tile gets its place in the grid through className.
          Large screens (lg), 6 columns:
            | intro: 4 columns, 2 rows          | live API: 2 |
            |                                   | based in: 2 |
            | currently building: 3 | career: 3              |
            |   (2 rows)            | lately in training: 3  |
            | stack: 4                          | contact: 2  |
          Medium screens (md): 2 columns, currently building on the left beside career and training.
          Phones: 1 column, in the order below. */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <IntroTile className="md:col-span-2 lg:col-span-4 lg:row-span-2" />
        <ApiTile className="lg:col-span-2" />
        <LocationTile className="lg:col-span-2" />
        {building && (
          <ProjectCard project={building} label={t('home.currentlyBuilding')} className="md:row-span-2 lg:col-span-3 lg:row-span-2" />
        )}
        {promotedJob && <CareerTile job={promotedJob} className="lg:col-span-3" />}
        <LatelyTrainingTile className="lg:col-span-3" />
        <StackTile className="lg:col-span-4" />
        <ContactTile className="lg:col-span-2" />
      </div>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{t('home.featured')}</h2>
          <Link to="/projects" className="text-sm font-medium text-accent-700 hover:underline dark:text-accent-300">
            {t('home.allProjects')} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {featured.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </section>
    </div>
  )
}
