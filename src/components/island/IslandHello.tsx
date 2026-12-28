import { Trans } from 'react-i18next'

// The name is its own component, so i18next never reads what a member typed as part of the sentence
const Name = ({ name }: { name: string }) => <b>{name}</b>

// "Hi, Alex" on a small wooden board
export default function IslandHello({ name }: { name: string }) {
  return (
    <h1 className="island-hello sign-frame">
      <Trans i18nKey="tracker.island.hello" components={{ name: <Name name={name} /> }} />
    </h1>
  )
}
