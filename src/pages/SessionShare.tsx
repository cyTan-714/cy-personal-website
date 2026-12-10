import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/authContext'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import ShareIcon from '../components/tracker/ShareIcon'
import { usePageMeta } from '../hooks/usePageMeta'
import { ApiError } from '../lib/api'
import { CARD_HEIGHT, CARD_WIDTH, drawShareCard, loadShareFonts } from '../lib/drawShareCard'
import { cardSummary, describeShareCard, shareFileName, type ShareCard } from '../lib/shareCard'
import {
  daysBetween,
  formatDate,
  formatWeight,
  getRouteForOthers,
  getSession,
  getWeight,
  isOnFoot,
  localDay,
  type RoutePiece,
  type SessionDetail,
  type WeightOverview,
} from '../lib/tracker'

type Loaded = {
  session: SessionDetail
  weight: WeightOverview | null // null when your weigh-ins didn't load, so the card goes without
  route: RoutePiece[] | null // a run's or hike's route as others see it; null without one, or if it didn't load
}

// The picture made from the card as it is now, ready to share or save
type Made = {
  card: ShareCard
  photo: HTMLImageElement | null
  file: File
}

// This browser remembers whether you show your weight on the card, so you needn't switch it every time
const SHOW_WEIGHT_KEY = 'shareCard.showWeight'

function readShowWeight() {
  try {
    return localStorage.getItem(SHOW_WEIGHT_KEY) !== 'off'
  } catch {
    return true // storage blocked: the weight shows, and you can switch it off
  }
}

function rememberShowWeight(show: boolean) {
  try {
    localStorage.setItem(SHOW_WEIGHT_KEY, show ? 'on' : 'off')
  } catch {
    // Storage blocked: the choice lasts until you leave the page
  }
}

// Whether this browser can hand a picture to another app: the share sheet on a phone
function canShareFiles() {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'card.png', { type: 'image/png' })] })
  } catch {
    return false
  }
}

// A picture from your device, opened here in the browser. It's never uploaded anywhere.
function readPhoto(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Not a picture'))
    }
    image.src = url
  })
}

const rowTitle = 'font-medium text-slate-900 dark:text-white'
const rowHint = 'text-sm text-slate-500 dark:text-slate-400'

// A share card for one of your sessions: a picture for an Instagram Story, with your photo if you add
// one, your weight that day if you want it, the session's totals and records, and your name and link
// at the bottom. It's drawn on a <canvas> right here, so the photo never leaves your device.
export default function SessionShare() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { auth } = useAuth()
  const sessionId = Number(id)
  const validId = Number.isInteger(sessionId) && sessionId > 0
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [showWeight, setShowWeight] = useState(readShowWeight)
  const [made, setMade] = useState<Made | null>(null)
  const [shareError, setShareError] = useState<string | null>(null)
  const [canShare] = useState(canShareFiles)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  usePageMeta({ title: t('tracker.share.title') })

  // The session, then your weigh-ins back to its day, for your weight that day. If the weigh-ins
  // don't load, the card simply goes without your weight.
  useEffect(() => {
    if (!validId) return
    let cancelled = false
    getSession(sessionId)
      .then(async (session) => {
        // A couple of days to spare, in case your time zone and the API's Malaysian days differ
        const days = Math.min(730, Math.max(7, daysBetween(localDay(new Date(session.startedAt)), localDay(new Date())) + 3))
        // A run's or hike's route, cut the way everyone else gets it, at the same time
        const [weight, route] = await Promise.all([
          getWeight(days).catch(() => null),
          session.hasRoute && isOnFoot(session.type)
            ? getRouteForOthers(session.id)
                .then((answer) => answer.pieces)
                .catch(() => null)
            : Promise.resolve(null),
        ])
        if (!cancelled) setLoaded({ session, weight, route })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setNotFound(true)
        else setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, validId])

  const user = auth.status === 'signedIn' ? auth.user : null
  const session = loaded?.session ?? null
  const sessionDay = session ? localDay(new Date(session.startedAt)) : null
  const weighIn = loaded?.weight?.entries.find((entry) => entry.date === sessionDay) ?? null
  const goal = loaded?.weight?.goal ?? null
  const route = loaded?.route ?? null
  const host = window.location.host

  // What the card says. useMemo keeps the same card between renders until something on it changes,
  // so the picture below is only drawn again when it needs to be.
  const card = useMemo(
    () => (session && user ? describeShareCard(t, session, showWeight ? weighIn : null, goal, user, host, route) : null),
    [t, session, user, showWeight, weighIn, goal, host, route],
  )

  // Draws the card whenever it or the photo changes, then makes the picture file straight away.
  // Making it now rather than on the tap matters on iPhones: Safari only opens the share sheet
  // straight after a tap, with no waiting in between.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !card || !session) return
    let cancelled = false
    const name = shareFileName(session)
    loadShareFonts().then(() => {
      if (cancelled) return
      drawShareCard(canvas, card, photo)
      canvas.toBlob((blob) => {
        if (!cancelled && blob) setMade({ card, photo, file: new File([blob], name, { type: 'image/png' }) })
      }, 'image/png')
    })
    return () => {
      cancelled = true
    }
  }, [card, photo, session])

  // The picture, once it matches what's on the card
  const file = made && made.card === card && made.photo === photo ? made.file : null

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0]
    // Cleared, so choosing the same photo again still counts as a change
    event.target.value = ''
    if (!chosen) return
    setPhotoError(null)
    try {
      setPhoto(await readPhoto(chosen))
    } catch {
      setPhotoError(t('tracker.share.photoError'))
    }
  }

  function switchWeight() {
    setShowWeight(!showWeight)
    rememberShowWeight(!showWeight)
  }

  // Opens the share sheet with the picture, so you can pick Instagram (or any app)
  async function share(picture: File) {
    setShareError(null)
    try {
      await navigator.share({ files: [picture] })
    } catch (err) {
      // Closing the share sheet without picking an app isn't an error
      if (err instanceof DOMException && err.name === 'AbortError') return
      setShareError(err instanceof Error ? err.message : String(err))
    }
  }

  // Downloads the picture, through a link that's clicked and thrown away
  function save(picture: File) {
    const url = URL.createObjectURL(picture)
    const link = document.createElement('a')
    link.href = url
    link.download = picture.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const back = <BackLink to={`/dashboard/sessions/${id}`}>{t('tracker.share.back')}</BackLink>

  if (!validId || notFound) {
    return (
      <div className="space-y-6">
        <meta name="robots" content="noindex" />
        {back}
        <p>{t('tracker.session.notFound')}</p>
      </div>
    )
  }

  if (!loaded || !card) {
    return (
      <div className="space-y-6">
        <meta name="robots" content="noindex" />
        {back}
        {loadError ? (
          <p role="alert" className={formError}>
            {loadError}
          </p>
        ) : (
          <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
            <p>{t('tracker.session.loading')}</p>
            <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      {back}
      <PageHeader title={t('tracker.share.title')} intro={t('tracker.share.intro')} />

      {/* The preview and the choices sit side by side on a wide screen, and the choices go under
          the preview on a narrow one */}
      <div className="flex flex-wrap items-start gap-8">
        <div className="w-full max-w-[360px] shrink-0">
          <canvas
            ref={canvasRef}
            width={CARD_WIDTH}
            height={CARD_HEIGHT}
            role="img"
            aria-label={t('tracker.share.cardLabel', { summary: cardSummary(card) })}
            className="block h-auto w-full rounded-3xl border border-slate-900/10 bg-slate-950 shadow-lg dark:border-white/10"
          />
        </div>

        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <section className={`${plainTile} divide-y divide-slate-200 dark:divide-slate-800`}>
            <div className="p-5">
              <p className={rowTitle}>{t('tracker.share.photo')}</p>
              <p className={rowHint}>{t('tracker.share.photoNote')}</p>
              {route && route.length > 0 && <p className={`${rowHint} mt-1`}>{t('tracker.share.routeNote')}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => photoInput.current?.click()} className={secondaryButton}>
                  {photo ? t('tracker.share.changePhoto') : t('tracker.share.addPhoto')}
                </button>
                {photo && (
                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                    className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-red-700 hover:underline dark:text-red-400"
                  >
                    {t('tracker.share.removePhoto')}
                  </button>
                )}
              </div>
              {/* The real file picker, hidden: the button above opens it */}
              <input ref={photoInput} type="file" accept="image/*" onChange={choosePhoto} className="hidden" />
              {photoError && (
                <p role="alert" className={`mt-2 ${formError}`}>
                  {photoError}
                </p>
              )}
            </div>

            {weighIn ? (
              <div className="flex items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <p id="show-weight-label" className={rowTitle}>
                    {t('tracker.share.showWeight')}
                  </p>
                  <p id="show-weight-hint" className={rowHint}>
                    {t('tracker.share.weightThatDay', { weight: formatWeight(weighIn.weightKg) })}
                  </p>
                </div>
                {/* role="switch" tells screen readers this is an on/off switch, and aria-checked says which */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={showWeight}
                  aria-labelledby="show-weight-label"
                  aria-describedby="show-weight-hint"
                  onClick={switchWeight}
                  className="inline-flex h-11 w-16 shrink-0 items-center justify-center rounded-full"
                >
                  <span className={`relative block h-8 w-13 rounded-full transition ${showWeight ? 'bg-accent-700 dark:bg-accent-400' : 'bg-slate-300 dark:bg-slate-700'}`}>
                    <span className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform ${showWeight ? 'translate-x-5' : ''}`} />
                  </span>
                </button>
              </div>
            ) : (
              <div className="p-5">
                <p className={rowTitle}>{t('tracker.share.weight')}</p>
                {loaded.weight ? (
                  <p className={rowHint}>
                    {t('tracker.share.noWeighIn', { day: formatDate(sessionDay ?? '') })}{' '}
                    <Link to="/dashboard/weight" className="font-medium text-accent-700 hover:underline dark:text-accent-400">
                      {t('tracker.share.logWeight')}
                    </Link>
                  </p>
                ) : (
                  <p className={rowHint}>{t('tracker.share.weightFailed')}</p>
                )}
              </div>
            )}
          </section>

          <div className="flex flex-wrap gap-3">
            {canShare && (
              <button type="button" disabled={!file} onClick={() => file && share(file)} className={accentButton}>
                <ShareIcon />
                {t('tracker.share.share')}
              </button>
            )}
            <button
              type="button"
              disabled={!file}
              onClick={() => file && save(file)}
              className={canShare ? `${secondaryButton} disabled:cursor-wait disabled:opacity-60` : accentButton}
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              {t('tracker.share.save')}
            </button>
          </div>
          <p aria-live="polite" className={rowHint}>
            {file ? (canShare ? t('tracker.share.shareHint') : t('tracker.share.saveHint')) : t('tracker.share.making')}
          </p>
          {shareError && (
            <p role="alert" className={formError}>
              {shareError}
            </p>
          )}
          {!card.name && <p className={rowHint}>{t('tracker.share.noName')}</p>}
        </div>
      </div>
    </div>
  )
}
