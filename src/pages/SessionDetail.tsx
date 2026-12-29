import { useParams } from 'react-router'
import SessionStop from '../components/session/SessionStop'
import { useOwnSession } from '../hooks/useOwnSession'

// One of your saved sessions. What the page does is in useOwnSession, and how it looks in SessionStop.
export default function SessionDetail() {
  const { id } = useParams()
  return <SessionStop own={useOwnSession(Number(id))} />
}
