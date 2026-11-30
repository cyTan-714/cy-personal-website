import { useTranslation } from 'react-i18next'
import { useContent } from '../../content'
import SectionHeading from '../SectionHeading'
import TagList from '../TagList'
import { tile } from '../layoutStyles'

type Props = {
  className?: string
}

// One row: label on the left and tags on the right once the tile is at least
// 28rem (448px) wide (@md:), label above the tags when the tile is narrower
const row = 'grid items-baseline gap-2 @md:grid-cols-[8rem_1fr] @md:gap-4'

// The main technologies, short version. The full lists are on the About and Resume pages.
export default function StackTile({ className = '' }: Props) {
  const { t } = useTranslation()
  const { profile } = useContent()
  const { shortlist } = profile.skills

  // @container turns this tile into a "container": the @md: classes inside it
  // check the tile's own width instead of the screen's
  return (
    <section className={`@container ${tile} p-6 ${className}`}>
      <SectionHeading>{t('home.stack')}</SectionHeading>
      <dl className="mt-4 space-y-3.5">
        <div className={row}>
          <dt className="text-sm font-medium text-slate-900 dark:text-white">{t('home.inProduction')}</dt>
          <dd>
            <TagList items={shortlist.production} />
          </dd>
        </div>
        <div className={row}>
          <dt className="text-sm font-medium text-slate-900 dark:text-white">{t('home.buildingWith')}</dt>
          <dd>
            <TagList items={shortlist.building} variant="highlight" />
          </dd>
        </div>
      </dl>
    </section>
  )
}
