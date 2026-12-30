import { apiFetch } from './api'
import type { Sport } from './activities'
import type { SessionAuthor } from './publicTracker'
import type { SessionType } from './tracker'

// Notes members leave on each other's shared sessions (Part 161; NoteEndpoints.cs in the API). They're for the members who
// can see the session, and have nothing to do with your own comments on a session, which nobody else ever gets.

export const NOTE_LENGTH = 300

export type Note = {
  id: number
  author: SessionAuthor // never an email
  text: string
  createdAt: string
  isYours: boolean
  canDelete: boolean // yours, or on your own session
}

// notesOn is false when the session's owner switched notes off, and then nobody can write
export type SessionNotes = { notesOn: boolean; canWrite: boolean; notes: Note[] }

export const getNotes = (sessionId: number) => apiFetch<SessionNotes>(`/api/sessions/${sessionId}/notes`)

export const leaveNote = (sessionId: number, text: string) =>
  apiFetch<Note>(`/api/sessions/${sessionId}/notes`, { method: 'POST', body: { text } })

export const deleteNote = (sessionId: number, noteId: number) =>
  apiFetch<void>(`/api/sessions/${sessionId}/notes/${noteId}`, { method: 'DELETE' })

// ----- Your mailbox -----

export type MailboxNote = {
  id: number
  author: SessionAuthor
  text: string
  createdAt: string
  isNew: boolean
  session: { id: number; title: string; type: SessionType; sport: Sport | null }
}

// The newest notes from others on all your sessions, and how many came since you last looked, on any device
export type Mailbox = { newCount: number; notes: MailboxNote[] }

export const getMailbox = () => apiFetch<Mailbox>('/api/notes')

// You've looked in your mailbox, up to this note
export const markNotesSeen = (noteId: number) => apiFetch<void>('/api/notes/seen', { method: 'POST', body: { noteId } })
