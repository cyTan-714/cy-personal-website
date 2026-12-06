import { useTranslation } from 'react-i18next'
import Dialog from '../Dialog'
import StartChoices from './StartChoices'

type Props = {
  onClose: () => void
}

// The Log tab's sheet: it slides up over the page you're on (a pop-up on wider screens), so starting
// a session doesn't take you anywhere first. Starting one opens its logging screen, which closes this.
export default function StartSheet({ onClose }: Props) {
  const { t } = useTranslation()
  return (
    <Dialog sheet title={t('tracker.start.title')} onClose={onClose}>
      <StartChoices headingLevel={3} />
    </Dialog>
  )
}
