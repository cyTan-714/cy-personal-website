import { useState } from 'react'
import { colourClasses, iconPath, parseAvatar, photoUrl } from '../../lib/avatars'
import { initialsOf } from '../../lib/publicTracker'

type Props = {
  name: string | null
  avatar?: string | null // their picture's key from the API; null or missing means initials
  // 20px inside a line of text, 32px beside one, 40px in lists, 80px at the top of a member's page
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

const sizes = {
  xs: { box: 'size-5 text-[9px] align-[-5px]', icon: 13 },
  sm: { box: 'size-8 text-xs', icon: 16 },
  md: { box: 'size-10 text-sm', icon: 20 },
  lg: { box: 'size-20 text-3xl', icon: 40 },
}

// A member's round picture: the photo they uploaded, or the icon they chose (lib/avatars), or else the
// first letters of their display name, on the colour they chose, or a plain grey person for "A member"
// with no name. It's only there to tell people apart at a glance, and their name is always beside it,
// so screen readers skip it.
//
// A photo comes from the API, which may be asleep on the free plan, so the initials (or the person) are
// drawn first and the photo covers them once it arrives; if it can't load, the initials stay.
export default function MemberAvatar({ name, avatar, size = 'md' }: Props) {
  const choice = parseAvatar(avatar)
  const path = iconPath(choice.icon)
  const initials = initialsOf(name)
  const { box, icon } = sizes[size]
  const round = `${box} relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full`
  // The photo that failed to load, if any, so a new photo (a new code) gets its own try
  const [failed, setFailed] = useState<string | null>(null)
  const photo = choice.photo && failed !== choice.photo ? choice.photo : null

  const image = photo && (
    <img
      src={photoUrl(photo)}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(photo)}
      className="absolute inset-0 size-full object-cover"
    />
  )

  if (!path && !initials) {
    return (
      <span aria-hidden="true" className={`${round} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400`}>
        <svg width="50%" height="50%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
        {image}
      </span>
    )
  }
  return (
    <span aria-hidden="true" className={`${round} ${colourClasses(choice.colour).circle} font-display font-semibold`}>
      {path ? (
        <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={path} />
        </svg>
      ) : (
        initials
      )}
      {image}
    </span>
  )
}
