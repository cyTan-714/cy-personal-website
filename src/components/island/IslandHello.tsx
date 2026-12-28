import type { CSSProperties } from 'react'
import { Trans } from 'react-i18next'

// The name is its own component, so i18next never reads what a member typed as part of the sentence
const Name = ({ name }: { name: string }) => <b>{name}</b>

// About how wide the name is, in letters: a Chinese character is as wide as two
const letters = (name: string) => [...name].reduce((sum, letter) => sum + (letter > '\u2e7f' ? 2 : 1), 0)

// "Hi, Alex" on a small wooden board, or on the painted sign on computers (HelloSign, Part 139), where a long name
// is written smaller
export default function IslandHello({ name, sign = false }: { name: string; sign?: boolean }) {
  return (
    <h1 id={sign ? 'sign-hi' : undefined} className={sign ? 'sign-face' : 'island-hello sign-frame'} style={sign ? ({ '--letters': letters(name) } as CSSProperties) : undefined}>
      <Trans i18nKey="tracker.island.hello" components={{ name: <Name name={name} /> }} />
    </h1>
  )
}
