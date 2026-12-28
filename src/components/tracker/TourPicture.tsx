import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TourStep } from '../../lib/tour'
import IslandStill from '../island/IslandStill'
import { recordBadge } from './trackerStyles'

// The picture at the top of each tour card. The welcome has the island itself, with Pip. The others are small
// drawings: a few rows that look like the real screen, not a
// screenshot, so they stay readable at this size and follow the theme. They're pictures, so screen
// readers skip them; the card's title and text say the same thing in words.
export default function TourPicture({ step }: { step: Exclude<TourStep, 'question'> }) {
  if (step === 'welcome') return <Welcome />
  return (
    <div
      aria-hidden="true"
      className="flex h-46 flex-col justify-center gap-2 overflow-hidden rounded-[20px] border border-accent-200 bg-accent-50 p-3.5 dark:border-accent-400/25 dark:bg-accent-400/10"
    >
      {step === 'gym' && <GymPicture />}
      {step === 'boulder' && <BoulderPicture />}
      {step === 'when' && <WhenPicture />}
      {step === 'progress' && <ProgressPicture />}
      {step === 'share' && <SharePicture />}
      {step === 'settings' && <SettingsPicture />}
    </div>
  )
}

// Pip at home on the small island, saying hello
function Welcome() {
  const { t } = useTranslation()
  return (
    <IslandStill close className="h-46 rounded-[20px] border border-accent-200 bg-accent-50 dark:border-accent-400/25 dark:bg-accent-400/10">
      <span className="island-chip absolute top-[14%] left-[max(50%-1.25rem,9rem)] -translate-x-full whitespace-nowrap rounded-2xl rounded-br-sm px-3 py-2 text-[13px] leading-snug font-bold">
        {t('tracker.tour.pic.hello')}
      </span>
    </IslandStill>
  )
}

// A white box on the green background, like a tile on the real screen
const box = 'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
const label = 'text-[11px] font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400'
const filled = 'bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950'

function Tick() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

// Live gym logging: a done set, the set you're on, and one still to come
function GymPicture() {
  const { t } = useTranslation()
  const set = (n: number) => t('tracker.tour.pic.set', { set: n, kg: 60, reps: 8 })
  return (
    <>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-900 dark:text-white">{t('tracker.tour.pic.exercise')}</span>
        <span className={label}>{t('tracker.tour.pic.setOf', { set: 2, total: 4 })}</span>
      </div>
      <div className={`${box} flex items-center gap-2 px-2.5 py-1.5 text-[13px] text-slate-500 dark:text-slate-400`}>
        <span className={`flex size-5 items-center justify-center rounded-full ${filled}`}>
          <Tick />
        </span>
        {set(1)}
      </div>
      <div className="flex items-center gap-2 rounded-xl border-2 border-accent-700 bg-white px-2.5 py-2 text-[13px] font-semibold text-slate-900 dark:border-accent-400 dark:bg-slate-900 dark:text-white">
        <span className="flex-1">{set(2)}</span>
        <span className={`rounded-lg px-2.5 py-0.5 text-xs ${filled}`}>{t('tracker.tour.pic.done')}</span>
      </div>
      <div className="rounded-xl border border-dashed border-slate-300 px-2.5 py-1.5 text-[13px] text-slate-400 dark:border-slate-700 dark:text-slate-500">
        {set(3)}
      </div>
    </>
  )
}

// Bouldering: a grade picked, the two quick buttons, and hold colours
function BoulderPicture() {
  const { t } = useTranslation()
  return (
    <>
      <span className={label}>{t('tracker.bouldering.grade')}</span>
      <div className="flex gap-1.5">
        {['V2', 'V3', 'V4', 'V5'].map((grade) => (
          <span key={grade} className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold ${grade === 'V4' ? filled : `${box} text-slate-900 dark:text-white`}`}>
            {grade}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <span className={`rounded-xl py-2 text-center text-[13px] font-semibold ${filled}`}>{t('tracker.bouldering.flashButton', { grade: 'V4' })}</span>
        <span className="rounded-xl border border-accent-200 bg-white py-2 text-center text-[13px] font-semibold text-accent-800 dark:border-accent-400/30 dark:bg-slate-900 dark:text-accent-300">
          {t('tracker.bouldering.sentButton', { grade: 'V4' })}
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        {t('tracker.bouldering.holdColour')}
        <span className="size-3.5 rounded-full bg-pink-500" />
        <span className="size-3.5 rounded-full bg-blue-500" />
        <span className="size-3.5 rounded-full bg-yellow-400" />
      </div>
    </>
  )
}

// The start sheet's two ways in: Now (live) and Done earlier
function WhenPicture() {
  const { t } = useTranslation()
  return (
    <>
      <span className={label}>{t('tracker.start.when')}</span>
      <div className="flex gap-2">
        <WhenTile title={t('tracker.start.now')} line={t('tracker.tour.pic.logAsYouTrain')} chosen>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${filled}`}>{t('tracker.tour.pic.live', { time: '12:40' })}</span>
        </WhenTile>
        <WhenTile title={t('tracker.start.earlier')} line={t('tracker.tour.pic.pickTheDay')}>
          <span className="rounded-full border border-accent-200 px-2 py-0.5 text-[11px] font-bold text-accent-800 dark:border-accent-400/30 dark:text-accent-300">
            {t('tracker.tour.pic.yesterday', { time: '6:30 PM' })}
          </span>
        </WhenTile>
      </div>
    </>
  )
}

function WhenTile({ title, line, chosen = false, children }: { title: string; line: string; chosen?: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col items-start gap-1 rounded-xl bg-white p-2.5 dark:bg-slate-900 ${
        chosen ? 'border-2 border-accent-700 dark:border-accent-400' : 'border border-slate-200 dark:border-slate-800'
      }`}
    >
      <span className="text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
      <span className="text-xs leading-snug text-slate-500 dark:text-slate-400">{line}</span>
      <span className="mt-1">{children}</span>
    </div>
  )
}

// Home's numbers: this week, the streak, a record, and a weight line heading down
function ProgressPicture() {
  const { t } = useTranslation()
  const number = 'font-display text-xl font-semibold text-slate-900 dark:text-white'
  const unit = 'text-xs font-medium text-slate-500 dark:text-slate-400'
  return (
    <>
      <div className="flex gap-1.5">
        <div className={`${box} flex-1 px-2.5 py-2`}>
          <div className={label}>{t('tracker.dashboard.thisWeek')}</div>
          <div className={number}>
            2 <span className={unit}>{t('tracker.tour.pic.ofTarget', { total: 3 })}</span>
          </div>
        </div>
        <div className={`${box} flex-1 px-2.5 py-2`}>
          <div className={label}>{t('tracker.dashboard.streak')}</div>
          <div className={number}>
            4 <span className={unit}>{t('tracker.tour.pic.weeks')}</span>
          </div>
        </div>
      </div>
      <div className={`${box} flex items-center gap-2 px-2.5 py-1.5 text-[13px] text-slate-900 dark:text-white`}>
        <span className="flex-1">{t('tracker.tour.pic.prRow', { kg: 80, reps: 5 })}</span>
        <span className={recordBadge}>PR</span>
      </div>
      <svg width="100%" height="28" viewBox="0 0 300 28" preserveAspectRatio="none" fill="none" className="text-accent-700 dark:text-accent-400">
        <path d="M2 8 40 10 80 9 120 14 160 13 200 18 240 19 298 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </>
  )
}

// Who sees a session, and a Community card with kudos
function SharePicture() {
  const { t } = useTranslation()
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <span className={`rounded-full px-2.5 py-1.5 text-xs font-semibold ${filled}`}>{t('tracker.visibility.private')}</span>
        <span className={`${box} rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white`}>{t('tracker.visibility.community')}</span>
        <span className={`${box} rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white`}>{t('tracker.visibility.public')}</span>
      </div>
      <div className={`${box} flex items-center gap-2.5 px-2.5 py-2`}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-800 dark:bg-sky-400/15 dark:text-sky-300">M</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">{t('tracker.tour.pic.feedTitle', { name: 'Mei' })}</div>
          <div className="truncate text-xs text-slate-500 dark:text-slate-400">{t('tracker.tour.pic.feedLine')}</div>
        </div>
        <span className="shrink-0 rounded-lg border border-accent-200 px-2 py-1 text-xs font-semibold text-accent-800 dark:border-accent-400/30 dark:text-accent-300">
          {t('tracker.tour.pic.kudos', { n: 4 })}
        </span>
      </div>
    </>
  )
}

// A few rows of Settings, with what they're set to
function SettingsPicture() {
  const { t } = useTranslation()
  const rows: [string, string][] = [
    [t('tracker.tour.pic.weeklyTarget'), t('tracker.tour.pic.perWeek', { n: 3 })],
    [t('tracker.tour.pic.restTimer'), t('tracker.tour.pic.minutes', { n: 2 })],
    [t('tracker.tour.pic.newSessions'), t('tracker.visibility.private')],
    [t('tracker.tour.pic.pictureNamePage'), t('tracker.tour.pic.sharing')],
  ]
  return (
    <>
      {rows.map(([name, value]) => (
        <div key={name} className={`${box} flex items-center gap-2 px-2.5 py-1.5 text-[13px] text-slate-900 dark:text-white`}>
          {name}
          <span className="ml-auto text-xs font-semibold text-accent-800 dark:text-accent-300">{value}</span>
        </div>
      ))}
    </>
  )
}
