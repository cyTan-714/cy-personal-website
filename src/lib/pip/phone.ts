import { toPicture } from './camera'
import { blinking, clamp, ease, mix3, turned, type PipMove } from './move'

// History's loading screen: Pip on a rug, scrolling a phone. Each swipe sends a little session card
// floating up, and every fourth one is a record (a gold star) that makes Pip happy.

// One swipe takes this long; the card's page number goes up with each one
export const PHONE_SWIPE_MS = 950
export const phonePage = (ms: number) => Math.floor(ms / PHONE_SWIPE_MS) + 1
const isRecord = (swipe: number) => swipe % 4 === 3
const HEADING = 0.42

export const phoneMove: PipMove = {
  still: '/images/pip/phone.webp',
  stillAt: 0,
  pose: (ms) => {
    const u = (ms % PHONE_SWIPE_MS) / PHONE_SWIPE_MS
    // the swiping flipper goes up over the screen, then back down
    const swipe = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.4)
    const happy = isRecord(Math.floor(ms / PHONE_SWIPE_MS)) && u > 0.45
    const jump = happy ? Math.sin(clamp((u - 0.45) / 0.35) * Math.PI) : 0
    return {
      heading: HEADING,
      squash: 1 + Math.sin(ms / 600) * 0.01,
      bob: jump * 0.1,
      nod: happy ? 0 : 0.16,
      closed: blinking(ms, 3900),
      happy,
      look: [0, -0.03],
      blush: happy ? 0.95 : 0.65,
      rightHand: [-0.17, 0.66, 0.5],
      rightOut: [-1, -0.5, 0],
      leftHand: mix3([0.32, 0.66, 0.5], [0.2, 0.95, 0.62], swipe),
      leftOut: [1, -0.5, 0],
      prop: 'phone',
      mat: 'rug',
    }
  },
  // the last few session cards float up beside Pip and fade
  extras: (page, ms, dark, size) => {
    const swipes = Math.floor(ms / PHONE_SWIPE_MS)
    const [x0, y0] = toPicture(turned([0.62, 0.95, 0.6], HEADING), size)
    const unit = size / 100
    for (let n = Math.max(0, swipes - 2); n <= swipes; n++) {
      const age = (ms - (n + 0.45) * PHONE_SWIPE_MS) / (PHONE_SWIPE_MS * 2.4)
      if (age < 0 || age > 1) continue
      page.save()
      page.globalAlpha = age < 0.15 ? age / 0.15 : 1 - (age - 0.15) / 0.85
      page.translate(x0 + Math.sin(n * 1.7) * 2.5 * unit, y0 - ease(age * 0.6) * 46 * unit)
      page.scale(unit, unit)
      const bar = (x: number, y: number, w: number, h: number, r: number, colour: string) => {
        page.fillStyle = colour
        page.beginPath()
        page.roundRect(x, y, w, h, r)
        page.fill()
      }
      bar(-8.6, -5.4, 17.2, 10.8, 2.9, isRecord(n) ? '#ffb218' : dark ? '#475569' : '#e8d9c8')
      bar(-8, -4.8, 16, 9.6, 2.4, dark ? '#1e293b' : '#fffaf2')
      bar(-6.2, -2.4, 4.6, 4.6, 1.4, isRecord(n) ? '#ffb218' : '#4fd862')
      bar(-0.2, -2.2, 6.4, 1.5, 0.75, dark ? '#94a3b8' : '#8b8f9a')
      bar(-0.2, 0.7, 4.2, 1.5, 0.75, dark ? '#64748b' : '#c9c2bd')
      if (isRecord(n)) {
        page.fillStyle = '#ffb218'
        page.beginPath()
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 1.6 : 3.6
          page.lineTo(7.5 + Math.sin((i * Math.PI) / 5) * r, -5 - Math.cos((i * Math.PI) / 5) * r)
        }
        page.fill()
      }
      page.restore()
    }
  },
}
