import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../lib/api'
import {
  GRADE_SYSTEMS,
  createPlace,
  updatePlace,
  type GradeSystem,
  type PlaceDetail,
  type PlaceListItem,
} from '../../lib/tracker'
import Dialog from '../Dialog'
import { accentButton, choiceButton, choiceChosen, choiceIdle } from '../buttonStyles'
import { fieldHint, fieldLabel, formError, textInput } from '../formStyles'

type Props = {
  place?: PlaceListItem // a place you added, to change; left out to add a new one
  initialName?: string // what you searched for, as the new place's name
  onSaved: (place: PlaceDetail) => void
  onExisting?: (placeId: number) => void // it was there already: same name and branch
  board?: boolean // a wooden board, on the painted pages and over another board
  onClose: () => void
}

// A plain http or https address. The API checks links properly; this catches typos early.
const LINK = /^https?:\/\/\S+$/i

// Adds a bouldering place, or changes one you added. Places are public, so the form says so.
export default function PlaceDialog({ place, initialName = '', onSaved, onExisting, board, onClose }: Props) {
  const { t } = useTranslation()
  const formId = useId()
  const [name, setName] = useState(place?.name ?? initialName)
  const [branch, setBranch] = useState(place?.branch ?? '')
  const [area, setArea] = useState(place?.area ?? '')
  const [gradeSystem, setGradeSystem] = useState<GradeSystem | null>(place?.gradeSystem ?? null)
  const [website, setWebsite] = useState(place?.website ?? '')
  const [mapUrl, setMapUrl] = useState(place?.mapUrl ?? '')
  // A message for each field that needs fixing, by the field's name in the API ("name", "website"…)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function check() {
    const found: Record<string, string> = {}
    if (name.trim() === '') found.name = t('tracker.places.form.nameMissing')
    if (area.trim() === '') found.area = t('tracker.places.form.areaMissing')
    if (gradeSystem === null) found.gradeSystem = t('tracker.places.form.gradingMissing')
    if (website.trim() !== '' && !LINK.test(website.trim())) found.website = t('tracker.places.form.linkInvalid')
    if (mapUrl.trim() !== '' && !LINK.test(mapUrl.trim())) found.mapUrl = t('tracker.places.form.linkInvalid')
    return found
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = check()
    setErrors(found)
    setSaveError(null)
    if (Object.keys(found).length > 0 || gradeSystem === null) return

    const body = {
      name: name.trim(),
      branch: branch.trim() || null,
      area: area.trim(),
      gradeSystem,
      website: website.trim() || null,
      mapUrl: mapUrl.trim() || null,
    }
    setSaving(true)
    try {
      onSaved(place ? await updatePlace(place.id, body) : await createPlace(body))
    } catch (err) {
      // 409: the place is in the list already, so the parent can simply pick that one
      if (err instanceof ApiError && err.status === 409 && typeof err.problem?.placeId === 'number' && onExisting) {
        onExisting(err.problem.placeId)
        return
      }
      // The API's own checks name the field they're about, like { "errors": { "website": [...] } }
      const fieldErrors = err instanceof ApiError ? err.problem?.errors : undefined
      if (fieldErrors) {
        setErrors(Object.fromEntries(Object.entries(fieldErrors).map(([field, messages]) => [field, messages[0] ?? ''])))
      } else {
        setSaveError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setSaving(false)
    }
  }

  // The bits every text field shares: its id, its error message and the screen-reader links to both
  function fieldProps(field: string) {
    return {
      id: `${formId}-${field}`,
      'aria-invalid': errors[field] ? true : undefined,
      'aria-describedby': errors[field] ? `${formId}-${field}-error` : undefined,
      className: textInput,
    }
  }

  function errorFor(field: string) {
    return errors[field] ? (
      <p id={`${formId}-${field}-error`} className={`mt-1.5 ${formError}`}>
        {errors[field]}
      </p>
    ) : null
  }

  const optional = <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>

  return (
    <Dialog
      board={board}
      sheet={board}
      title={place ? t('tracker.places.form.editTitle') : t('tracker.places.form.addTitle')}
      onClose={onClose}
      footer={
        <button type="submit" form={formId} disabled={saving} className={`${accentButton} w-full`}>
          {saving ? t('tracker.places.form.saving') : t('tracker.places.form.save')}
        </button>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor={`${formId}-name`} className={fieldLabel}>
            {t('tracker.places.form.name')}
          </label>
          <input
            {...fieldProps('name')}
            type="text"
            maxLength={60}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('tracker.places.form.namePlaceholder')}
          />
          {errorFor('name')}
        </div>

        <div>
          <label htmlFor={`${formId}-branch`} className={fieldLabel}>
            {t('tracker.places.form.branch')} {optional}
          </label>
          <input
            {...fieldProps('branch')}
            type="text"
            maxLength={60}
            autoComplete="off"
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
            placeholder={t('tracker.places.form.branchPlaceholder')}
          />
          {errorFor('branch')}
        </div>

        <div>
          <label htmlFor={`${formId}-area`} className={fieldLabel}>
            {t('tracker.places.form.area')}
          </label>
          <input
            {...fieldProps('area')}
            type="text"
            maxLength={60}
            autoComplete="off"
            value={area}
            onChange={(event) => setArea(event.target.value)}
            placeholder={t('tracker.places.form.areaPlaceholder')}
          />
          {errorFor('area')}
        </div>

        <fieldset aria-describedby={`${formId}-grading-hint`}>
          <legend className={fieldLabel}>{t('tracker.places.form.grading')}</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {GRADE_SYSTEMS.map((system) => (
              <button
                key={system}
                type="button"
                aria-pressed={gradeSystem === system}
                onClick={() => setGradeSystem(system)}
                className={`${choiceButton} ${gradeSystem === system ? choiceChosen : choiceIdle}`}
              >
                {t(`tracker.grading.${system}`)}
              </button>
            ))}
          </div>
          <p id={`${formId}-grading-hint`} className={fieldHint}>
            {t(`tracker.grading.hint.${gradeSystem ?? 'none'}`)}
          </p>
          {errorFor('gradeSystem')}
        </fieldset>

        <div>
          <label htmlFor={`${formId}-website`} className={fieldLabel}>
            {t('tracker.places.form.website')} {optional}
          </label>
          <input
            {...fieldProps('website')}
            type="url"
            inputMode="url"
            maxLength={300}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder="https://"
          />
          {errorFor('website')}
        </div>

        <div>
          <label htmlFor={`${formId}-mapUrl`} className={fieldLabel}>
            {t('tracker.places.form.mapUrl')} {optional}
          </label>
          <input
            {...fieldProps('mapUrl')}
            type="url"
            inputMode="url"
            maxLength={300}
            autoComplete="off"
            value={mapUrl}
            onChange={(event) => setMapUrl(event.target.value)}
            placeholder="https://maps.app.goo.gl/…"
          />
          {errorFor('mapUrl')}
        </div>

        <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.places.form.publicNote')}</p>
        {saveError && (
          <p role="alert" className={formError}>
            {saveError}
          </p>
        )}
      </form>
    </Dialog>
  )
}
