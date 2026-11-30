type Props = {
  name: string
  initials: string
  photo?: string
}

// size-42 = 168px. A thick white border, a thin outline around it (ring)
// and a soft green glow underneath (shadow-2xl tinted with the accent colour).
// In dark mode the border matches the dark tile instead.
const frame =
  'size-42 shrink-0 rounded-full border-6 border-white shadow-2xl shadow-accent-500/40 ring-1 ring-slate-200 dark:border-slate-900 dark:ring-slate-800'

export default function ProfilePhoto({ name, initials, photo }: Props) {
  if (photo) {
    return <img src={photo} alt={name} className={`${frame} object-cover`} />
  }

  // Shown until a photo is added (see `photo` in src/content/en/profile.ts)
  return (
    <div
      aria-hidden="true"
      className={`${frame} flex items-center justify-center bg-slate-100 text-4xl font-semibold text-slate-400 dark:bg-slate-800 dark:text-slate-500`}
    >
      {initials}
    </div>
  )
}
