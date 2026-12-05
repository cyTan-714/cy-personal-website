import { useTranslation } from 'react-i18next'
import { gradeLabel, type GradeSystemInfo } from '../../lib/tracker'
import DashTile from '../dashboard/DashTile'

type Props = {
  info: GradeSystemInfo // the place's grade system, with its estimates
}

// A row of dots, one per dot in the grade, like the dots on BUMP's start tags: a circle drawn in a 7px
// square, repeated across the row (12 dots make 84px)
function Dots({ count }: { count: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-[7px] bg-[radial-gradient(circle_at_3.5px_3.5px,currentColor_2.4px,transparent_2.9px)] bg-[length:7px_7px] bg-repeat-x align-middle text-slate-400 dark:text-slate-500"
      style={{ width: count * 7 }}
    />
  )
}

// The place's grades, easiest first, with rough V-scale and Font grades and where they come from. Only
// BUMP's dots have estimates (from GET /api/grading), so the page shows this only for their places.
export default function GradesTile({ info }: Props) {
  const { t } = useTranslation()
  const dots = info.system === 'bumpDots'

  return (
    <DashTile title={t('placePage.gradesHere')}>
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">{t('placePage.gradesCaption', { system: t(`tracker.grading.${info.system}`) })}</caption>
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <th scope="col" className="pr-1.5 pb-2 font-medium">
              {t('placePage.grade')}
            </th>
            <th scope="col" className="px-1.5 pb-2 font-medium">
              <span aria-hidden="true">{t('placePage.approxV')}</span>
              <span className="sr-only">{t('placePage.approxVLong')}</span>
            </th>
            <th scope="col" className="pb-2 pl-1.5 font-medium">
              <span aria-hidden="true">{t('placePage.approxFont')}</span>
              <span className="sr-only">{t('placePage.approxFontLong')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {info.grades.map((grade) => (
            <tr key={grade.grade} className="border-b border-slate-100 last:border-b-0 dark:border-slate-800">
              <th scope="row" className="py-1.5 pr-1.5 text-left font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                <span aria-hidden="true" className="inline-block min-w-6">
                  {grade.grade}
                </span>
                {dots && grade.grade !== 'Alien' && <Dots count={Number(grade.grade)} />}
                <span className="sr-only">{gradeLabel(t, info.system, grade.grade)}</span>
              </th>
              <td className="px-1.5 py-1.5 whitespace-nowrap">{grade.approxV}</td>
              <td className="py-1.5 pl-1.5 whitespace-nowrap">{grade.approxFont}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        {t('placePage.estimatesNote', { source: info.estimatesSource })}
      </p>
      {info.estimatesUrl && (
        <a
          href={info.estimatesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent-700 hover:underline dark:text-accent-400"
        >
          {t('placePage.estimatesLink', { source: info.estimatesSource })}
          <span className="sr-only"> {t('tracker.places.newTab')}</span>
        </a>
      )}
    </DashTile>
  )
}
