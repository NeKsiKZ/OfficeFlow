import axios from 'axios'
import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { resolveLocalized } from '../../../i18n/localizedContent'
import { PageHeader } from '../../../components/ui/PageHeader'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { SortableTh } from '../../../components/ui/SortableTh'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { useClientPagination } from '../../../hooks/useClientPagination'
import { useConfirmDialog } from '../../../hooks/useConfirmDialog'
import { useTableSort } from '../../../hooks/useTableSort'
import { floorCount } from '../../../lib/tableSort'
import {
  DEFAULT_MAX_FLOOR,
  DEFAULT_MIN_FLOOR,
  SYSTEM_MAX_FLOOR,
  SYSTEM_MIN_FLOOR,
} from '../../spaces/floors'
import { useLocations } from '../hooks/useLocations'
import {
  createLocation,
  deleteLocation,
  resolveLocationImageUrl,
  updateLocation,
  uploadLocationImage,
} from '../locationsApi'
import type { Location } from '../types'

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: string[] }
      | undefined

    if (data?.errors?.length) {
      return data.errors.join(' ')
    }

    if (data?.message) {
      return data.message
    }

    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallback
}

export function LocationManager() {
  const { t, i18n } = useTranslation()
  const { confirm, dialog } = useConfirmDialog()
  const { locations, isLoading, error, refetch } = useLocations()
  const locationSortAccessors = useMemo(
    () => ({
      code: (location: Location) => location.code,
      name: (location: Location) =>
        resolveLocalized(location.nameEn, location.namePl, i18n.language),
      floors: (location: Location) =>
        floorCount(location.minFloorNumber, location.maxFloorNumber),
      auto: (location: Location) => location.autoConfirmReservations,
      spaces: (location: Location) => location.spaceCount,
      status: (location: Location) => (location.isActive ? 1 : 0),
    }),
    [i18n.language],
  )
  const { sortedItems: sortedLocations, sortKey, direction, requestSort } =
    useTableSort(locations, locationSortAccessors)
  const pagination = useClientPagination(sortedLocations)
  const [nameEn, setNameEn] = useState('')
  const [namePl, setNamePl] = useState('')
  const [code, setCode] = useState('')
  const [address, setAddress] = useState('')
  const [descriptionEn, setDescriptionEn] = useState('')
  const [descriptionPl, setDescriptionPl] = useState('')
  const [minFloor, setMinFloor] = useState(String(DEFAULT_MIN_FLOOR))
  const [maxFloor, setMaxFloor] = useState(String(DEFAULT_MAX_FLOOR))
  const [autoConfirm, setAutoConfirm] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [uploadingId, setUploadingId] = useState<string | null>(null)

  function resetForm() {
    setNameEn('')
    setNamePl('')
    setCode('')
    setAddress('')
    setDescriptionEn('')
    setDescriptionPl('')
    setMinFloor(String(DEFAULT_MIN_FLOOR))
    setMaxFloor(String(DEFAULT_MAX_FLOOR))
    setAutoConfirm(false)
    setEditingId(null)
    setIsFormOpen(false)
    setFormError(null)
  }

  function openCreateForm() {
    setEditingId(null)
    setNameEn('')
    setNamePl('')
    setCode('')
    setAddress('')
    setDescriptionEn('')
    setDescriptionPl('')
    setMinFloor(String(DEFAULT_MIN_FLOOR))
    setMaxFloor(String(DEFAULT_MAX_FLOOR))
    setAutoConfirm(false)
    setFormError(null)
    setIsFormOpen(true)
  }

  function startEdit(location: Location) {
    setEditingId(location.id)
    setNameEn(location.nameEn)
    setNamePl(location.namePl)
    setCode(location.code)
    setAddress(location.address ?? '')
    setDescriptionEn(location.descriptionEn ?? '')
    setDescriptionPl(location.descriptionPl ?? '')
    setMinFloor(String(location.minFloorNumber))
    setMaxFloor(String(location.maxFloorNumber))
    setAutoConfirm(location.autoConfirmReservations)
    setFormError(null)
    setIsFormOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setActionError(null)

    if (!nameEn.trim()) {
      setFormError(t('locations.nameEnRequired'))
      return
    }

    if (!namePl.trim()) {
      setFormError(t('locations.namePlRequired'))
      return
    }

    if (!editingId && !code.trim()) {
      setFormError(t('locations.nameCodeRequired'))
      return
    }

    const parsedMin = Number(minFloor)
    const parsedMax = Number(maxFloor)
    if (
      !Number.isInteger(parsedMin) ||
      !Number.isInteger(parsedMax) ||
      parsedMin < SYSTEM_MIN_FLOOR ||
      parsedMax > SYSTEM_MAX_FLOOR ||
      parsedMin > parsedMax
    ) {
      setFormError(
        t('locations.floorRangeInvalid', {
          min: SYSTEM_MIN_FLOOR,
          max: SYSTEM_MAX_FLOOR,
        }),
      )
      return
    }

    setIsSubmitting(true)
    try {
      if (editingId) {
        const current = locations.find((location) => location.id === editingId)
        await updateLocation(editingId, {
          nameEn: nameEn.trim(),
          namePl: namePl.trim(),
          address: address.trim() || null,
          descriptionEn: descriptionEn.trim() || null,
          descriptionPl: descriptionPl.trim() || null,
          isActive: current?.isActive ?? true,
          minFloorNumber: parsedMin,
          maxFloorNumber: parsedMax,
          autoConfirmReservations: autoConfirm,
        })
      } else {
        await createLocation({
          nameEn: nameEn.trim(),
          namePl: namePl.trim(),
          code: code.trim(),
          address: address.trim() || null,
          descriptionEn: descriptionEn.trim() || null,
          descriptionPl: descriptionPl.trim() || null,
          minFloorNumber: parsedMin,
          maxFloorNumber: parsedMax,
          autoConfirmReservations: autoConfirm,
        })
      }
      resetForm()
      refetch()
    } catch (err) {
      setFormError(
        getApiErrorMessage(
          err,
          editingId ? t('locations.updateFailed') : t('locations.createFailed'),
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleToggleActive(location: Location) {
    setActionError(null)
    try {
      await updateLocation(location.id, {
        nameEn: location.nameEn,
        namePl: location.namePl,
        address: location.address,
        descriptionEn: location.descriptionEn,
        descriptionPl: location.descriptionPl,
        isActive: !location.isActive,
        minFloorNumber: location.minFloorNumber,
        maxFloorNumber: location.maxFloorNumber,
        autoConfirmReservations: location.autoConfirmReservations,
      })
      refetch()
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('locations.updateFailed')))
    }
  }

  async function handleToggleAutoConfirm(location: Location) {
    setActionError(null)
    try {
      await updateLocation(location.id, {
        nameEn: location.nameEn,
        namePl: location.namePl,
        address: location.address,
        descriptionEn: location.descriptionEn,
        descriptionPl: location.descriptionPl,
        isActive: location.isActive,
        minFloorNumber: location.minFloorNumber,
        maxFloorNumber: location.maxFloorNumber,
        autoConfirmReservations: !location.autoConfirmReservations,
      })
      refetch()
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('locations.updateFailed')))
    }
  }

  async function handleUploadImage(location: Location, fileList: FileList | null) {
    if (!fileList?.[0]) {
      return
    }

    setUploadingId(location.id)
    setActionError(null)
    try {
      await uploadLocationImage(location.id, fileList[0])
      refetch()
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('locations.uploadFailed')))
    } finally {
      setUploadingId(null)
    }
  }

  async function handleDelete(location: Location) {
    const confirmed = await confirm({
      title: t('common.confirmDeleteTitle'),
      message: t('locations.deleteConfirm', {
        name: resolveLocalized(
          location.nameEn,
          location.namePl,
          i18n.language,
        ),
      }),
      confirmLabel: t('common.delete'),
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    setDeletingId(location.id)
    setActionError(null)
    try {
      await deleteLocation(location.id)
      if (editingId === location.id) {
        resetForm()
      }
      refetch()
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('locations.deleteFailed')))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ ADMIN / LOC ]"
        title={t('locations.manageTitle')}
        description={t('locations.manageDescription')}
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/" className="of-btn-ghost">
              {t('locations.backToLocations')}
            </Link>
            <button
              type="button"
              className={isFormOpen && !editingId ? 'of-btn-secondary' : 'of-btn-primary'}
              onClick={() => {
                if (isFormOpen && !editingId) {
                  resetForm()
                } else {
                  openCreateForm()
                }
              }}
            >
              {isFormOpen && !editingId
                ? t('common.cancel')
                : t('locations.addLocation')}
            </button>
          </div>
        }
      />

      {isFormOpen ? (
      <div className="of-enter-delayed pt-6">
        <form
          onSubmit={handleSubmit}
          className="of-grid-frame grid grid-cols-1 md:grid-cols-2"
        >
          <div className="of-grid-cell grid gap-4 p-5 md:col-span-2 md:grid-cols-2">
            <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-brand-600 md:col-span-2">
              {editingId
                ? t('locations.editLocation', { code })
                : t('locations.newLocation')}
            </p>
            <label className="block space-y-1.5">
              <span className="of-label">{t('common.nameEn')}</span>
              <input
                className="of-field"
                value={nameEn}
                onChange={(event) => setNameEn(event.target.value)}
                placeholder={t('locations.nameEnPlaceholder')}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="of-label">{t('common.namePl')}</span>
              <input
                className="of-field"
                value={namePl}
                onChange={(event) => setNamePl(event.target.value)}
                placeholder={t('locations.namePlPlaceholder')}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="of-label">{t('common.code')}</span>
              <input
                className="of-field"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder={t('locations.codePlaceholder')}
                disabled={editingId != null}
              />
            </label>
            <label className="block space-y-1.5 md:col-span-2">
              <span className="of-label">{t('locations.address')}</span>
              <input
                className="of-field"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder={t('locations.addressPlaceholder')}
              />
            </label>
            <label className="block space-y-1.5 md:col-span-2">
              <span className="of-label">{t('common.descriptionEn')}</span>
              <textarea
                className="of-field min-h-[5rem]"
                value={descriptionEn}
                onChange={(event) => setDescriptionEn(event.target.value)}
                placeholder={t('locations.descriptionEnPlaceholder')}
              />
            </label>
            <label className="block space-y-1.5 md:col-span-2">
              <span className="of-label">{t('common.descriptionPl')}</span>
              <textarea
                className="of-field min-h-[5rem]"
                value={descriptionPl}
                onChange={(event) => setDescriptionPl(event.target.value)}
                placeholder={t('locations.descriptionPlPlaceholder')}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="of-label">{t('locations.minFloor')}</span>
              <input
                type="number"
                className="of-field"
                value={minFloor}
                min={SYSTEM_MIN_FLOOR}
                max={SYSTEM_MAX_FLOOR}
                onChange={(event) => setMinFloor(event.target.value)}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="of-label">{t('locations.maxFloor')}</span>
              <input
                type="number"
                className="of-field"
                value={maxFloor}
                min={SYSTEM_MIN_FLOOR}
                max={SYSTEM_MAX_FLOOR}
                onChange={(event) => setMaxFloor(event.target.value)}
              />
            </label>
            <label className="flex items-center gap-3 md:col-span-2">
              <input
                type="checkbox"
                checked={autoConfirm}
                onChange={(event) => setAutoConfirm(event.target.checked)}
                className="h-4 w-4 accent-[color:var(--of-brand)]"
              />
              <span className="font-mono text-xs uppercase tracking-[0.12em]">
                {t('locations.autoConfirmCheckbox')}
              </span>
            </label>
            {formError ? (
              <p className="font-mono text-sm text-[color:var(--of-danger)] md:col-span-2">
                {formError}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2 md:col-span-2">
              <button
                type="submit"
                className="of-btn-accent"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? t('common.saving')
                  : editingId
                    ? t('common.saveChanges')
                    : t('locations.addLocation')}
              </button>
              {editingId ? (
                <button
                  type="button"
                  className="of-btn-ghost"
                  onClick={resetForm}
                >
                  {t('locations.cancelEdit')}
                </button>
              ) : (
                <button
                  type="button"
                  className="of-btn-ghost"
                  onClick={resetForm}
                >
                  {t('common.cancel')}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
      ) : null}

      <div className="pt-8">
        {actionError ? (
          <StatusBlock tone="error" title={t('common.actionFailed')}>
            {actionError}
          </StatusBlock>
        ) : null}

        {isLoading ? <LoadingBlock label={t('locations.loading')} /> : null}

        {error ? (
          <StatusBlock
            tone="error"
            title={t('locations.loadErrorTitleManage')}
            action={
              <button type="button" onClick={refetch} className="of-btn-primary">
                {t('common.tryAgain')}
              </button>
            }
          >
            {error}
          </StatusBlock>
        ) : null}

        {!isLoading && !error ? (
          <div className="of-grid-frame overflow-x-auto">
            <div className="of-grid-cell p-0">
              <table className="w-full min-w-[72rem] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[color:var(--of-separator)] font-mono text-[0.625rem] uppercase tracking-[0.14em] text-[color:var(--of-ink-secondary)]">
                    <th className="px-4 py-3 text-center font-medium">
                      {t('locations.image')}
                    </th>
                    <SortableTh
                      label={t('common.code')}
                      active={sortKey === 'code'}
                      direction={direction}
                      onClick={() => requestSort('code')}
                      align="center"
                    />
                    <SortableTh
                      label={t('common.name')}
                      active={sortKey === 'name'}
                      direction={direction}
                      onClick={() => requestSort('name')}
                      align="center"
                    />
                    <SortableTh
                      label={t('locations.floors')}
                      active={sortKey === 'floors'}
                      direction={direction}
                      onClick={() => requestSort('floors')}
                      align="center"
                    />
                    <SortableTh
                      label={t('locations.auto')}
                      active={sortKey === 'auto'}
                      direction={direction}
                      onClick={() => requestSort('auto')}
                      align="center"
                    />
                    <SortableTh
                      label={t('locations.spaces')}
                      active={sortKey === 'spaces'}
                      direction={direction}
                      onClick={() => requestSort('spaces')}
                      align="center"
                    />
                    <SortableTh
                      label={t('common.status')}
                      active={sortKey === 'status'}
                      direction={direction}
                      onClick={() => requestSort('status')}
                      align="center"
                    />
                    <th className="px-4 py-3 text-center font-medium">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.items.map((location) => (
                    <tr
                      key={location.id}
                      className="border-b border-[color:var(--of-separator-soft)]"
                    >
                      <td className="relative w-40 p-0">
                        <div
                          className="pointer-events-none invisible min-h-[6.5rem]"
                          aria-hidden
                        />
                        <div className="absolute inset-2 overflow-hidden border border-[color:var(--of-separator-soft)] bg-[color:var(--of-map-floor)]">
                          {location.imageUrl ? (
                            <img
                              src={resolveLocationImageUrl(location.imageUrl)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="of-hatch h-full w-full" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-xs">
                        {location.code}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="font-display font-medium">
                          {resolveLocalized(
                            location.nameEn,
                            location.namePl,
                            i18n.language,
                          )}
                        </div>
                        {location.address ? (
                          <div className="font-mono text-[0.625rem] text-[color:var(--of-ink-secondary)]">
                            {location.address}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-xs tabular-nums">
                        {location.minFloorNumber}…{location.maxFloorNumber}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={[
                            'inline-flex w-[3.25rem] justify-center',
                            location.autoConfirmReservations
                              ? 'of-stamp-brand'
                              : 'of-stamp',
                          ].join(' ')}
                        >
                          {location.autoConfirmReservations ? 'ON' : 'OFF'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-xs tabular-nums">
                        {location.spaceCount}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={[
                            'inline-flex w-[5.5rem] justify-center',
                            location.isActive ? 'of-stamp' : 'of-stamp-danger',
                          ].join(' ')}
                        >
                          {location.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="mx-auto grid w-fit grid-cols-[4.75rem_4.75rem_9.75rem_7.25rem_7.5rem_5.25rem] items-center gap-2 whitespace-nowrap">
                          <button
                            type="button"
                            className="of-btn-ghost w-full justify-center px-2 text-center"
                            onClick={() => startEdit(location)}
                          >
                            {t('common.edit')}
                          </button>
                          <Link
                            to={`/locations/${location.id}`}
                            className="of-btn-ghost w-full justify-center px-2 text-center"
                          >
                            {t('common.open')}
                          </Link>
                          <label className="of-btn-ghost w-full cursor-pointer justify-center px-2 text-center">
                            {uploadingId === location.id
                              ? t('locations.uploading')
                              : t('locations.uploadPhoto')}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              disabled={uploadingId === location.id}
                              onChange={(event) => {
                                void handleUploadImage(
                                  location,
                                  event.target.files,
                                )
                                event.target.value = ''
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            className="of-btn-ghost w-full justify-center px-2 text-center"
                            onClick={() => void handleToggleAutoConfirm(location)}
                          >
                            {location.autoConfirmReservations
                              ? t('locations.autoOff')
                              : t('locations.autoOn')}
                          </button>
                          <button
                            type="button"
                            className="of-btn-ghost w-full justify-center px-2 text-center"
                            onClick={() => void handleToggleActive(location)}
                          >
                            {location.isActive
                              ? t('locations.deactivate')
                              : t('locations.activate')}
                          </button>
                          <button
                            type="button"
                            className="of-btn-ghost w-full justify-center px-2 text-center text-[color:var(--of-danger)]"
                            disabled={deletingId === location.id}
                            onClick={() => void handleDelete(location)}
                          >
                            {deletingId === location.id
                              ? t('common.deleting')
                              : t('common.delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {!isLoading && !error && locations.length > 0 ? (
          <div className="mt-4">
            <PaginationBar
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              from={pagination.from}
              to={pagination.to}
              pageSize={pagination.pageSize}
              canGoPrev={pagination.canGoPrev}
              canGoNext={pagination.canGoNext}
              onPrev={pagination.goPrev}
              onNext={pagination.goNext}
              onPageSizeChange={pagination.setPageSize}
            />
          </div>
        ) : null}
      </div>

      {dialog}
    </section>
  )
}
