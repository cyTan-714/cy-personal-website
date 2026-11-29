import type { SkillGroup } from '../content/types'
import TagList from './TagList'
import { labelRow } from './layoutStyles'

type Props = {
  groups: SkillGroup[]
}

// A description list: each group name (dt) next to its skills (dd).
// On phones they stack; from 640px wide the name gets its own column.
// Used on the About and Resume pages.
export default function SkillGroups({ groups }: Props) {
  return (
    <dl className="space-y-4">
      {groups.map((group) => (
        <div key={group.label} className={labelRow}>
          <dt className="text-sm font-medium text-slate-900 dark:text-white">{group.label}</dt>
          <dd>
            <TagList items={group.items} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
