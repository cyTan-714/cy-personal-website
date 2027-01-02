import { useTranslation } from 'react-i18next'
import type { LogPlace } from '../../lib/island/kinds'
import Dialog from '../Dialog'
import StartChoices from './StartChoices'

type Props = {
  place: LogPlace
  onClose: () => void
}

// Log at a place on Home's island: what you do there, in a sheet that slides up over the island (a pop-up on
// wider screens). Starting a session opens its logging screen, which closes this. The Log tab has a page of its own,
// with everything (LogStart).
export default function StartSheet({ place, onClose }: Props) {
  const { t } = useTranslation()
  return (
    <Dialog sheet title={t(`tracker.island.names.${place}`)} onClose={onClose}>
      <StartChoices place={place} />
    </Dialog>
  )
}
