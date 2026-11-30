import { useTranslation } from 'react-i18next'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import SkillGroups from '../components/SkillGroups'
import TagList from '../components/TagList'
import TileSection from '../components/TileSection'
import { primaryButton } from '../components/buttonStyles'
import { labelRow, tile } from '../components/layoutStyles'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'
import type { Job } from '../content/types'

type JobItemProps = {
  job: Job
  isLast: boolean
}

// One job on the timeline: a dot, a line down to the next job, then the job's card.
// Only this page uses it, so it lives in this file.
function JobItem({ job, isLast }: JobItemProps) {
  const { t } = useTranslation()

  return (
    <li className="relative pb-4 pl-8 last:pb-0">
      {/* The line down to the next dot, through the gap between the cards. The last job doesn't need one. */}
      {!isLast && (
        <span aria-hidden="true" className="absolute top-8 left-[5px] h-full w-px bg-slate-200 dark:bg-slate-800" />
      )}
      {/* The dot, level with the job title. It's drawn after the line, so its fill
          (the page's background colour) covers the line behind it. */}
      <span
        aria-hidden="true"
        className="absolute top-8 left-0 size-[11px] rounded-full border-2 border-slate-400 bg-slate-50 dark:border-slate-500 dark:bg-slate-950"
      />

      <div className={`${tile} p-6`}>
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{job.title}</h3>
          <p className="shrink-0 text-sm text-slate-500 dark:text-slate-400">{job.period}</p>
        </div>
        <p className="text-slate-600 dark:text-slate-400">
          {job.company}
          {job.industry && ` · ${job.industry}`}
        </p>

        {job.progression && (
          <ol
            aria-label={t('resume.progression')}
            className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-xs"
          >
            {job.progression.map((step, index) => (
              <li key={step.title} className="flex items-center gap-1.5">
                {/* An arrow before every step except the first, like @unless ($loop->first) in Blade */}
                {index > 0 && <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">→</span>}
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-700 dark:text-slate-300">
                  {step.title} <span className="font-normal text-slate-500 dark:text-slate-400">· {step.date}</span>
                </span>
              </li>
            ))}
          </ol>
        )}

        <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed marker:text-slate-400 dark:marker:text-slate-600">
          {job.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
      </div>
    </li>
  )
}

export default function Resume() {
  const { t } = useTranslation()
  const { profile, experience } = useContent()
  usePageMeta({ title: t('nav.resume') })

  // The name the PDF is saved under, e.g. "Tan-Chee-Yang-Resume.pdf" instead of "resume.pdf"
  const pdfFileName = `${profile.name.replaceAll(' ', '-')}-Resume.pdf`

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('resume.title')}
        intro={`${profile.name} · ${profile.headline.title} · ${profile.headline.focus}`}
      >
        {/* download: the browser saves the file under this name instead of opening it */}
        <a href="/resume.pdf" download={pdfFileName} className={primaryButton}>
          {t('resume.download')}
        </a>
      </PageHeader>

      <section>
        <SectionHeading>{t('resume.experience')}</SectionHeading>
        {/* Newest job first, in the same order as experience.ts */}
        <ol className="mt-4">
          {experience.map((job, index) => (
            <JobItem
              key={`${job.company}-${job.period}`}
              job={job}
              isLast={index === experience.length - 1}
            />
          ))}
        </ol>
      </section>

      <TileSection title={t('resume.skills')}>
        <div className="space-y-4">
          <SkillGroups groups={profile.skills.production} />
          {/* Same two-column layout as the groups above, so everything lines up */}
          <div className={labelRow}>
            <p className="text-sm font-medium text-slate-900 dark:text-white">{t('resume.buildingWith')}</p>
            <TagList items={profile.skills.building} variant="highlight" />
          </div>
        </div>
      </TileSection>

      <div className="grid gap-4 md:grid-cols-2">
        <TileSection title={t('resume.education')}>
          <h3 className="font-semibold text-slate-900 dark:text-white">{profile.education.degree}</h3>
          <p className="text-slate-600 dark:text-slate-400">{profile.education.school}</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{profile.education.years}</p>
        </TileSection>

        <TileSection title={t('resume.languages')}>
          <dl className="space-y-2">
            {profile.languages.map((language) => (
              <div key={language.name} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <dt className="text-sm font-medium text-slate-900 dark:text-white">{language.name}</dt>
                <dd className="text-sm text-slate-600 dark:text-slate-400">{language.level}</dd>
              </div>
            ))}
          </dl>
        </TileSection>
      </div>
    </div>
  )
}
