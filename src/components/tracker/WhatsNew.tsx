import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { Update } from '../../content/types'
import { formatDate } from '../../lib/tracker'
import { updateIcon } from './updateIcons'
import { getUpdates, markNewsSeen } from '../../lib/whatsNew'
import { accentButton, secondaryButton } from '../buttonStyles'
import NeighboursStill from '../community/NeighboursStill'
import RoomStill from '../community/RoomStill'
import Dialog from '../Dialog'
import IslandStill from '../island/IslandStill'
import LineIcon from './LineIcon'

type Props = {
  onClose: () => void
  history?: boolean // opened from More: earlier updates are listed under the newest
}

// Only a colour string's text colours: the icons across the top sit on white squares, not tinted ones
const inkOf = (colour: string) =>
  colour
    .split(' ')
    .filter((name) => name.includes('text-'))
    .join(' ')

const month = (date: string) => formatDate(date, { month: 'long', year: 'numeric' })

function Points({ update }: { update: Update }) {
  return (
    <ul className="space-y-4">
      {update.points.map((point) => {
        const icon = updateIcon(point.icon)
        return (
          <li key={point.title} className="flex gap-3">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${icon.colour}`}>
              <LineIcon path={icon.path} size={22} />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-slate-900 dark:text-white">{point.title}</span>
              <span className="block text-sm leading-snug text-slate-600 dark:text-slate-400">{point.text}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

// The "What's new" pop-up. How it looks is fixed; what it says comes from src/content/<language>/whatsNew.ts,
// like a Blade component fed from a config array. Home opens it once per member for each new entry, and
// More opens it any time.
export default function WhatsNew({ onClose, history = false }: Props) {
  const { t, i18n } = useTranslation()
  const title = useRef<HTMLHeadingElement>(null)
  const [update, ...earlier] = getUpdates(i18n.language)

  // Start at the title rather than on the first button. Dialog opens itself in its own effect, which
  // runs before this one.
  useEffect(() => title.current?.focus(), [])

  if (!update) return null

  function close() {
    markNewsSeen()
    onClose()
  }

  return (
    <Dialog
      sheet
      rise
      bare
      closeOnBackdrop
      title={t('tracker.news.title')}
      onClose={close}
      footer={
        <>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={close} className={`${secondaryButton} min-h-12 justify-center`}>
              {t('tracker.news.gotIt')}
            </button>
            <Link to={update.button.to} onClick={close} className={`${accentButton} min-h-12 text-center`}>
              {update.button.label}
            </Link>
          </div>
          {!history && <p className="mt-2.5 text-center text-xs text-slate-500 dark:text-slate-400">{t('tracker.news.again')}</p>}
        </>
      }
    >
      <div className="-mx-5 -mt-4 bg-gradient-to-br from-accent-100 to-accent-50 px-5 pt-6 pb-5 text-center dark:from-accent-400/20 dark:to-accent-400/5">
        <p className="mx-auto inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-accent-700 shadow-sm dark:bg-slate-950 dark:text-accent-400">
          {t('tracker.news.eyebrow', { month: month(update.date) })}
        </p>
        {update.top === 'island' ? (
          <IslandStill className="mx-auto mt-2 aspect-4/3 w-full max-w-68" />
        ) : update.top === 'neighbours' ? (
          <NeighboursStill className="mx-auto mt-3 mb-4 aspect-5/3 w-full max-w-76" />
        ) : update.top === 'inside' ? (
          <RoomStill className="mx-auto mt-2 mb-4 w-full max-w-84" />
        ) : (
          <div aria-hidden="true" className="mt-5 mb-5 flex justify-center gap-2.5">
            {update.top.map((name, index) => {
              const icon = updateIcon(name)
              return (
                <span
                  key={name}
                  className={`flex size-13 items-center justify-center rounded-2xl bg-white shadow-md dark:bg-slate-950 ${inkOf(icon.colour)} ${
                    index % 2 === 1 ? '-translate-y-2' : 'translate-y-1'
                  }`}
                >
                  <LineIcon path={icon.path} size={28} />
                </span>
              )
            })}
          </div>
        )}
        <h2 ref={title} tabIndex={-1} className="font-display text-2xl leading-tight font-semibold text-slate-900 outline-none dark:text-white">
          {update.title}
        </h2>
        <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-300">{update.intro}</p>
      </div>
      <div className="mt-5 mb-1">
        <Points update={update} />
      </div>
      {history && earlier.length > 0 && (
        <section aria-labelledby="earlier-news" className="mt-6">
          <h3 id="earlier-news" className="mb-1 font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
            {t('tracker.news.earlier')}
          </h3>
          {earlier.map((old) => (
            <details key={old.date} className="group border-t border-slate-200 dark:border-slate-800">
              <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-slate-900 dark:text-white">{old.title}</span>
                  <span className="block text-[13px] text-slate-500 dark:text-slate-400">{month(old.date)}</span>
                </span>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400 transition group-open:rotate-180 dark:text-slate-500">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="pt-1 pb-4">
                <Points update={old} />
              </div>
            </details>
          ))}
        </section>
      )}
    </Dialog>
  )
}
