import { useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { AVATAR_ICONS } from '../../lib/avatars'
import { tourSteps, type Training } from '../../lib/tour'
import Dialog from '../Dialog'
import TourPicture from './TourPicture'
import { accentLink } from './trackerStyles'

// Where a swipe started (and when, to tell a quick flick), the card's width, and whether the move has
// turned out sideways enough to be a swipe rather than a tap or a scroll
type Swipe = { x: number; y: number; time: number; width: number; ours: boolean }

// How long a card takes to slide off, or spring back
const AWAY_MS = 180

function prefersLessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

type Props = {
  setUp: boolean // the first-time setup is saved already, so the last card needn't offer it
  onClose: () => void // any way out: Skip, Esc, Start tracking or Set up my week
}

// The first-time tour on Home: Pip welcomes you to your island, asks what you train, and then there's a card for
// each thing the tracker does, ending on "Set up my week". A sheet from the bottom on phones and a window in the middle from sm up (Dialog
// does both, and Esc). The steps are in lib/tour; the cards among them are the ones for your answer. On a phone you
// can also swipe: the card follows your finger, slides away when you let go far or fast enough, and
// springs back when you don't.
export default function TrackerTour({ setUp, onClose }: Props) {
  const { t } = useTranslation()
  const [training, setTraining] = useState<Training | null>(null)
  const [step, setStep] = useState(0)
  // Which way the last move went, so a card slides in from the right going on and from the left going back
  const [direction, setDirection] = useState<'next' | 'back'>('next')
  // The swipe under way: where and when it started, and whether it's sideways enough to be ours yet.
  // A ref, not state: it changes nothing on screen by itself.
  const swipe = useRef<Swipe | null>(null)
  // How far the card is pulled sideways, in px, and how it moves when your finger isn't moving it:
  // 'none' follows the finger exactly, 'back' springs home, 'away' slides off before the next card
  const [offset, setOffset] = useState(0)
  const [glide, setGlide] = useState<'none' | 'back' | 'away'>('none')
  const steps = tourSteps(training)
  const now = steps[step]
  const asking = now === 'question'
  const card = now === 'welcome' || now === 'question' ? null : now
  const last = step === steps.length - 1
  const canGoOn = !last && (!asking || training !== null)
  const canGoBack = step > 0

  function goTo(next: number) {
    setDirection(next > step ? 'next' : 'back')
    setStep(next)
    setOffset(0)
    setGlide('none')
  }

  // Answering moves straight on to the first card; Back returns to the question with the answer still chosen
  function choose(answer: Training) {
    setTraining(answer)
    goTo(step + 1)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (glide === 'away') return // the card is already leaving
    swipe.current = { x: event.clientX, y: event.clientY, time: event.timeStamp, width: event.currentTarget.offsetWidth, ours: false }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const s = swipe.current
    if (!s) return
    const dx = event.clientX - s.x
    if (!s.ours) {
      // Wait for 10px before deciding, so a tap on an answer stays a tap. Mostly up and down is a
      // scroll: let the browser have it.
      if (Math.abs(dx) < 10) return
      if (Math.abs(dx) < Math.abs(event.clientY - s.y) * 1.5) {
        swipe.current = null
        return
      }
      // From here the card keeps getting the moves even if your finger leaves it
      s.ours = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    // With less motion asked for, the card stays still and simply changes when you let go
    if (prefersLessMotion()) return
    // Pulling where there's no card to go to (before the welcome, past the last card) gives way
    // only a little, like a rubber band
    const free = dx < 0 ? canGoOn : canGoBack
    setGlide('none')
    setOffset(free ? dx : dx * 0.25)
  }

  // Let go: far enough (a third of the card, or 60px) or a quick flick goes to the next or previous
  // card; anything less springs back. Swiping never closes the tour.
  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = event.clientX - s.x
    // A flick so quick that the browser sent no move in between still counts, if it went sideways
    if (!s.ours && (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(event.clientY - s.y) * 1.5)) return
    const flick = Math.abs(dx) > 25 && Math.abs(dx) / Math.max(event.timeStamp - s.time, 1) > 0.5
    const far = Math.abs(dx) > Math.min(60, s.width / 3) || flick
    const next = far && dx < 0 && canGoOn ? step + 1 : far && dx > 0 && canGoBack ? step - 1 : null
    if (next === null) {
      setGlide('back')
      setOffset(0)
      return
    }
    if (prefersLessMotion()) {
      goTo(next)
      return
    }
    // Slide the card off the side it was swiped to, then bring in the next one from the other side
    setGlide('away')
    setOffset(dx < 0 ? -s.width : s.width)
    window.setTimeout(() => goTo(next), AWAY_MS)
  }

  function handlePointerCancel() {
    swipe.current = null
    setGlide('back')
    setOffset(0)
  }

  const title = t(`tracker.tour.${now}.title`)
  const text = now === 'when' && training !== 'boulder' ? t('tracker.tour.when.textGym') : t(`tracker.tour.${now}.text`)

  return (
    <Dialog sheet bare rise title={t('tracker.tour.title')} onClose={onClose}>
      <div className="relative pt-1 pb-2">
        {!last && (
          <button
            type="button"
            onClick={onClose}
            className="absolute -top-2 -right-2 inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {t('tracker.tour.skip')}
          </button>
        )}
        <p className="min-h-5 pr-16 text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
          {card ? t('tracker.tour.eyebrowCard', { step: step - 1, total: steps.length - 2 }) : t('tracker.tour.eyebrowQuestion')}
        </p>

        {/* Cuts off a card pulled sideways at the window's edges, without adding a sideways scrollbar */}
        <div className="-mx-5 overflow-x-clip px-5">
          {/* key: a new card is a new element, so it slides in again each time. touch-pan-y: the browser
              keeps up-and-down scrolling and leaves sideways moves to the swipe. */}
          <div
            key={now}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            // translate (not transform), so it never fights the slide-in animation, which uses transform
            style={{
              translate: offset ? `${offset}px 0` : undefined,
              opacity: glide === 'away' ? 0 : offset ? 1 - Math.min(Math.abs(offset) / 600, 0.4) : undefined,
              transition: glide === 'none' ? undefined : `translate ${AWAY_MS}ms ease-out, opacity ${AWAY_MS}ms ease-out`,
            }}
            className={`mt-3 touch-pan-y select-none ${direction === 'next' ? 'motion-safe:tour-in' : 'motion-safe:tour-back'}`}
          >
            {!asking ? (
              <TourPicture step={now} />
            ) : (
              <div role="group" aria-labelledby="tour-title" className="flex h-46 flex-col justify-center gap-2">
                <Choice icon="dumbbell" label={t('tracker.tour.question.gym')} chosen={training === 'gym'} onClick={() => choose('gym')} />
                <Choice icon="mountain" label={t('tracker.tour.question.boulder')} chosen={training === 'boulder'} onClick={() => choose('boulder')} />
                <Choice icon="both" label={t('tracker.tour.question.both')} chosen={training === 'both'} onClick={() => choose('both')} />
              </div>
            )}
            {/* aria-live: moving on reads out the new card's title and text */}
            <div aria-live="polite" className="mt-4 min-h-32">
              <h2 id="tour-title" className="text-[22px] leading-tight font-semibold tracking-tight text-slate-900 dark:text-white">
                {title}
              </h2>
              <p className="mt-1.5 text-[15px] leading-normal text-slate-600 dark:text-slate-400">{text}</p>
              {card === 'settings' && (
                <Link to="/dashboard/settings" onClick={onClose} className={`${accentLink} gap-1.5 text-[15px]`}>
                  {t('tracker.tour.openSettings')}
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </Link>
              )}
            </div>
          </div>
        </div>

        {last && !setUp && (
          <Link
            to="/dashboard/setup"
            onClick={onClose}
            className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-2xl accent-fill bg-accent-700 px-5 text-[15px] font-semibold text-white transition hover:bg-accent-800 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300"
          >
            {t('tracker.tour.setUp')}
            <span className="font-medium opacity-85">· {t('tracker.tour.setUpTime')}</span>
          </Link>
        )}

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => goTo(step - 1)}
            className={`inline-flex min-h-11 items-center rounded-xl px-3 text-[15px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white ${step === 0 ? 'invisible' : ''}`}
          >
            {t('tracker.tour.back')}
          </button>
          <div aria-hidden="true" className="flex flex-1 justify-center gap-1.5 max-[22rem]:gap-0.5">
            {steps.map((dot, index) => (
              <span
                key={dot}
                className={`h-2 rounded-full transition-all ${index === step ? 'w-5.5 bg-accent-700 dark:bg-accent-400' : 'w-2 bg-slate-300 dark:bg-slate-600'}`}
              />
            ))}
          </div>
          {/* One button for Next and Start tracking, so keyboard focus stays on it at the last card */}
          <button
            type="button"
            onClick={last ? onClose : () => goTo(step + 1)}
            className={`inline-flex min-h-12 items-center rounded-2xl px-5 text-[15px] font-semibold transition ${
              last && !setUp
                ? 'border border-accent-200 text-accent-800 hover:bg-accent-50 dark:border-accent-400/30 dark:text-accent-300 dark:hover:bg-accent-400/10'
                : 'accent-fill bg-accent-700 text-white hover:bg-accent-800 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300'
            } ${asking && !training ? 'invisible' : ''}`}
            // On the question, Next only shows once there's an answer (after coming Back to it)
          >
            {last ? t('tracker.tour.start') : t('tracker.tour.next')}
          </button>
        </div>
      </div>
    </Dialog>
  )
}

type ChoiceProps = {
  icon: 'dumbbell' | 'mountain' | 'both'
  label: string
  chosen: boolean
  onClick: () => void
}

// One answer to "What do you train?": a big row with the same icons as the avatars
function Choice({ icon, label, chosen, onClick }: ChoiceProps) {
  const path = icon === 'both' ? 'M12 5v14M5 12h14' : AVATAR_ICONS.find((item) => item.id === icon)?.path
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onClick}
      className={`flex min-h-13 items-center gap-3 rounded-2xl px-3.5 text-left text-base font-semibold text-slate-900 transition dark:text-white ${
        chosen
          ? 'border-2 border-accent-700 bg-accent-50 dark:border-accent-400 dark:bg-accent-400/10'
          : 'border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800'
      }`}
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent-700 dark:text-accent-400">
        <path d={path} />
      </svg>
      {label}
    </button>
  )
}
