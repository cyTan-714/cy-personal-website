import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import BackLink from '../components/BackLink'
import Dialog from '../components/Dialog'
import PageHeader from '../components/PageHeader'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import MemberAvatar from '../components/publicTracker/MemberAvatar'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatJoinDate, memberName, type Member, type MembersList } from '../lib/accounts'
import { ApiError, apiFetch } from '../lib/api'
import { photoCode } from '../lib/avatars'

const sectionHeading = 'mb-1.5 font-sans text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400'

type WaitingCardProps = {
  member: Member
  busy: boolean
  onApprove: () => void
  onReject: () => void
}

// Someone who confirmed their email and is waiting: who they are, what they wrote, and the two buttons
function WaitingCard({ member, busy, onApprove, onReject }: WaitingCardProps) {
  const { t } = useTranslation()
  return (
    <li className={`${plainTile} p-4 sm:p-5`}>
      <div className="flex items-start gap-3">
        <MemberAvatar name={member.displayName} avatar={member.avatar} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="font-semibold text-slate-900 dark:text-white">{memberName(member)}</p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400">
              {t('accounts.members.signedUp', { date: formatJoinDate(member.createdAt) })}
            </p>
          </div>
          <p className="text-[13px] break-words text-slate-500 dark:text-slate-400">{member.email}</p>
        </div>
      </div>
      <figure className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
        <figcaption className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('accounts.howYouKnowMe')}</figcaption>
        <blockquote className="mt-1 whitespace-pre-line text-slate-800 dark:text-slate-200">
          {member.howYouKnowMe || t('accounts.members.nothingWritten')}
        </blockquote>
      </figure>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:justify-end">
        <button type="button" onClick={onReject} disabled={busy} className={`${secondaryButton} justify-center disabled:opacity-60`}>
          {t('accounts.members.reject')}
        </button>
        <button type="button" onClick={onApprove} disabled={busy} className={`${accentButton} disabled:cursor-wait`}>
          {t('accounts.members.approve')}
        </button>
      </div>
    </li>
  )
}

// The owner's Members page: sign-ups waiting to be let in, then everyone already in. RequireOwner (in
// App.tsx) only lets the owner open it, and the API answers 403 to anyone else.
export default function Members() {
  const { t } = useTranslation()
  usePageMeta({ title: t('accounts.members.title') })
  const [list, setList] = useState<MembersList | null>(null)
  const [error, setError] = useState<string | null>(null)
  // The account whose button was just pressed, while the API answers
  const [busyId, setBusyId] = useState<string | null>(null)
  // The account in the "Reject?" dialog
  const [rejecting, setRejecting] = useState<Member | null>(null)
  // The member in the "Remove photo?" dialog
  const [removingPhoto, setRemovingPhoto] = useState<Member | null>(null)

  const load = useCallback(() => apiFetch<MembersList>('/api/members'), [])

  useEffect(() => {
    let cancelled = false
    load()
      .then((result) => {
        if (!cancelled) setList(result)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [load])

  // Approve, reject or remove a photo, then fetch the list again so it shows what the API now has. A
  // photo that's already gone answers 404, which is what we wanted anyway.
  async function act(member: Member, action: 'approve' | 'reject' | 'photo') {
    setError(null)
    setBusyId(member.id)
    try {
      const path = `/api/members/${encodeURIComponent(member.id)}/${action}`
      if (action === 'photo') {
        await apiFetch(path, { method: 'DELETE' }).catch((err: unknown) => {
          if (!(err instanceof ApiError && err.status === 404)) throw err
        })
      } else {
        await apiFetch(path, { method: 'POST' })
      }
      setRejecting(null)
      setRemovingPhoto(null)
      setList(await load())
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/more">{t('tracker.tabs.more')}</BackLink>
      <PageHeader title={t('accounts.members.title')} intro={t('accounts.members.intro')} />

      {error && (
        <p role="alert" className={formError}>
          {error}
        </p>
      )}

      {!list && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('accounts.members.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {list && (
        <>
          <section aria-labelledby="members-waiting">
            <h2 id="members-waiting" className={sectionHeading}>
              {t('accounts.members.waiting', { count: list.waiting.length })}
            </h2>
            {list.waiting.length === 0 ? (
              <p className={`${plainTile} p-4 text-slate-500 dark:text-slate-400`}>{t('accounts.members.nobodyWaiting')}</p>
            ) : (
              <ul className="space-y-3">
                {list.waiting.map((member) => (
                  <WaitingCard
                    key={member.id}
                    member={member}
                    busy={busyId === member.id}
                    onApprove={() => act(member, 'approve')}
                    onReject={() => setRejecting(member)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="members-approved">
            <h2 id="members-approved" className={sectionHeading}>
              {t('accounts.members.approved', { count: list.approved.length })}
            </h2>
            <ul className="desk-slab divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {list.approved.map((member) => (
                <li key={member.id} className="flex min-h-15 items-center gap-3 py-2.5">
                  <MemberAvatar name={member.displayName} avatar={member.avatar} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 font-medium text-slate-900 dark:text-white">
                      {memberName(member)}
                      {member.isOwner && (
                        <span className="rounded-full bg-slate-100 px-2 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {t('accounts.members.you')}
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[13px] text-slate-500 dark:text-slate-400">{member.email}</span>
                    {/* Only an uploaded photo can be removed: icons and initials give nothing away */}
                    {photoCode(member.avatar) && (
                      <button
                        type="button"
                        onClick={() => setRemovingPhoto(member)}
                        className="-my-2 inline-flex min-h-11 items-center text-[13px] font-semibold text-red-700 hover:underline dark:text-red-400"
                      >
                        {t('accounts.members.removePhoto')}
                      </button>
                    )}
                  </span>
                  {member.approvedAt && (
                    <span className="shrink-0 text-[13px] text-slate-500 dark:text-slate-400">{formatJoinDate(member.approvedAt)}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {rejecting && (
        <Dialog
          sheet
          title={t('accounts.members.rejectTitle', { name: memberName(rejecting) })}
          onClose={() => setRejecting(null)}
          footer={
            <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button type="button" onClick={() => setRejecting(null)} className={`${secondaryButton} justify-center`}>
                {t('accounts.members.cancel')}
              </button>
              <button
                type="button"
                onClick={() => act(rejecting, 'reject')}
                disabled={busyId === rejecting.id}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-red-700 px-4.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500 dark:hover:bg-red-400"
              >
                {t('accounts.members.reject')}
              </button>
            </div>
          }
        >
          <p>{t('accounts.members.rejectText')}</p>
          {/* The page's own error line is behind the dialog, so a failed reject shows here too */}
          {error && (
            <p role="alert" className={`mt-3 ${formError}`}>
              {error}
            </p>
          )}
        </Dialog>
      )}

      {removingPhoto && (
        <Dialog
          sheet
          title={t('accounts.members.removePhotoTitle', { name: memberName(removingPhoto) })}
          onClose={() => setRemovingPhoto(null)}
          footer={
            <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button type="button" onClick={() => setRemovingPhoto(null)} className={`${secondaryButton} justify-center`}>
                {t('accounts.members.cancel')}
              </button>
              <button
                type="button"
                onClick={() => act(removingPhoto, 'photo')}
                disabled={busyId === removingPhoto.id}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-red-700 px-4.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500 dark:hover:bg-red-400"
              >
                {t('accounts.members.removePhoto')}
              </button>
            </div>
          }
        >
          <div className="flex items-center gap-4">
            <MemberAvatar name={removingPhoto.displayName} avatar={removingPhoto.avatar} size="lg" />
            <p>{t('accounts.members.removePhotoText')}</p>
          </div>
          {error && (
            <p role="alert" className={`mt-3 ${formError}`}>
              {error}
            </p>
          )}
        </Dialog>
      )}
    </div>
  )
}
