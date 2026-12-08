// Cutting a photo down to the small square the API keeps (see the crop window, PhotoCropper). Done in
// the browser with a canvas, so no package and no big upload: the photo is drawn again at 256 by 256,
// which also leaves behind everything else in the file, like where it was taken.

// The size the API keeps: twice the 80px a member's page shows, so it's sharp on phone screens
export const PHOTO_SIZE = 256

// How far in you can zoom, from "the whole photo fills the square"
export const MAX_ZOOM = 4

// Where the photo sits in the square frame: its top-left corner, in frame pixels, and the zoom
export type Crop = { x: number; y: number; zoom: number }

// The scale at zoom 1: just enough that the photo's short side fills the frame
export function coverScale(frame: number, width: number, height: number) {
  return frame / Math.min(width, height)
}

// Keeps the photo covering the whole frame: no empty corners, whatever the drag or zoom
export function clampCrop(crop: Crop, frame: number, width: number, height: number): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, crop.zoom))
  const scale = coverScale(frame, width, height) * zoom
  const minX = frame - width * scale
  const minY = frame - height * scale
  return { zoom, x: Math.min(0, Math.max(minX, crop.x)), y: Math.min(0, Math.max(minY, crop.y)) }
}

// The crop a photo starts with: the whole short side, centred
export function centredCrop(frame: number, width: number, height: number): Crop {
  const scale = coverScale(frame, width, height)
  return { zoom: 1, x: (frame - width * scale) / 2, y: (frame - height * scale) / 2 }
}

// A new zoom, keeping the point at the frame's centre where it is, so zooming feels like it goes in
// where you're looking
export function zoomTo(crop: Crop, zoom: number, frame: number, width: number, height: number): Crop {
  const base = coverScale(frame, width, height)
  const from = base * crop.zoom
  const to = base * Math.min(MAX_ZOOM, Math.max(1, zoom))
  const centre = frame / 2
  const x = centre - ((centre - crop.x) / from) * to
  const y = centre - ((centre - crop.y) / from) * to
  return clampCrop({ x, y, zoom }, frame, width, height)
}

// Draws the part of the photo inside the frame at PHOTO_SIZE and makes a file of it: WebP, or JPEG in
// a browser that can't make WebP (Safari gives PNG instead, which would be far bigger)
export async function cropToBlob(image: CanvasImageSource, crop: Crop, frame: number, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = PHOTO_SIZE
  canvas.height = PHOTO_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas')
  const scale = coverScale(frame, width, height) * crop.zoom
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, -crop.x / scale, -crop.y / scale, frame / scale, frame / scale, 0, 0, PHOTO_SIZE, PHOTO_SIZE)
  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85))
  const webp = await toBlob('image/webp')
  if (webp && webp.type === 'image/webp') return webp
  const jpeg = await toBlob('image/jpeg')
  if (!jpeg) throw new Error('canvas')
  return jpeg
}
