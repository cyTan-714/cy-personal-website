// Keeps Pip smooth on slower devices. Each frame tells it the time; when frames keep coming too slowly
// it lowers quality (1 = as sharp as the screen, down to 0.5), and if that doesn't help, because the
// browser itself is holding frames back (a phone saving battery), it puts the sharpness back and stops.
const WINDOW = 45 // frames to look at before deciding
const SLOW = 24 // milliseconds a frame, about 40 frames a second
const LARGEST = 608 // pixels; sharper than this only makes the graphics card work harder

// Sizes a square canvas for how big it shows: drawn half as big again as the screen needs, which softens the
// edges between Pip's colours. In steps of 16, so it isn't resized on every step Pip takes into the room.
export function fitCanvas(canvas: HTMLCanvasElement, quality: number) {
  const full = Math.min(LARGEST, canvas.clientWidth * Math.min(devicePixelRatio, 2) * 1.5)
  const size = Math.max(16, Math.round((full * quality) / 16) * 16)
  if (canvas.width !== size) {
    canvas.width = size
    canvas.height = size
  }
}

export function createPace() {
  let quality = 1
  let count = 0
  let last = 0
  let since = 0
  let warm = false // the first frames are always slow, so they don't count
  let before = 0 // how slow it was at the previous, sharper quality
  let settled = false

  return {
    quality: () => quality,
    // Drawing stopped for a while (scrolled out of sight): start counting again
    pause: () => {
      count = 0
    },
    frame: (now: number) => {
      if (settled) return
      if (now - last > 500) count = 0 // the browser stopped drawing for a while (another tab)
      last = now
      if (count === 0) since = now
      count++
      if (count <= WINDOW) return
      const average = (now - since) / WINDOW
      count = 0
      if (!warm) {
        warm = true
      } else if (before && average > before * 0.85) {
        quality += 0.25
        settled = true
      } else if (average < SLOW) {
        before = 0
      } else if (quality <= 0.5) {
        settled = true
      } else {
        before = average
        quality -= 0.25
      }
    },
  }
}
