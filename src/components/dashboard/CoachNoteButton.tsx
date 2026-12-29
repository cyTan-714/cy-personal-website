import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../lib/api'
import { coachNoteSeen, coachOfferSeen, getCoachNote, markCoachNoteSeen, markCoachOfferSeen, rewriteCoachNote, saveCoachNote, type CoachNote } from '../../lib/coachNote'
import { htmlLang } from '../../lib/language'
import { formatDate } from '../../lib/tracker'
import { accentButton, secondaryButton } from '../buttonStyles'
import Dialog from '../Dialog'

type Props = {
  owner: boolean // the site's owner gets "Write it again"
  hold: boolean // something else is open over Home (the first-time tour): don't pop up now
}

// The four-pointed sparkle that marks what the AI wrote. Decoration: the words say it.
function Sparkle({ size = 16 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
      <path d="M12 2.5c.4 3.9 1.6 6.4 3.4 8 1.7 1.5 3.9 2.2 6.1 2.5-2.2.3-4.4 1-6.1 2.5-1.8 1.6-3 4.1-3.4 8-.4-3.9-1.6-6.4-3.4-8-1.7-1.5-3.9-2.2-6.1-2.5 2.2-.3 4.4-1 6.1-2.5 1.8-1.6 3-4.1 3.4-8Z" />
      <path d="M19 2c.15 1.3.6 2.1 1.2 2.6.6.5 1.3.75 2.05.85-.75.1-1.45.35-2.05.85-.6.5-1.05 1.3-1.2 2.6-.15-1.3-.6-2.1-1.2-2.6-.6-.5-1.3-.75-2.05-.85.75-.1 1.45-.35 2.05-.85.6-.5 1.05-1.3 1.2-2.6Z" opacity=".55" />
    </svg>
  )
}

const hasNote = (coach: CoachNote | null) => coach?.status === 'ready' || coach?.status === 'restWeek'

// The weekly coach's note (Part 110): a sparkle button beside the accent colour button in Home's
// greeting, and the pop-up it opens. It loads on its own, after the rest of Home, because the first
// visit of a week waits a few seconds while the AI writes the note. The first time this browser sees a
// week's note, it pops up by itself; after that the sparkle opens it again. A member who hasn't chosen
// yet gets the offer as a pop-up once instead (Turn on or Not now), and no sparkle until it's on.
// Switching the site's language asks for the note again in that language (Part 156); until it's there,
// the sparkle still opens the old one.
// Nothing shows when it's off, failed or the API is older.
export default function CoachNoteButton({ owner, hold }: Props) {
  const { t, i18n } = useTranslation()
  const [coach, setCoach] = useState<CoachNote | null>(null)
  const [open, setOpen] = useState(false)
  // 'writing' while the note is being written after Turn on, or again for the owner
  const [busy, setBusy] = useState<'idle' | 'saving' | 'writing'>('idle')
  const [error, setError] = useState<string | null>(null)
  const language = i18n.language

  useEffect(() => {
    let cancelled = false
    getCoachNote(language)
      .then((answer) => {
        if (cancelled) return
        setCoach(answer)
        // Pops up by itself once: the offer once per browser, each week's note once per browser. Not
        // over the tour, so it waits until the next visit then.
        const fresh = answer.status === 'notAsked' ? !coachOfferSeen() : hasNote(answer) && !coachNoteSeen(answer.weekStart)
        if (fresh && !hold) setOpen(true)
      })
      // No note is fine: Home works without it
      .catch(() => {})
    return () => {
      cancelled = true
    }
    // On the first load and when the language is switched: hold only decides whether an answer may pop up
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language])

  function close() {
    if (coach?.status === 'notAsked') markCoachOfferSeen()
    else if (coach && hasNote(coach)) markCoachNoteSeen(coach.weekStart)
    setOpen(false)
    setError(null)
  }

  async function choose(on: boolean) {
    setBusy(on ? 'writing' : 'saving')
    setError(null)
    try {
      await saveCoachNote(on)
      markCoachOfferSeen()
      if (!on) {
        setCoach(null)
        setOpen(false)
        return
      }
      // Turned on: ask for the note straight away, so it takes the offer's place in the pop-up
      const answer = await getCoachNote(language)
      setCoach(answer)
      if (!hasNote(answer)) setOpen(false)
    } catch {
      setError(t('tracker.coach.couldntSave'))
    } finally {
      setBusy('idle')
    }
  }

  async function rewrite() {
    setBusy('writing')
    setError(null)
    try {
      setCoach(await rewriteCoachNote(language))
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : t('tracker.coach.couldntSave'))
    } finally {
      setBusy('idle')
    }
  }

  if (!coach) return null

  const errorLine = error && (
    <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
      {error}
    </p>
  )

  if (coach.status === 'notAsked') {
    if (!open) return null
    return (
      <Dialog
        sheet
        rise
        title={t('tracker.coach.offerTitle')}
        onClose={close}
        footer={
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => choose(false)} disabled={busy !== 'idle'} className={`${secondaryButton} disabled:opacity-50`}>
              {t('tracker.coach.notNow')}
            </button>
            <button type="button" onClick={() => choose(true)} disabled={busy !== 'idle'} className={accentButton}>
              {busy === 'writing' ? t('tracker.coach.writing') : t('tracker.coach.turnOn')}
            </button>
          </div>
        }
      >
        <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-accent-100 text-accent-700 dark:bg-accent-400/15 dark:text-accent-400">
          <Sparkle size={26} />
        </span>
        <p className="leading-relaxed">{t('tracker.coach.offerBody')}</p>
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('tracker.coach.later')}</p>
        {errorLine}
      </Dialog>
    )
  }

  if (!hasNote(coach)) return null

  const range = `${formatDate(coach.weekStart, { day: 'numeric', month: 'short' })} – ${formatDate(coach.weekEnd, { day: 'numeric', month: 'short' })}`
  // A note that couldn't be translated stays in the language it was written in; lang lets the browser pick
  // the right font
  const noteLang = coach.language && coach.language !== language ? htmlLang(coach.language) : undefined
  const label = t('tracker.coach.open')

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={label}
        title={label}
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-accent-700 shadow-[0_2px_6px_rgb(15_23_42/0.15)] ring-1 ring-slate-200 transition hover:text-accent-800 dark:bg-slate-800 dark:text-accent-400 dark:ring-slate-700 dark:hover:text-accent-300"
      >
        <Sparkle size={20} />
      </button>
      {open && (
        <Dialog
          sheet
          rise
          closeOnBackdrop
          title={t('tracker.coach.title')}
          onClose={close}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-3">
              {owner && coach.status === 'ready' ? (
                <span className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={rewrite} disabled={busy !== 'idle' || coach.rewritesLeft === 0} className={`${secondaryButton} disabled:opacity-50`}>
                    {busy === 'writing' ? t('tracker.coach.writing') : t('tracker.coach.rewrite')}
                  </button>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{t('tracker.coach.rewritesLeft', { count: coach.rewritesLeft })}</span>
                </span>
              ) : (
                <span />
              )}
              <button type="button" onClick={close} className={accentButton}>
                {t('tracker.coach.gotIt')}
              </button>
            </div>
          }
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {coach.status === 'ready' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-2.5 py-1 font-semibold text-accent-800 dark:bg-accent-400/15 dark:text-accent-300">
                <Sparkle size={12} />
                {t('tracker.coach.ai')}
              </span>
            )}
            <span className="text-slate-500 dark:text-slate-400">{t('tracker.coach.lastWeek', { range })}</span>
          </div>
          {coach.status === 'restWeek' ? (
            <p className="mt-4 leading-relaxed text-slate-800 dark:text-slate-200">{t('tracker.coach.restWeek')}</p>
          ) : (
            <>
              <p lang={noteLang} aria-busy={busy === 'writing'} className={`mt-4 leading-relaxed text-slate-800 transition-opacity dark:text-slate-200 ${busy === 'writing' ? 'opacity-40' : ''}`}>
                {coach.note}
              </p>
              <div className="mt-4 rounded-2xl border-l-4 border-accent-500 bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">{t('tracker.coach.tryThis')}</p>
                <p lang={noteLang} className="mt-1 font-medium text-slate-900 dark:text-white">
                  {coach.tip}
                </p>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{t('tracker.coach.about')}</p>
            </>
          )}
          {errorLine}
        </Dialog>
      )}
    </>
  )
}
