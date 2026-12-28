import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// A page's own buttons in the menu bar, before the language switch (Part 139: Home's coach's note and accent colour).
// They're drawn in the bar's empty spot (bar-tools in Navbar), a bit like @push and @stack in Blade. The bar only has
// room for them from 1280px.
export default function BarTools({ children }: { children: ReactNode }) {
  const [spot] = useState(() => document.getElementById('bar-tools'))
  return spot && createPortal(children, spot)
}
