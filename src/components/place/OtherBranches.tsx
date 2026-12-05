import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { PlaceDetail } from '../../lib/tracker'
import DashTile from '../dashboard/DashTile'

type Props = {
  place: Pick<PlaceDetail, 'name' | 'otherBranches'>
}

// The place's other branches (the places with the same name), each a link to its own page
export default function OtherBranches({ place }: Props) {
  const { t } = useTranslation()

  return (
    <DashTile title={t('placePage.otherBranches', { name: place.name })}>
      <ul className="-my-2 divide-y divide-slate-100 dark:divide-slate-800">
        {place.otherBranches.map((branch) => (
          <li key={branch.id}>
            <Link to={`/places/${branch.slug}`} className="group flex min-h-14 items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-slate-900 group-hover:text-accent-700 dark:text-white dark:group-hover:text-accent-400">
                  {branch.branch ?? place.name}
                </span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">{branch.area}</span>
              </span>
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 text-slate-400 dark:text-slate-500"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </DashTile>
  )
}
