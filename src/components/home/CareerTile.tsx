import { useTranslation } from 'react-i18next'
import type { Job } from '../../content/types'
import SectionHeading from '../SectionHeading'
import { tile } from '../layoutStyles'

type Props = {
  job: Job
  className?: string
}

// One step for each title held in the job. Earlier steps are outlined circles
// joined by a line; the latest step is a filled circle.
export default function CareerTile({ job, className = '' }: Props) {
  const { t } = useTranslation()
  const steps = job.progression ?? []

  return (
    <section className={`${tile} p-6 ${className}`}>
      <SectionHeading>{t('home.career')}</SectionHeading>

      <ol className="mt-5 flex">
        {steps.map((step, index) => {
          const isLatest = index === steps.length - 1
          return (
            // Earlier steps share the space (flex-1); the latest one is a fixed 96px
            <li key={step.title} className={isLatest ? 'w-24 shrink-0' : 'min-w-0 flex-1'}>
              <div aria-hidden="true" className="flex items-center">
                {isLatest ? (
                  <span className="size-3.5 rounded-full bg-accent-500 ring-4 ring-accent-500/20" />
                ) : (
                  <>
                    <span className="size-3.5 shrink-0 rounded-full border-2 border-accent-500 bg-white dark:bg-slate-900" />
                    <span className="h-0.5 flex-1 bg-accent-500/40" />
                  </>
                )}
              </div>
              <p className="mt-2.5 font-semibold text-slate-900 dark:text-white">{step.title}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{step.date}</p>
            </li>
          )
        })}
      </ol>

      {job.progressionSummary && (
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{job.progressionSummary}</p>
      )}
    </section>
  )
}
