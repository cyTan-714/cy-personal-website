import { useTranslation } from 'react-i18next'
import type { Viewer } from '../../lib/publicTracker'

type Props = {
  viewer: Viewer | null // who the page was worked out for, once it has loaded
  asVisitor: boolean // a signed-in member asked to see the page the way visitors do
  onSwitch: (asVisitor: boolean) => void
}

const note = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-slate-100 px-4 py-3 text-sm dark:bg-slate-900/60'
const noteButton = 'inline-flex min-h-11 items-center font-medium text-accent-700 hover:underline dark:text-accent-400'

// Signed in, you see more than visitors do, so a public page says so and lets you check their view.
// While you're checking it, it says that instead, with the way back. Visitors see nothing here.
export default function ViewerNote({ viewer, asVisitor, onSwitch }: Props) {
  const { t } = useTranslation()

  if (asVisitor) {
    return (
      <div className={note}>
        <p>{t('publicTracker.visitorNote')}</p>
        <button type="button" onClick={() => onSwitch(false)} className={noteButton}>
          {t('publicTracker.seeAsMember')}
        </button>
      </div>
    )
  }
  if (viewer !== 'member') return null
  return (
    <div className={note}>
      <p>{t('publicTracker.memberNote')}</p>
      <button type="button" onClick={() => onSwitch(true)} className={noteButton}>
        {t('publicTracker.seeAsVisitor')}
      </button>
    </div>
  )
}
