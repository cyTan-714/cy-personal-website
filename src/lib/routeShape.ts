// Draws a route as a line in a box: the points turned into x and y, fitted to the box with the same
// scale both ways, so the shape isn't stretched. Over the few kilometres of a run, the Earth is flat
// enough to treat longitude and latitude as x and y, once longitude is narrowed by how far north it is.

// More points than this don't show at the size the outline is drawn, so only every few are drawn
const MAX_DRAWN = 600

export function outlinePath(points: readonly (readonly [number, number, ...unknown[]])[], width: number, height: number, padding = 6) {
  if (points.length < 2) return ''
  const every = Math.max(1, Math.ceil(points.length / MAX_DRAWN))
  const drawn = points.filter((_, index) => index % every === 0 || index === points.length - 1)
  const narrow = Math.cos((drawn[0][0] * Math.PI) / 180)
  const xs = drawn.map((point) => point[1] * narrow)
  const ys = drawn.map((point) => -point[0]) // north is up
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const spanX = Math.max(...xs) - minX || 1e-9
  const spanY = Math.max(...ys) - minY || 1e-9
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY)
  // Centred in the box
  const offsetX = (width - spanX * scale) / 2
  const offsetY = (height - spanY * scale) / 2
  return drawn
    .map((_, index) => {
      const x = (xs[index] - minX) * scale + offsetX
      const y = (ys[index] - minY) * scale + offsetY
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join('')
}
