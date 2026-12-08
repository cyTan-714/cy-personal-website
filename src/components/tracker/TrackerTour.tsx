import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { AVATAR_ICONS } from '../../lib/avatars'
import { tourCards, type Training } from '../../lib/tour'
import Dialog from '../Dialog'
import TourPicture from './TourPicture'
import { accentLink } from './trackerStyles'

type Props = {
  setUp: boolean // the first-time setup is saved already, so the last card needn't offer it
  onClose: () => void // any way out: Skip, Esc, Start tracking or Set up my week
}

// The first-time tour on Home: what do you train, then a card for each thing the tracker does, ending on
// "Set up my week". A sheet from the bottom on phones and a window in the middle from sm up (Dialog
// does both, and Esc). Step 0 is the question; steps 1 on are the cards for your answer.
export default function TrackerTour({ setUp, onClose }: Props) {
  const { t } = useTranslation()
  const [training, setTraining] = useState<Training | null>(null)
  const [step, setStep] = useState(0)
  const cards = tourCards(training)
  const card = step > 0 ? cards[step - 1] : null
  const last = step === cards.length

  // Answering moves straight on to the first card; Back returns here with the answer still chosen
  function choose(answer: Training) {
    setTraining(answer)
    setStep(1)
  }

  const title = card ? t(`tracker.tour.${card}.title`) : t('tracker.tour.question.title')
  const text =
    card === 'when' && training !== 'boulder'
      ? t('tracker.tour.when.textGym')
      : card
        ? t(`tracker.tour.${card}.text`)
        : t('tracker.tour.question.text')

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
          {card ? t('tracker.tour.eyebrowCard', { step, total: cards.length }) : t('tracker.tour.eyebrowQuestion')}
        </p>

        {/* key: a new card is a new element, so it slides in again each time */}
        <div key={card ?? 'question'} className="mt-3 motion-safe:tour-in">
          {card ? (
            <TourPicture card={card} />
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

        {last && !setUp && (
          <Link
            to="/dashboard/setup"
            onClick={onClose}
            className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-accent-700 px-5 text-[15px] font-semibold text-white transition hover:bg-accent-800 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300"
          >
            {t('tracker.tour.setUp')}
            <span className="font-medium opacity-85">· {t('tracker.tour.setUpTime')}</span>
          </Link>
        )}

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className={`inline-flex min-h-11 items-center rounded-xl px-3 text-[15px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white ${step === 0 ? 'invisible' : ''}`}
          >
            {t('tracker.tour.back')}
          </button>
          <div aria-hidden="true" className="flex flex-1 justify-center gap-1.5">
            {[null, ...cards].map((dot, index) => (
              <span
                key={dot ?? 'question'}
                className={`h-2 rounded-full transition-all ${index === step ? 'w-5.5 bg-accent-700 dark:bg-accent-400' : 'w-2 bg-slate-300 dark:bg-slate-600'}`}
              />
            ))}
          </div>
          {/* One button for Next and Start tracking, so keyboard focus stays on it at the last card */}
          <button
            type="button"
            onClick={last ? onClose : () => setStep(step + 1)}
            className={`inline-flex min-h-12 items-center rounded-2xl px-5 text-[15px] font-semibold transition ${
              last && !setUp
                ? 'border border-accent-200 text-accent-800 hover:bg-accent-50 dark:border-accent-400/30 dark:text-accent-300 dark:hover:bg-accent-400/10'
                : 'bg-accent-700 text-white hover:bg-accent-800 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300'
            } ${step === 0 && !training ? 'invisible' : ''}`}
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
