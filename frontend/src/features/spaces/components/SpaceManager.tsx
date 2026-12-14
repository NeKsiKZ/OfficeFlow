import axios from 'axios'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../../components/ui/PageHeader'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { SortableTh } from '../../../components/ui/SortableTh'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { useClientPagination } from '../../../hooks/useClientPagination'
import { useConfirmDialog } from '../../../hooks/useConfirmDialog'
import { useTableSort } from '../../../hooks/useTableSort'
import {
  filterSpaces,
  type ManageSpaceFilters,
} from '../filterSpaces'
import { LocationSelect } from '../../locations/components/LocationSelect'
import { useLocations } from '../../locations/hooks/useLocations'
import { buildFloorRange, clampFloor, formatFloorLabel } from '../floors'
import { useSpaces } from '../hooks/useSpaces'
import { createSpace, deleteSpace } from '../spacesApi'
import {
  formatSpaceRate,
  getSpaceTypeLabel,
  SpaceType,
  type Space,
  type SpaceType as SpaceTypeValue,
} from '../types'
import { ManageSpaceFilterBar } from './ManageSpaceFilterBar'

function getApiErrorMessage(
  error: unknown,
  fallback: string,
  networkError: string,
): string {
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

    if (error.code === 'ERR_NETWORK') {
      return networkError
    }

    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallback
}

function buildSpaceCode(name: string, type: SpaceTypeValue): string {
  const prefix =
    type === SpaceType.Desk ? 'DSK' : type === SpaceType.Room ? 'RM' : 'PRK'
  const slug = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 12)
  const suffix = Date.now().toString(36).slice(-4).toUpperCase()

  return `${prefix}-${slug || 'SPACE'}-${suffix}`
}

export function SpaceManager() {
  const { t } = useTranslation()
  const { confirm, dialog } = useConfirmDialog()
  const { locations } = useLocations(true)
  const [locationId, setLocationId] = useState('')
  const { spaces, isLoading, error, refetch } = useSpaces(
    locationId ? { locationId } : {},
  )
  const [filters, setFilters] = useState<ManageSpaceFilters>({})
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState<SpaceTypeValue>(SpaceType.Desk)
  const [price, setPrice] = useState('')
  const [floorNumber, setFloorNumber] = useState(1)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (!locationId && locations.length > 0) {
      setLocationId(locations[0].id)
    }
  }, [locationId, locations])

  const selectedLocation = useMemo(
    () => locations.find((location) => location.id === locationId) ?? null,
    [locations, locationId],
  )

  const floorOptions = useMemo(
    () =>
      selectedLocation
        ? buildFloorRange(
            selectedLocation.minFloorNumber,
            selectedLocation.maxFloorNumber,
          )
        : [0, 1, 2],
    [selectedLocation],
  )

  useEffect(() => {
    if (!selectedLocation) {
      return
    }

    setFloorNumber((current) =>
      clampFloor(
        current,
        selectedLocation.minFloorNumber,
        selectedLocation.maxFloorNumber,
      ),
    )
  }, [selectedLocation])

  const filteredSpaces = useMemo(
    () => filterSpaces(spaces, filters),
    [spaces, filters],
  )
  const spaceSortAccessors = useMemo(
    () => ({
      name: (space: Space) => space.name,
      code: (space: Space) => space.code,
      type: (space: Space) => space.type,
      price: (space: Space) =>
        space.hourlyRate ?? space.monthlySubscriptionRate ?? 0,
      status: (space: Space) => (space.isActive ? 1 : 0),
    }),
    [],
  )
  const { sortedItems: sortedSpaces, sortKey, direction, requestSort } =
    useTableSort(filteredSpaces, spaceSortAccessors)
  const pagination = useClientPagination(sortedSpaces)

  function resetForm() {
    setName('')
    setType(SpaceType.Desk)
    setPrice('')
    setFloorNumber(1)
    setFormError(null)
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setActionError(null)

    const parsedPrice = Number(price)
    if (!name.trim()) {
      setFormError(t('spaces.nameRequired'))
      return
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError(t('spaces.pricePositive'))
      return
    }

    if (!locationId) {
      setFormError(t('spaces.selectLocationFirst'))
      return
    }

    const code = buildSpaceCode(name, type)
    setIsSubmitting(true)

    try {
      await createSpace({
        locationId,
        name: name.trim(),
        code,
        type,
        hourlyRate:
          type === SpaceType.Desk || type === SpaceType.ParkingSpace
            ? parsedPrice
            : null,
        monthlySubscriptionRate: type === SpaceType.Room ? parsedPrice : null,
        areaSquareMeters: type === SpaceType.Room ? 25 : null,
        capacity: type === SpaceType.Room ? 4 : null,
        spotNumber: type === SpaceType.ParkingSpace ? code : null,
        currency: 'PLN',
        floorNumber,
      })

      resetForm()
      setIsFormOpen(false)
      refetch()
    } catch (err) {
      setFormError(
        getApiErrorMessage(
          err,
          t('spaces.createFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(id: string, spaceName: string) {
    const confirmed = await confirm({
      title: t('common.confirmDeleteTitle'),
      message: t('spaces.deleteConfirm', { name: spaceName }),
      confirmLabel: t('common.delete'),
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    setActionError(null)
    setDeletingId(id)

    try {
      await deleteSpace(id)
      refetch()
    } catch (err) {
      setActionError(
        getApiErrorMessage(
          err,
          t('spaces.deleteFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        index="[04]"
        title={t('spaces.manageTitle')}
        description={t('spaces.manageDescription')}
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/manage-floor-plan" className="of-btn-secondary">
              {t('spaces.floorPlanEditor')}
            </Link>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen((open) => !open)
                setFormError(null)
              }}
              className={isFormOpen ? 'of-btn-secondary' : 'of-btn-primary'}
            >
              {isFormOpen ? t('common.cancel') : t('spaces.addSpace')}
            </button>
          </div>
        }
      />

      <label className="block max-w-md space-y-1.5">
        <span className="of-label">{t('common.location')}</span>
        <LocationSelect
          locations={locations}
          value={locationId}
          onChange={setLocationId}
        />
      </label>

      {isFormOpen ? (
        <form
          onSubmit={handleCreate}
          className="of-enter-delayed space-y-4 border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-5"
          style={{ transformOrigin: 'top right' }}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="of-label">{t('common.name')}</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="of-field"
                placeholder={t('spaces.namePlaceholder')}
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="of-label">{t('common.type')}</span>
              <select
                value={type}
                onChange={(event) => {
                  const next = Number(event.target.value) as SpaceTypeValue
                  setType(next)
                  setFloorNumber(next === SpaceType.ParkingSpace ? 0 : 1)
                }}
                className="of-field"
              >
                <option value={SpaceType.Desk}>{t('common.desk')}</option>
                <option value={SpaceType.Room}>{t('common.room')}</option>
                <option value={SpaceType.ParkingSpace}>{t('common.parking')}</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="of-label">
                {type === SpaceType.Room
                  ? t('spaces.priceMonth')
                  : t('spaces.priceHour')}
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className="of-field"
                placeholder="0.00"
                required
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-3">
              <span className="of-label">{t('common.floor')}</span>
              <select
                value={floorNumber}
                onChange={(event) => setFloorNumber(Number(event.target.value))}
                className="of-field"
              >
                {floorOptions.map((floor) => (
                  <option key={floor} value={floor}>
                    {formatFloorLabel(floor)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {formError ? (
            <p className="of-alert-error" role="alert">
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="of-btn-primary"
          >
            {isSubmitting ? t('common.saving') : t('spaces.saveSpace')}
          </button>
        </form>
      ) : null}

      {actionError ? (
        <StatusBlock tone="error">{actionError}</StatusBlock>
      ) : null}

      {!isLoading && !error && spaces.length > 0 ? (
        <ManageSpaceFilterBar filters={filters} onChange={setFilters} />
      ) : null}

      {isLoading ? <LoadingBlock label={t('spaces.loadingSpaces')} /> : null}

      {error ? (
        <StatusBlock
          tone="error"
          title={t('spaces.loadErrorTitle')}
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
        <div className="space-y-3">
          <div className="of-surface of-enter-delayed overflow-x-auto">
            <table className="min-w-full divide-y divide-[color:var(--of-separator)] text-left text-[0.875rem]">
              <thead className="bg-[color:var(--of-bg)] text-ink-400">
                <tr>
                  <SortableTh
                    label={t('common.name')}
                    active={sortKey === 'name'}
                    direction={direction}
                    onClick={() => requestSort('name')}
                  />
                  <SortableTh
                    label={t('common.code')}
                    active={sortKey === 'code'}
                    direction={direction}
                    onClick={() => requestSort('code')}
                  />
                  <SortableTh
                    label={t('common.type')}
                    active={sortKey === 'type'}
                    direction={direction}
                    onClick={() => requestSort('type')}
                  />
                  <SortableTh
                    label={t('common.price')}
                    active={sortKey === 'price'}
                    direction={direction}
                    onClick={() => requestSort('price')}
                  />
                  <SortableTh
                    label={t('common.status')}
                    active={sortKey === 'status'}
                    direction={direction}
                    onClick={() => requestSort('status')}
                  />
                  <th className="px-4 py-3 text-right font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--of-separator)]">
                {spaces.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-ink-400"
                    >
                      {t('spaces.emptyDb')}
                    </td>
                  </tr>
                ) : filteredSpaces.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-ink-400"
                    >
                      {t('spaces.noMatchFilters')}
                    </td>
                  </tr>
                ) : (
                  pagination.items.map((space) => (
                    <tr key={space.id} className="of-row text-ink-800">
                      <td className="px-4 py-3 font-medium tracking-[-0.01em]">
                        {space.name}
                      </td>
                      <td className="px-4 py-3 text-ink-500">{space.code}</td>
                      <td className="px-4 py-3">
                        {getSpaceTypeLabel(space.type)}
                      </td>
                      <td className="px-4 py-3">{formatSpaceRate(space)}</td>
                      <td className="px-4 py-3">
                        {space.isActive ? (
                          <span className="of-stamp">■ AVAILABLE</span>
                        ) : (
                          <span className="of-stamp-danger">INACTIVE</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(space.id, space.name)
                          }
                          disabled={deletingId === space.id}
                          className="of-btn-danger"
                        >
                          {deletingId === space.id
                            ? t('common.deleting')
                            : t('common.delete')}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {filteredSpaces.length > 0 ? (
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
          ) : null}
        </div>
      ) : null}

      {dialog}
    </section>
  )
}
