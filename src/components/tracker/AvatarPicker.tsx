import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { AVATAR_COLOURS, AVATAR_ICONS, avatarKey, colourClasses, type AvatarChoice } from '../../lib/avatars'
import { initialsOf } from '../../lib/publicTracker'
import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = {
  value: AvatarChoice
  displayName: string | null // for the initials, the way everyone else will see them
  disabled?: boolean
  onChange: (value: AvatarChoice) => void
}

const ring = 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900'

// The pictures and colours to choose from, with a preview of how it looks to everyone else. Used in
// Settings > Sharing and in the sheet from More, each with its own Save.
export default function AvatarPicker({ value, displayName, disabled, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const initials = initialsOf(displayName)
  const chosen = colourClasses(value.colour).circle
  const tiles = [{ id: 'initials' as const, path: null }, ...AVATAR_ICONS]

  return (
    <div>
      <div className="flex items-center gap-4">
        <MemberAvatar name={displayName} avatar={avatarKey(value)} size="lg" />
        <p className="min-w-0">
          <span className="block truncate font-semibold text-slate-900 dark:text-white">{displayName ?? t('publicTracker.aMember')}</span>
          <span className="block text-sm text-slate-500 dark:text-slate-400">
            {t(`avatar.icons.${value.icon}`)} · {t(`avatar.colours.${value.colour}`)}
          </span>
        </p>
      </div>
      {/* With no name there are no initials, so everyone sees the plain grey person whatever the colour */}
      {value.icon === 'initials' && !initials && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('avatar.noName')}</p>}

      <p id={`${id}-pictures`} className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
        {t('avatar.picture')}
      </p>
      <div role="group" aria-labelledby={`${id}-pictures`} className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-7">
        {tiles.map((tile) => {
          const on = tile.id === value.icon
          return (
            <button
              key={tile.id}
              type="button"
              aria-pressed={on}
              aria-label={t(`avatar.icons.${tile.id}`)}
              disabled={disabled}
              onClick={() => onChange({ ...value, icon: tile.id })}
              className={`flex h-13 items-center justify-center rounded-xl font-display text-sm font-semibold transition disabled:cursor-wait ${
                on ? `${chosen} ${ring}` : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tile.path ? (
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={tile.path} />
                </svg>
              ) : (
                <span aria-hidden="true">
                  {initials ?? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0" />
                    </svg>
                  )}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <p id={`${id}-colours`} className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
        {t('avatar.colour')}
      </p>
      <div role="group" aria-labelledby={`${id}-colours`} className="mt-1 flex flex-wrap gap-1">
        {AVATAR_COLOURS.map((colour) => {
          const on = colour.id === value.colour
          return (
            <button
              key={colour.id}
              type="button"
              aria-pressed={on}
              aria-label={t(`avatar.colours.${colour.id}`)}
              disabled={disabled}
              onClick={() => onChange({ ...value, colour: colour.id })}
              className="flex size-11 items-center justify-center rounded-full disabled:cursor-wait"
            >
              <span aria-hidden="true" className={`size-7 rounded-full ${colour.swatch} ${on ? ring : ''}`} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
