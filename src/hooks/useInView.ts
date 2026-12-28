import { useEffect, useState, type RefObject } from 'react'

// Whether you can see an element right now (at least a fifth of it), and whether you ever have on this visit
export function useInView(ref: RefObject<Element | null>) {
  const [visible, setVisible] = useState(false)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting)
        if (entry.isIntersecting) setSeen(true)
      },
      { threshold: 0.2 },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])

  return { visible, seen }
}
