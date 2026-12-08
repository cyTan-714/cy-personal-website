import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { centredCrop, clampCrop, cropToBlob, MAX_ZOOM, zoomTo, type Crop } from '../../lib/photoCrop'
import { accentButton, secondaryButton } from '../buttonStyles'
import Dialog from '../Dialog'
import { formError } from '../formStyles'

type Props = {
  file: File
  saving: boolean
  error: string | null // the API's answer when the upload failed
  onCancel: () => void
  onSave: (photo: Blob) => void
}

// The frame is 1 by 1 and everything in lib/photoCrop is worked out in frame widths, so the frame can
// be any size on screen; a drag in pixels is divided by the frame's width
const FRAME = 1

// Choosing which part of a photo to use: drag it (or use the arrow keys), and zoom with two fingers, the
// slider or the mouse wheel. The circle shows what everyone will see. Save cuts it to a small square
// in the browser (lib/photoCrop) and hands it to the parent to upload.
export default function PhotoCropper({ file, saving, error, onCancel, onSave }: Props) {
  const { t } = useTranslation()
  // A temporary address for the chosen file, so the <img> can show it. It's let go once the photo has
  // loaded (or failed to): the <img> keeps the picture itself. Not in an effect's cleanup, because
  // React's StrictMode runs that once early in development and the <img> would lose its address.
  const url = useMemo(() => URL.createObjectURL(file), [file])

  const image = useRef<HTMLImageElement>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const [unreadable, setUnreadable] = useState(false)
  const [crop, setCrop] = useState<Crop>({ x: 0, y: 0, zoom: 1 })
  const [cutting, setCutting] = useState(false)
  // The fingers (or mouse) on the photo right now, by pointer id, for dragging and pinching
  const pointers = useRef(new Map<number, { x: number; y: number }>())

  function move(dx: number, dy: number) {
    if (size) setCrop((c) => clampCrop({ ...c, x: c.x + dx, y: c.y + dy }, FRAME, size.width, size.height))
  }
  function zoom(next: (c: Crop) => number) {
    if (size) setCrop((c) => zoomTo(c, next(c), FRAME, size.width, size.height))
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const before = pointers.current.get(event.pointerId)
    if (!before || !size) return
    const width = event.currentTarget.getBoundingClientRect().width
    const others = [...pointers.current.entries()].filter(([id]) => id !== event.pointerId)
    const now = { x: event.clientX, y: event.clientY }
    if (others.length === 0) {
      move((now.x - before.x) / width, (now.y - before.y) / width)
    } else {
      // Two fingers: zoom by how much further apart they are than a moment ago
      const other = others[0][1]
      const was = Math.hypot(before.x - other.x, before.y - other.y)
      const is = Math.hypot(now.x - other.x, now.y - other.y)
      if (was > 0) zoom((c) => c.zoom * (is / was))
    }
    pointers.current.set(event.pointerId, now)
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = 0.03
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (moves[event.key]) {
      event.preventDefault()
      move(...moves[event.key])
    } else if (event.key === '+' || event.key === '=') {
      zoom((c) => c.zoom + 0.1)
    } else if (event.key === '-') {
      zoom((c) => c.zoom - 0.1)
    }
  }

  async function handleSave() {
    if (!size || !image.current) return
    setCutting(true)
    try {
      onSave(await cropToBlob(image.current, crop, FRAME, size.width, size.height))
    } catch {
      setUnreadable(true)
    } finally {
      setCutting(false)
    }
  }

  const scale = size ? (FRAME / Math.min(size.width, size.height)) * crop.zoom : 0
  const busy = saving || cutting

  return (
    <Dialog
      sheet
      title={t('avatar.cropTitle')}
      onClose={onCancel}
      footer={
        <div className="space-y-2">
          {(error || unreadable) && (
            <p role="alert" className={formError}>
              {unreadable ? t('avatar.photoUnreadable') : error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onCancel} className={`${secondaryButton} justify-center`}>
              {t('avatar.cancel')}
            </button>
            <button type="button" onClick={handleSave} disabled={!size || busy} className={accentButton}>
              {busy ? t('avatar.uploading') : t('avatar.savePhoto')}
            </button>
          </div>
        </div>
      }
    >
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('avatar.cropHint')}</p>
      <div
        role="group"
        tabIndex={0}
        aria-label={t('avatar.cropArea')}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={(event) => zoom((c) => c.zoom * (event.deltaY < 0 ? 1.08 : 1 / 1.08))}
        onKeyDown={handleKeyDown}
        className="relative mx-auto mt-4 aspect-square w-full max-w-72 cursor-grab touch-none overflow-hidden rounded-2xl bg-slate-900 select-none active:cursor-grabbing"
      >
        <img
          ref={image}
          src={url}
          alt=""
          draggable={false}
          onLoad={(event) => {
            const { naturalWidth: width, naturalHeight: height } = event.currentTarget
            setSize({ width, height })
            setCrop(centredCrop(FRAME, width, height))
            URL.revokeObjectURL(url)
          }}
          onError={() => {
            setUnreadable(true)
            URL.revokeObjectURL(url)
          }}
          className={`absolute max-w-none ${size ? '' : 'invisible'}`}
          style={size ? { left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${size.width * scale * 100}%`, height: `${size.height * scale * 100}%` } : undefined}
        />
        {/* Darkens the corners outside the circle: what's inside is what everyone sees */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_#0206188c] ring-2 ring-white/80" />
        {!size && !unreadable && <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-300">{t('avatar.photoLoading')}</p>}
      </div>

      <label className="mx-auto mt-4 flex max-w-72 items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
        {t('avatar.zoom')}
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          disabled={!size}
          onChange={(event) => zoom(() => Number(event.target.value))}
          className="h-11 min-w-0 flex-1 accent-accent-700 dark:accent-accent-400"
        />
      </label>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('avatar.photoPublic')}</p>
    </Dialog>
  )
}
