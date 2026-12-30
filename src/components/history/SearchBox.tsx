import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SEARCH_MAX, wordsOf } from '../../lib/sessionSearch'

// How long after the last key the search starts
const PAUSE = 300 // milliseconds

type Props = {
  text: string // what's being searched for now, from the address
  onSearch: (text: string) => void
  label?: string // History's own words without these
  placeholder?: string
  autoFocus?: boolean // it opened because you tapped a button for it
}

// History's search box (Part 145), and the Community's. It searches by itself when you stop typing.
export default function SearchBox({ text, onSearch, label, placeholder, autoFocus = false }: Props) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [typed, setTyped] = useState(text)
  const [sent, setSent] = useState(text)
  // Typing Chinese goes through pinyin first, and "wotui" isn't what you're looking for yet
  const [composing, setComposing] = useState(false)
  const wanted = wordsOf(typed).join(' ')

  // The address changed by itself, like a tap on the History tab: show what it says
  const [known, setKnown] = useState(text)
  if (text !== known) {
    setKnown(text)
    if (text !== sent) {
      setTyped(text)
      setSent(text)
    }
  }

  const search = useEffectEvent((next: string) => {
    setSent(next)
    onSearch(next)
  })

  useEffect(() => {
    if (composing || wanted === sent) return
    const timer = setTimeout(() => search(wanted), PAUSE)
    return () => clearTimeout(timer)
  }, [wanted, sent, composing])

  function clear() {
    setTyped('')
    setSent('')
    onSearch('')
    inputRef.current?.focus()
  }

  return (
    // The keyboard's Search button only puts the keyboard away: the results are there already
    <form
      role="search"
      className="search-box"
      data-on={typed !== '' || undefined}
      onSubmit={(event) => {
        event.preventDefault()
        inputRef.current?.blur()
      }}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="ml-3.5 shrink-0">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={SEARCH_MAX}
        autoFocus={autoFocus}
        aria-label={label ?? t('tracker.sessions.search')}
        placeholder={placeholder ?? t('tracker.sessions.searchFor')}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
      />
      {typed !== '' && (
        <button type="button" onClick={clear} aria-label={t('tracker.sessions.clearSearch')} className="flex size-11 shrink-0 items-center justify-center">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="m7 7 10 10M17 7 7 17" />
          </svg>
        </button>
      )}
    </form>
  )
}
