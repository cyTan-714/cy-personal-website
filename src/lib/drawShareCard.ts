import type { Sport } from './activities'
import { fitPieces } from './routeShape'
import type { ShareCard } from './shareCard'
import { SPORT_ICONS, TRAINED_ICON } from './sportIcons'

// The share card is laid out at a phone screen's size, 360 x 640, and drawn three times as big:
// 1080 x 1920, the size of an Instagram Story. Every number below is in the small size.
export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1920
const W = 360
const H = 640
const SCALE = CARD_WIDTH / W

const PAD = 16 // around the edges
const PHOTO_GAP = 18 // between the photo and the text under it
const WEIGHT_ROW = 48
const DIVIDER = 25 // 12 above the line, the line itself, and 12 below
const LINE = 22
const PLACE = 22
const BADGE = 38 // 10 above a badge that's 28 tall
const MORE = 24
const FOOTER_GAP = 20 // at least, above the name and link
const FOOTER = 21
const BOTTOM = 20

// The site's colours at night (Tailwind's slate, emerald and amber): the card is always dark, like a
// Story usually is
const COLOURS = {
  page: '#020618', // slate-950
  panel: '#0f172b', // slate-900
  line: '#1d293d', // slate-800
  white: '#ffffff',
  text: '#cad5e2', // slate-300
  muted: '#90a1b9', // slate-400
  dots: 'rgba(144, 161, 185, 0.14)',
  green: '#00d492', // emerald-400, the site's accent
  greenSoft: 'rgba(0, 212, 146, 0.12)',
  amber: '#ffd230', // amber-300, for records
  amberSoft: 'rgba(255, 185, 0, 0.12)',
  sky: '#00bcff', // sky-400, for runs
  skySoft: 'rgba(0, 188, 255, 0.12)',
  violet: '#a684ff', // violet-400, for hikes
  violetSoft: 'rgba(166, 132, 255, 0.14)',
  teal: '#46ecd5', // each sport in its colour's 300, as in sportColours.ts
  tealSoft: 'rgba(0, 213, 190, 0.12)',
  cyan: '#53eafd',
  cyanSoft: 'rgba(0, 211, 242, 0.12)',
  red: '#ffa2a2',
  redSoft: 'rgba(255, 100, 103, 0.14)',
  indigo: '#a3b3ff',
  indigoSoft: 'rgba(124, 134, 255, 0.16)',
  pink: '#fda5d5',
  pinkSoft: 'rgba(251, 100, 182, 0.14)',
  greySoft: 'rgba(144, 161, 185, 0.16)',
}

const SPORT_LOOKS: Record<Sport, { colour: string; soft: string }> = {
  badminton: { colour: COLOURS.teal, soft: COLOURS.tealSoft },
  swimming: { colour: COLOURS.cyan, soft: COLOURS.cyanSoft },
  muayThai: { colour: COLOURS.red, soft: COLOURS.redSoft },
  cycling: { colour: COLOURS.indigo, soft: COLOURS.indigoSoft },
  yoga: { colour: COLOURS.pink, soft: COLOURS.pinkSoft },
  other: { colour: COLOURS.text, soft: COLOURS.greySoft },
}

// The site's fonts, installed with the site (see main.tsx), then the device's Chinese font for
// Chinese text, as in index.css
const CHINESE = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC"'
const display = (weight: number, size: number) => `${weight} ${size}px "Space Grotesk Variable", ${CHINESE}, ui-sans-serif, system-ui, sans-serif`
const sans = (weight: number, size: number) => `${weight} ${size}px "Inter Variable", ${CHINESE}, ui-sans-serif, system-ui, sans-serif`

// Icons as SVG paths on a 24 x 24 grid, the same as the site's other icons
const ICONS = {
  gym: 'M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12',
  bouldering: 'm8 3 4 8 5-5 5 15H2L8 3z',
  run: 'M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0ZM20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0ZM16 17h4M4 13h4',
  hike: 'm17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17ZM12 22v-3',
  trophy: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M18 2H6v7a6 6 0 0 0 12 0V2Z',
}

// A canvas only draws with a font once it has loaded, so this waits for the ones the card uses. If
// they can't load, the card is drawn with the system's font instead.
export async function loadShareFonts() {
  if (typeof document === 'undefined' || !document.fonts) return
  try {
    await Promise.all([display(700, 44), display(600, 14), sans(400, 15), sans(600, 13)].map((font) => document.fonts.load(font)))
  } catch {
    // Drawing goes ahead with the fallback font
  }
}

// The text, cut short with "…" when it's wider than maxWidth in the current font
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let end = text.length
  while (end > 1 && ctx.measureText(`${text.slice(0, end).trimEnd()}…`).width > maxWidth) end--
  return `${text.slice(0, end).trimEnd()}…`
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}

// One of the icons above, `size` wide, with its top left corner at (x, y)
function drawIcon(ctx: CanvasRenderingContext2D, path: string, x: number, y: number, size: number, colour: string, lineWidth = 2) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 24, size / 24)
  ctx.strokeStyle = colour
  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(path))
  ctx.restore()
}

// The text's height under the photo, so the photo can have the rest
function textHeight(card: ShareCard) {
  return (
    (card.weight ? WEIGHT_ROW + DIVIDER : 0) +
    LINE +
    (card.place ? PLACE : 0) +
    card.badges.length * BADGE +
    (card.more ? MORE : 0)
  )
}

// The panel at the top: your photo, cropped to fill it the way CSS's object-fit: cover does, or with
// no photo, a run's or hike's route (as others see it), or else the session's icon. The day sits on it in a white pill.
function drawPanel(ctx: CanvasRenderingContext2D, card: ShareCard, photo: HTMLImageElement | null, height: number) {
  const x = PAD
  const y = PAD
  const width = W - 2 * PAD

  ctx.save()
  roundedRect(ctx, x, y, width, height, 20)
  ctx.fillStyle = COLOURS.panel
  ctx.fill()
  ctx.clip()
  if (photo) {
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight)
    const cropWidth = width / scale
    const cropHeight = height / scale
    ctx.drawImage(
      photo,
      (photo.naturalWidth - cropWidth) / 2,
      (photo.naturalHeight - cropHeight) / 2,
      cropWidth,
      cropHeight,
      x,
      y,
      width,
      height,
    )
  } else if (card.route && (card.type === 'run' || card.type === 'hike')) {
    // The route's line in the run's blue or the hike's violet, on a tint of the same colour, kept clear
    // of the day's pill at the bottom
    const hike = card.type === 'hike'
    ctx.fillStyle = hike ? COLOURS.violetSoft : COLOURS.skySoft
    ctx.fillRect(x, y, width, height)
    ctx.strokeStyle = hike ? COLOURS.violet : COLOURS.sky
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const piece of fitPieces(card.route, width - 48, height - 74, 0)) {
      ctx.beginPath()
      piece.forEach(([pointX, pointY], index) => (index === 0 ? ctx.moveTo(x + 24 + pointX, y + 24 + pointY) : ctx.lineTo(x + 24 + pointX, y + 24 + pointY)))
      ctx.stroke()
    }
  } else {
    // Each kind in its own colour, as on the site
    const look = {
      gym: { icon: ICONS.gym, colour: COLOURS.green, soft: COLOURS.greenSoft },
      bouldering: { icon: ICONS.bouldering, colour: COLOURS.amber, soft: COLOURS.amberSoft },
      run: { icon: ICONS.run, colour: COLOURS.sky, soft: COLOURS.skySoft },
      hike: { icon: ICONS.hike, colour: COLOURS.violet, soft: COLOURS.violetSoft },
      activity: { icon: card.icon ?? SPORT_ICONS.other, ...SPORT_LOOKS[card.sport ?? 'other'] },
      trained: { icon: TRAINED_ICON, colour: COLOURS.green, soft: COLOURS.greenSoft },
    }[card.type]
    const centreX = x + width / 2
    const centreY = y + height / 2 - 8
    ctx.beginPath()
    ctx.arc(centreX, centreY, 44, 0, Math.PI * 2)
    ctx.fillStyle = look.soft
    ctx.fill()
    drawIcon(ctx, look.icon, centreX - 24, centreY - 24, 48, look.colour, 1.8)
  }
  ctx.restore()

  // The border goes over the photo's edge
  roundedRect(ctx, x + 0.5, y + 0.5, width - 1, height - 1, 19.5)
  ctx.strokeStyle = COLOURS.line
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.font = sans(600, 13)
  const dayWidth = ctx.measureText(card.day).width
  roundedRect(ctx, x + 12, y + height - 38, dayWidth + 20, 26, 13)
  ctx.fillStyle = COLOURS.white
  ctx.fill()
  ctx.fillStyle = COLOURS.page
  ctx.fillText(card.day, x + 22, y + height - 20.5)
}

// Draws the card on the canvas, at 1080 x 1920. Call loadShareFonts first.
export function drawShareCard(canvas: HTMLCanvasElement, card: ShareCard, photo: HTMLImageElement | null) {
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  // Everything after this is drawn in the small size and comes out three times as big
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  const right = W - PAD
  const fullWidth = W - 2 * PAD

  // The background: dark, with the site's dot pattern
  ctx.fillStyle = COLOURS.page
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = COLOURS.dots
  for (let dotY = 8; dotY < H; dotY += 16) {
    for (let dotX = 8; dotX < W; dotX += 16) {
      ctx.beginPath()
      ctx.arc(dotX, dotY, 1.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const panelHeight = H - PAD - PHOTO_GAP - textHeight(card) - FOOTER_GAP - FOOTER - BOTTOM
  drawPanel(ctx, card, photo, panelHeight)
  let y = PAD + panelHeight + PHOTO_GAP

  // Your weight, with how it has changed on the right, then a line under it
  if (card.weight) {
    const baseline = y + 38
    ctx.font = display(700, 44)
    ctx.fillStyle = COLOURS.white
    ctx.fillText(card.weight.value, PAD, baseline)
    const valueEnd = PAD + ctx.measureText(card.weight.value).width + 6
    ctx.font = sans(600, 16)
    ctx.fillStyle = COLOURS.text
    ctx.fillText('kg', valueEnd, baseline)
    if (card.weight.change) {
      const unitEnd = valueEnd + ctx.measureText('kg').width
      ctx.font = sans(600, 13)
      ctx.fillStyle = card.weight.onTrack ? COLOURS.green : COLOURS.text
      ctx.textAlign = 'right'
      ctx.fillText(fit(ctx, card.weight.change, right - unitEnd - 12), right, baseline - 6)
      ctx.textAlign = 'left'
    }
    y += WEIGHT_ROW + 12
    ctx.fillStyle = COLOURS.line
    ctx.fillRect(PAD, y, fullWidth, 1)
    y += 13
  }

  // The session, and for bouldering, where it was
  ctx.font = sans(400, 15)
  ctx.fillStyle = COLOURS.text
  ctx.fillText(fit(ctx, card.line, fullWidth), PAD, y + 16)
  y += LINE
  if (card.place) {
    ctx.font = sans(400, 13)
    ctx.fillStyle = COLOURS.muted
    ctx.fillText(fit(ctx, card.place, fullWidth), PAD, y + 16)
    y += PLACE
  }

  // The badges: records in amber with a trophy, a plain fact in grey
  for (const badge of card.badges) {
    y += 10
    ctx.font = sans(600, 13)
    const iconSpace = badge.record ? 20 : 0
    const text = fit(ctx, badge.text, fullWidth - 20 - iconSpace)
    roundedRect(ctx, PAD, y, ctx.measureText(text).width + 20 + iconSpace, 28, 10)
    ctx.fillStyle = badge.record ? COLOURS.amberSoft : COLOURS.greySoft
    ctx.fill()
    if (badge.record) drawIcon(ctx, ICONS.trophy, PAD + 10, y + 7, 14, COLOURS.amber)
    ctx.fillStyle = badge.record ? COLOURS.amber : COLOURS.text
    ctx.fillText(text, PAD + 10 + iconSpace, y + 18.5)
    y += 28
  }
  if (card.more) {
    ctx.font = sans(500, 12)
    ctx.fillStyle = COLOURS.muted
    ctx.fillText(card.more, PAD, y + 19)
  }

  // Who it's by and where to see more: the name on the left, the link on the right
  const baseline = H - BOTTOM - 6
  ctx.font = sans(400, 12)
  ctx.fillStyle = COLOURS.muted
  ctx.textAlign = 'right'
  const link = fit(ctx, card.link, fullWidth)
  ctx.fillText(link, right, baseline)
  const linkWidth = ctx.measureText(link).width
  ctx.textAlign = 'left'
  if (card.name) {
    ctx.font = display(600, 14)
    ctx.fillStyle = COLOURS.white
    ctx.fillText(fit(ctx, card.name, fullWidth - linkWidth - 12), PAD, baseline)
  }
}
