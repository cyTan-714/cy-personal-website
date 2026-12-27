import { useTranslation } from 'react-i18next'
import type { IslandPlace } from '../../lib/tracker'
import Dialog from '../Dialog'
import StartChoices from './StartChoices'

type Props = {
  place?: IslandPlace // opened from a place on the island: only what you do there
  onClose: () => void
}

// The Log tab's sheet: it slides up over the page you're on (a pop-up on wider screens), so starting
// a session doesn't take you anywhere first. Starting one opens its logging screen, which closes this.
export default function StartSheet({ place, onClose }: Props) {
  const { t } = useTranslation()
  return (
    <Dialog sheet title={place ? t(`tracker.island.names.${place}`) : t('tracker.start.title')} onClose={onClose}>
      <StartChoices headingLevel={3} place={place} />
    </Dialog>
  )
}
