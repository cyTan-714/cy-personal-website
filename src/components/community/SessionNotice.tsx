import type { ReactNode } from 'react'
import type { KudosGiver } from '../../lib/feed'
import type { PublicSession, SessionAuthor } from '../../lib/publicTracker'
import { sessionTitle } from '../../lib/tracker'
import Dialog from '../Dialog'
import FeedCard from '../publicTracker/FeedCard'
import KudosButton from '../publicTracker/KudosButton'
import FeedAuthor from './FeedAuthor'
import KudosFrom from './KudosFrom'
import Notes from './Notes'

type Props = {
  session: PublicSession
  author?: SessionAuthor // whose it is, unless you're on their island
  isYours: boolean
  kudosFrom?: KudosGiver[] // on your own: who gave them, where the API says so
  write?: boolean // you came to leave a note
  onChange: (sessionId: number, change: Partial<PublicSession>) => void
  onClose: () => void
  children?: ReactNode // under it all
}

// One session, taken off the board: everything there is to see of it, its kudos, and the notes members left on it
export default function SessionNotice({ session, author, isYours, kudosFrom, write, onChange, onClose, children }: Props) {
  return (
    <Dialog wood sheet rise closeOnBackdrop title={sessionTitle(session)} onClose={onClose}>
      <div className="cream sea-opened">
        <FeedCard
          session={session}
          viewer="member"
          startOpen
          header={author && <FeedAuthor author={author} isYours={isYours} />}
          footer={
            kudosFrom ? (
              <KudosFrom givers={kudosFrom} />
            ) : (
              <KudosButton session={session} canGive={!isYours} onChange={(id, kudos) => onChange(id, { kudosCount: kudos.count, gaveKudos: kudos.gave })} />
            )
          }
        />
        {session.notesCount !== undefined && (
          <Notes sessionId={session.id} isYours={isYours} write={write} onCount={(notesCount) => onChange(session.id, { notesCount })} />
        )}
        {children}
      </div>
    </Dialog>
  )
}
