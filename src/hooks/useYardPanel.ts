import { useState } from 'react'

// What you opened on the yard's board, beside the exercise itself
export type YardOpen = {
  changing: number | null // a done set you tapped to change
  panel: 'note' | 'remove' | 'sure' | null // the note's field, what to remove, or are you sure
}

const CLOSED: YardOpen = { changing: null, panel: null }

// It belongs to one exercise: moving to another one closes it
export function useYardPanel(exerciseId: number | undefined) {
  const [kept, setKept] = useState({ ...CLOSED, exerciseId })
  const { changing, panel } = kept.exerciseId === exerciseId ? kept : CLOSED
  const shown: YardOpen = { changing, panel }
  return [shown, (change: Partial<YardOpen>) => setKept({ ...shown, ...change, exerciseId })] as const
}
