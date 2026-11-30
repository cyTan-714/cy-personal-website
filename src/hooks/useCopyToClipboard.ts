import { useEffect, useState } from 'react'

export type CopyStatus = 'idle' | 'copied' | 'failed'

// Copies text to the clipboard and remembers how it went.
// Used by the Contact page and by the Contact tile on the homepage.
export function useCopyToClipboard() {
  const [status, setStatus] = useState<CopyStatus>('idle')

  async function copy(text: string) {
    try {
      // The browser's clipboard. It only works on https:// pages and localhost.
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  // Two seconds after "Copied!" appears, hide it again. The function we return
  // is the cleanup: React runs it if status changes again or the component
  // goes away first, so an old timer never fires late.
  useEffect(() => {
    if (status !== 'copied') return
    const timer = setTimeout(() => setStatus('idle'), 2000)
    return () => clearTimeout(timer)
  }, [status])

  return { status, copy }
}
