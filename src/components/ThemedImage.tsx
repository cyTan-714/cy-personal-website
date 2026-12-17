import { SCREEN_HEIGHT, SCREEN_WIDTH, screenFile } from '../lib/screenshots'

type Props = {
  src: string // the start of the file names, e.g. '/images/tracker/live'
  alt: string // '' for a picture that only decorates
  className?: string
  width?: number // the file's size, a phone screen's unless given
  height?: number
}

// A screenshot that follows the site theme: the light file in light mode, the dark one in dark mode.
// Both are on the page, and dark:hidden / hidden dark:block show one. loading="lazy" means the
// browser fetches neither until it's near the screen, and never the hidden one, so a visitor
// downloads only the version they see (switching the theme fetches the other then).
// width and height give the browser the shape early, so nothing jumps when the file arrives.
export default function ThemedImage({ src, alt, className = '', width = SCREEN_WIDTH, height = SCREEN_HEIGHT }: Props) {
  return (
    <>
      <img
        src={screenFile(src, 'light')}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`block dark:hidden ${className}`}
      />
      <img
        src={screenFile(src, 'dark')}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`hidden dark:block ${className}`}
      />
    </>
  )
}
