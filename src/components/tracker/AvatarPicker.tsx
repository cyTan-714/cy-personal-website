import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AVATAR_COLOURS, AVATAR_ICONS, avatarKey, colourClasses, photoUrl, type AvatarChoice } from '../../lib/avatars'
import { initialsOf } from '../../lib/publicTracker'
import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = {
  value: AvatarChoice
  displayName: string | null // for the initials, the way everyone else will see them
  storedPhoto: string | null // the code of the photo you uploaded, offered as a choice
  disabled?: boolean
  onChange: (value: AvatarChoice) => void
  onPickFile: (file: File) => void // a photo was chosen to upload: the parent opens the crop window
  onRemovePhoto: () => void
}

const ring = 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900'
const idle = 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
const removeLink = 'inline-flex min-h-11 items-center font-medium text-red-700 hover:underline disabled:cursor-wait dark:text-red-400'
const keepLink = 'inline-flex min-h-11 items-center font-medium text-slate-700 hover:underline dark:text-slate-200'
const tileBase = 'relative flex h-13 items-center justify-center overflow-hidden rounded-xl font-display text-sm font-semibold transition disabled:cursor-wait'

const person = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
)

// The pictures and colours to choose from, with a preview of how it looks to everyone else: Upload a
// photo, the photo you uploaded before (if any), your initials and the icons. Used in Settings > Sharing
// and in the sheet from More, each with its own Save. The colours are for initials and icons only.
export default function AvatarPicker({ value, displayName, storedPhoto, disabled, onChange, onPickFile, onRemovePhoto }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  // Removing a photo can't be undone (it would have to be uploaded again), so it asks first
  const [confirmRemove, setConfirmRemove] = useState(false)
  const initials = initialsOf(displayName)
  const chosen = colourClasses(value.colour).circle
  const isPhoto = value.icon === 'photo'
  const tiles = [{ id: 'initials' as const, path: null }, ...AVATAR_ICONS]

  return (
    <div>
      <div className="flex items-center gap-4">
        <MemberAvatar name={displayName} avatar={avatarKey(value)} size="lg" />
        <p className="min-w-0">
          <span className="block truncate font-semibold text-slate-900 dark:text-white">{displayName ?? t('publicTracker.aMember')}</span>
          <span className="block text-sm text-slate-500 dark:text-slate-400">
            {isPhoto ? t('avatar.yourPhoto') : `${t(`avatar.icons.${value.icon}`)} · ${t(`avatar.colours.${value.colour}`)}`}
          </span>
        </p>
      </div>
      {/* With no name there are no initials, so everyone sees the plain grey person whatever the colour */}
      {value.icon === 'initials' && !initials && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('avatar.noName')}</p>}

      <p id={`${id}-pictures`} className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
        {t('avatar.picture')}
      </p>
      <div role="group" aria-labelledby={`${id}-pictures`} className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-7">
        {/* Opens the phone's photo picker (or the computer's files); the crop window comes next */}
        <button
          type="button"
          aria-label={t('avatar.upload')}
          disabled={disabled}
          onClick={() => fileInput.current?.click()}
          className={`${tileBase} border-2 border-dashed border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:border-slate-600 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white`}
        >
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Cleared, so choosing the same file again still counts as a change
            event.target.value = ''
            if (file) onPickFile(file)
          }}
        />
        {storedPhoto && (
          <button
            type="button"
            aria-pressed={isPhoto}
            aria-label={t('avatar.yourPhoto')}
            disabled={disabled}
            onClick={() => onChange({ ...value, icon: 'photo', photo: storedPhoto })}
            className={`${tileBase} ${isPhoto ? ring : ''} bg-slate-100 dark:bg-slate-800`}
          >
            <img src={photoUrl(storedPhoto)} alt="" className="absolute inset-0 size-full object-cover" />
          </button>
        )}
        {tiles.map((tile) => {
          const on = tile.id === value.icon
          return (
            <button
              key={tile.id}
              type="button"
              aria-pressed={on}
              aria-label={t(`avatar.icons.${tile.id}`)}
              disabled={disabled}
              onClick={() => onChange({ icon: tile.id, colour: value.colour })}
              className={`${tileBase} ${on ? `${chosen} ${ring}` : idle}`}
            >
              {tile.path ? (
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={tile.path} />
                </svg>
              ) : (
                <span aria-hidden="true">{initials ?? person}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* A photo has no colour, so the colours only show for initials and icons */}
      {!isPhoto && (
        <>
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
        </>
      )}

      {storedPhoto && (
        <p className="mt-4 flex flex-wrap items-center gap-x-3 text-sm text-slate-500 dark:text-slate-400">
          {confirmRemove ? t('avatar.removeConfirm') : t('avatar.photoKept')}
          {confirmRemove ? (
            <span className="inline-flex gap-3">
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setConfirmRemove(false)
                  onRemovePhoto()
                }}
                className={removeLink}
              >
                {t('avatar.removeYes')}
              </button>
              <button type="button" onClick={() => setConfirmRemove(false)} className={keepLink}>
                {t('avatar.removeNo')}
              </button>
            </span>
          ) : (
            <button type="button" disabled={disabled} onClick={() => setConfirmRemove(true)} className={removeLink}>
              {t('avatar.removePhoto')}
            </button>
          )}
        </p>
      )}
    </div>
  )
}
