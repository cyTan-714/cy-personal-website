import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { ApiError } from '../lib/api'
import {
  addComment,
  deleteComment,
  deleteSession,
  formatKg,
  getSession,
  isOnFoot,
  setSessionVisibility,
  type SessionDetail,
  type SessionRecord,
  type Visibility,
} from '../lib/tracker'
import { usePageMeta } from './usePageMeta'
import { useSessionRoute } from './useSessionRoute'
import { useStartSession } from './useStartSession'

export type OwnSession = ReturnType<typeof useOwnSession>

// One of your own sessions and everything its page can do with it. The page has two layouts, one for phones and tablets
// and one for computers, and both work with this, so they can't get out of step.
export function useOwnSession(sessionId: number) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  // Opened from History: back to the same search, kind and month there
  const history = `/dashboard/sessions${(useLocation().state as { history?: string } | null)?.history ?? ''}`
  const validId = Number.isInteger(sessionId) && sessionId > 0
  const [session, setSession] = useState<SessionDetail | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [visibilityStatus, setVisibilityStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [visibilityError, setVisibilityError] = useState<string | null>(null)
  const [comment, setComment] = useState('')
  const [commenting, setCommenting] = useState(false)
  const [commentError, setCommentError] = useState<string | null>(null)
  const [confirmComment, setConfirmComment] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const { startActivity, startingActivity } = useStartSession() // Add details on an "I trained today"
  usePageMeta({ title: session?.title ?? t('tracker.session.title') })
  // A run's or hike's route (map, elevation and splits), once the session says it has one
  const { state: route, retry: retryRoute } = useSessionRoute(sessionId, Boolean(session?.hasRoute) && isOnFoot(session?.type ?? 'gym'))

  useEffect(() => {
    if (!validId) return
    let cancelled = false
    getSession(sessionId)
      .then((loaded) => {
        if (!cancelled) setSession(loaded)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setNotFound(true)
        else setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, validId])

  // "+2.5 kg on your best", or "+1 rep at your best weight"
  function recordGain(record: SessionRecord) {
    const kg = Math.round((record.weightKg - record.previousWeightKg) * 100) / 100
    return kg > 0
      ? t('tracker.log.recordKg', { value: formatKg(kg) })
      : t('tracker.log.recordReps', { count: record.reps - record.previousReps })
  }

  // The change shows straight away, and goes back if the server says no
  async function changeVisibility(current: SessionDetail, next: Visibility) {
    if (next === current.visibility) return
    setSession({ ...current, visibility: next })
    setVisibilityStatus('saving')
    setVisibilityError(null)
    try {
      await setSessionVisibility(current.id, next)
      setVisibilityStatus('saved')
    } catch (err) {
      setSession(current)
      setVisibilityStatus('idle')
      setVisibilityError(err instanceof Error ? err.message : String(err))
    }
  }

  async function submitComment(current: SessionDetail) {
    const text = comment.trim()
    if (text === '') return
    setCommenting(true)
    setCommentError(null)
    try {
      const added = await addComment(current.id, text)
      setSession((latest) => latest && { ...latest, comments: [...latest.comments, added] })
      setComment('')
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : String(err))
    } finally {
      setCommenting(false)
    }
  }

  async function removeComment(current: SessionDetail, commentId: number) {
    setCommentError(null)
    try {
      await deleteComment(current.id, commentId)
      setSession((latest) => latest && { ...latest, comments: latest.comments.filter((item) => item.id !== commentId) })
      setConfirmComment(null)
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : String(err))
    }
  }

  async function remove(current: SessionDetail) {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteSession(current.id)
      // The same search, but no longer with this session on the board
      const [path, query] = history.split('?')
      const params = new URLSearchParams(query)
      params.delete('session')
      navigate(`${path}?${params}`)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : String(err))
      setDeleting(false)
    }
  }

  return {
    session,
    missing: !validId || notFound,
    loadError,
    history,
    route,
    retryRoute,
    recordGain,
    visibilityStatus,
    visibilityError,
    changeVisibility,
    comment,
    setComment,
    commenting,
    commentError,
    submitComment,
    confirmComment,
    setConfirmComment,
    removeComment,
    confirmDelete,
    setConfirmDelete,
    deleting,
    deleteError,
    remove,
    startActivity,
    startingActivity,
  }
}
