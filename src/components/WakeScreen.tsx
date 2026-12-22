import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../hooks/useIsDark'
import { usePip3d } from '../hooks/usePip3d'
import { CHORES, PIP_WIDTH, PipHomeWorld, placeOf, ROOM_RATIO, TARGETS, type Action, type Chore } from '../lib/pip/home'
import { createPace, fitCanvas } from '../lib/pip/pace'
import { PipTitle } from './pip/PipLoader'

type Props = {
  // The sign-in check is over: no new taps, Pip just finishes what Pip is doing
  closing?: boolean
  // Told when Pip starts or stops being busy (walking to something or doing it), so RequireAuth can
  // let Pip finish before the page opens
  onBusyChange?: (busy: boolean) => void
}

const TAP_KEYS = { drink: 'auth.homeTapDrink', read: 'auth.homeTapRead', water: 'auth.homeTapWater' } as const
const CHIP_KEYS = { drink: 'auth.homeDrink', read: 'auth.homeNews', water: 'auth.homePlant' } as const
const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
)
const CHIP_ICONS: Record<Chore, ReactNode> = {
  drink: icon(<><path d="M6 8h10v6a5 5 0 0 1-10 0z" /><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" /><path d="M11 8V3l3-1" /></>),
  read: icon(<><path d="M4 5h13v14H6a2 2 0 0 1-2-2z" /><path d="M17 8h3v9a2 2 0 0 1-2 2" /><path d="M7 9h7M7 12h7M7 15h4" /></>),
  water: icon(<><path d="M8 15h8l-1 6H9z" /><path d="M12 15V9" /><path d="M12 11c-3 0-4.5-2-4.5-4.5C10 6.5 12 8 12 11z" /><path d="M12 10c0-3 1.5-5 4.5-5 0 3-1.5 5-4.5 5z" /></>),
}
// The pictures of the things Pip uses, and of the plant after each watering, cut out to lie exactly over the room
const picture = 'pointer-events-none absolute h-auto'
const THINGS: { chore: Chore; name: string; style: CSSProperties }[] = [
  { chore: 'drink', name: 'cup', style: { left: '17.54%', top: '37.79%', width: '19.82%' } },
  { chore: 'read', name: 'paper', style: { left: '70.96%', top: '55.10%', width: '11.84%' } },
  { chore: 'water', name: 'can', style: { left: '44.65%', top: '44.06%', width: '24.47%' } },
]
const PLANTS: CSSProperties[] = [
  { left: '57.11%', top: '28.45%', width: '27.63%' },
  { left: '57.11%', top: '19.21%', width: '27.72%' },
  { left: '57.11%', top: '19.21%', width: '27.72%' },
]
// A tap target over the drawing: a real button, with a soft glow when Pip points at it
const target =
  'group absolute min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400'

// What a member sees while the free API server wakes up (RequireAuth, while the sign-in check runs):
// Pip's home. Tap the drink, the paper or the plant (or the buttons on the card) and Pip waddles over and
// drinks, reads or waters it; the card ticks off Pip's morning. Tap Pip to say hi. The room is a picture;
// Pip is drawn over it in 3D (lib/pip/home says what Pip does), with a still Pip on browsers that can't.
// Members who asked for less motion see Pip appear at each thing instead of walking there, and no pointing.
export default function WakeScreen({ closing = false, onBusyChange }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const time = dark ? 'night' : 'day'
  const [done, setDone] = useState<Chore[]>([])
  // The room and Pip live outside React, like the other Pip drawings: made once, changed every frame
  const [world] = useState(
    () => new PipHomeWorld(matchMedia('(prefers-reduced-motion: reduce)').matches, (chore) => setDone((list) => (list.includes(chore) ? list : [...list, chore]))),
  )
  const pip = usePip3d()
  const pipRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const tapPipRef = useRef<HTMLButtonElement>(null)
  const thoughtRef = useRef<HTMLDivElement>(null)
  const targetRefs = useRef<Partial<Record<Chore, HTMLButtonElement | null>>>({})
  const thingRefs = useRef<Partial<Record<Chore, HTMLImageElement | null>>>({})
  const plantRefs = useRef<(HTMLImageElement | null)[]>([])
  // the newest props, theme and 3D Pip, for the drawing loop
  const latest = useRef({ dark, closing, onBusyChange, pip })
  useEffect(() => {
    latest.current = { dark, closing, onBusyChange, pip }
  })

  useEffect(() => {
    let last = performance.now()
    let lastDrawn = 0
    let frame = 0
    let busy = false
    const pace = createPace()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      // fast screens (120 Hz and up) get every second or third frame: smooth enough, half the work
      if (now - lastDrawn < 12) return
      lastDrawn = now
      world.step(Math.min(now - last, 50))
      last = now
      const canvas = canvasRef.current
      const box = pipRef.current
      if (canvas && box) {
        const pose = world.pose(latest.current.dark)
        let drawn = false
        if (latest.current.pip) {
          pace.frame(now)
          fitCanvas(canvas, pace.quality())
          drawn = latest.current.pip.draw(canvas, pose)
          const page = canvas.getContext('2d')
          if (drawn && page) world.extras(page, canvas.width)
        }
        // the still picture steps aside once Pip is really drawn, and comes back if the drawing stops
        box.toggleAttribute('data-ready', drawn)
        Object.assign(box.style, placeOf(world.at, 1))
        // what Pip holds is gone from its place (the still Pip holds nothing)
        for (const { chore } of THINGS) {
          const thing = thingRefs.current[chore]
          if (thing) thing.style.visibility = drawn && world.held === chore ? 'hidden' : 'visible'
        }
      }
      plantRefs.current.forEach((plant, i) => {
        if (plant) plant.style.opacity = world.grown === i + 1 ? '1' : '0'
      })
      // the tap target on Pip and the thought bubble follow Pip around
      if (tapPipRef.current) Object.assign(tapPipRef.current.style, placeOf(world.at, 1))
      if (thoughtRef.current) {
        Object.assign(thoughtRef.current.style, placeOf(world.at, 2.5))
        thoughtRef.current.style.opacity = world.hinting ? '1' : '0'
      }
      const pointing = world.pointingAt
      for (const chore of CHORES) targetRefs.current[chore]?.toggleAttribute('data-glow', pointing === chore)
      if (world.busy !== busy) {
        busy = world.busy
        latest.current.onBusyChange?.(busy)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [world])

  const go = (action: Action) => {
    if (!latest.current.closing) world.go(action)
  }

  return (
    // appear-late: a quick sign-in check is over before this shows, so it doesn't flash
    <div className="wake-colors appear-late flex flex-col items-center px-4 py-8 text-center">
      <div className="relative w-full max-w-[380px]" style={{ aspectRatio: ROOM_RATIO }}>
        <div className="home-sky" aria-hidden="true">
          <i />
        </div>
        <img src={`/images/pip/home/${time}.webp`} width={1140} height={942} alt="" className="absolute inset-0 size-full" />
        {PLANTS.map((style, i) => (
          <img
            key={i}
            ref={(image) => {
              plantRefs.current[i] = image
            }}
            src={`/images/pip/home/plant${i + 1}-${time}.webp`}
            alt=""
            className={`${picture} opacity-0 transition-opacity duration-500`}
            style={style}
          />
        ))}
        {THINGS.map(({ chore, name, style }) => (
          <img
            key={chore}
            ref={(image) => {
              thingRefs.current[chore] = image
            }}
            src={`/images/pip/home/${name}-${time}.webp`}
            alt=""
            className={picture}
            style={style}
          />
        ))}
        {CHORES.map((chore) => {
          const spot = TARGETS[chore]
          return (
            <button
              key={chore}
              ref={(button) => {
                targetRefs.current[chore] = button
              }}
              type="button"
              aria-label={t(TAP_KEYS[chore])}
              onClick={() => go(chore)}
              className={target}
              style={{ ...placeOf(spot.at, spot.up), width: `${spot.width}%`, height: `${spot.height}%` }}
            >
              <span className="pip-glow pointer-events-none absolute inset-[8%] rounded-full opacity-0 transition-opacity duration-300 group-data-glow:opacity-100" />
            </button>
          )
        })}
        <div ref={pipRef} aria-hidden="true" className="group pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2" style={{ width: PIP_WIDTH }}>
          <img src="/images/pip/home/pip.webp" width={400} height={400} alt="" className="block size-full group-data-ready:invisible" />
          <canvas ref={canvasRef} className="invisible absolute inset-0 size-full group-data-ready:visible" />
        </div>
        <button ref={tapPipRef} type="button" aria-label={t('auth.homeTapPip')} onClick={() => go('hop')} className={`${target} h-[30%] w-[17%]`} />
        <div ref={thoughtRef} aria-hidden="true" className="pointer-events-none absolute z-10 -translate-x-[30%] -translate-y-full opacity-0 transition-opacity duration-300">
          <p className="rounded-2xl border border-slate-400/25 bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-900 shadow-md dark:bg-slate-900 dark:text-slate-100">
            {t('auth.homeThought')}
          </p>
          <i className="absolute -bottom-[9px] left-[28%] size-[9px] rounded-full border border-slate-400/25 bg-white dark:bg-slate-900" />
          <i className="absolute -bottom-[17px] left-[31%] size-[5px] rounded-full border border-slate-400/25 bg-white dark:bg-slate-900" />
        </div>
      </div>

      <div aria-live="polite">
        <PipTitle title={t('auth.wakeTitle')} />
      </div>

      <div className="wake-card mt-3 w-full max-w-[19rem] rounded-2xl px-3.5 pt-2.5 pb-3 text-left">
        <div className="flex items-baseline justify-between">
          <span className="text-[0.65rem] leading-none font-bold tracking-[0.12em] text-slate-500 uppercase dark:text-slate-400">{t('auth.homeCard')}</span>
          <span className="font-display text-[15px] font-extrabold text-slate-900 dark:text-white">
            {/* a new key each tick, so the number pops again */}
            <span key={done.length} className="wake-pop tabular-nums">{done.length}</span> / {CHORES.length}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {CHORES.map((chore) => {
            const isDone = done.includes(chore)
            return (
              <button
                key={chore}
                type="button"
                onClick={() => go(chore)}
                className={`flex min-h-11 cursor-pointer flex-col items-center gap-1 rounded-xl px-1 pt-2 pb-1.5 text-xs font-semibold transition-colors ${isDone ? 'bg-accent-400/20 text-slate-900 dark:text-white' : 'bg-slate-400/10 text-slate-500 dark:text-slate-400'}`}
              >
                {CHIP_ICONS[chore]}
                <span>
                  {t(CHIP_KEYS[chore])}
                  {isDone && <span className="sr-only"> ({t('auth.homeDone')})</span>}
                </span>
                <span aria-hidden="true" className={`grid size-3.5 place-items-center rounded-full ${isDone ? 'wake-segment' : 'bg-slate-400/25'}`}>
                  {isDone && (
                    <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <p className="mt-3 max-w-xs text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>
    </div>
  )
}
