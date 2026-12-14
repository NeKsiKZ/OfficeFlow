import axios from 'axios'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  resolveLocalized,
  resolveLocalizedOptional,
} from '../../../i18n/localizedContent'
import { PageHeader } from '../../../components/ui/PageHeader'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { SortableTh } from '../../../components/ui/SortableTh'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { useClientPagination } from '../../../hooks/useClientPagination'
import { useConfirmDialog } from '../../../hooks/useConfirmDialog'
import { useTableSort } from '../../../hooks/useTableSort'
import { getSpaceTypeLabel, type SpaceType } from '../../spaces/types'
import {
  filterServices,
  type ServiceFilters,
} from '../filterServices'
import { createService, deleteService, fetchServices } from '../servicesApi'
import {
  ALL_SPACE_TYPES,
  formatApplicableSpaceTypes,
  formatServicePrice,
  type AdditionalService,
} from '../types'
import { ServiceFilterBar } from './ServiceFilterBar'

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

export function ServiceManager() {
  const { t, i18n } = useTranslation()
  const { confirm, dialog } = useConfirmDialog()
  const [services, setServices] = useState<AdditionalService[]>([])
  const [filters, setFilters] = useState<ServiceFilters>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [nameEn, setNameEn] = useState('')
  const [namePl, setNamePl] = useState('')
  const [descriptionEn, setDescriptionEn] = useState('')
  const [descriptionPl, setDescriptionPl] = useState('')
  const [price, setPrice] = useState('')
  const [applicableSpaceTypes, setApplicableSpaceTypes] = useState<SpaceType[]>([
    ...ALL_SPACE_TYPES,
  ])
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const filteredServices = useMemo(
    () => filterServices(services, filters),
    [services, filters],
  )
  const serviceSortAccessors = useMemo(
    () => ({
      name: (service: AdditionalService) =>
        resolveLocalized(service.nameEn, service.namePl, i18n.language),
      description: (service: AdditionalService) =>
        resolveLocalizedOptional(
          service.descriptionEn,
          service.descriptionPl,
          i18n.language,
        ) ?? '',
      spaceTypes: (service: AdditionalService) =>
        service.applicableSpaceTypes.length,
      price: (service: AdditionalService) => service.price,
    }),
    [i18n.language],
  )
  const { sortedItems: sortedServices, sortKey, direction, requestSort } =
    useTableSort(filteredServices, serviceSortAccessors)
  const pagination = useClientPagination(sortedServices)

  const loadServices = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const data = await fetchServices()
      setServices(data)
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('services.loadFailed'),
          t('common.networkError'),
        ),
      )
      setServices([])
    } finally {
      setIsLoading(false)
    }
  }, [t])

  useEffect(() => {
    void loadServices()
  }, [loadServices])

  function resetForm() {
    setNameEn('')
    setNamePl('')
    setDescriptionEn('')
    setDescriptionPl('')
    setPrice('')
    setApplicableSpaceTypes([...ALL_SPACE_TYPES])
    setFormError(null)
  }

  function toggleSpaceType(spaceType: SpaceType) {
    setApplicableSpaceTypes((current) =>
      current.includes(spaceType)
        ? current.filter((type) => type !== spaceType)
        : [...current, spaceType],
    )
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setActionError(null)

    const parsedPrice = Number(price)
    if (!nameEn.trim()) {
      setFormError(t('services.nameEnRequired'))
      return
    }

    if (!namePl.trim()) {
      setFormError(t('services.namePlRequired'))
      return
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError(t('services.pricePositive'))
      return
    }

    if (applicableSpaceTypes.length === 0) {
      setFormError(t('services.selectSpaceType'))
      return
    }

    setIsSubmitting(true)

    try {
      await createService({
        nameEn: nameEn.trim(),
        namePl: namePl.trim(),
        price: parsedPrice,
        descriptionEn: descriptionEn.trim() || null,
        descriptionPl: descriptionPl.trim() || null,
        currency: 'PLN',
        applicableSpaceTypes,
      })
      resetForm()
      setIsFormOpen(false)
      await loadServices()
    } catch (err) {
      setFormError(
        getApiErrorMessage(
          err,
          t('services.createFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(id: string, serviceName: string) {
    const confirmed = await confirm({
      title: t('common.confirmDeleteTitle'),
      message: t('services.deleteConfirm', { name: serviceName }),
      confirmLabel: t('common.delete'),
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    setActionError(null)
    setDeletingId(id)

    try {
      await deleteService(id)
      await loadServices()
    } catch (err) {
      setActionError(
        getApiErrorMessage(
          err,
          t('services.deleteFailed'),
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
        index="[06]"
        title={t('services.manageTitle')}
        description={t('services.manageDescription')}
        action={
          <button
            type="button"
            onClick={() => {
              setIsFormOpen((open) => !open)
              setFormError(null)
            }}
            className={isFormOpen ? 'of-btn-secondary' : 'of-btn-primary'}
          >
            {isFormOpen ? t('common.cancel') : t('services.addService')}
          </button>
        }
      />

      {isFormOpen ? (
        <form
          onSubmit={handleCreate}
          className="of-enter-delayed space-y-4 border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-5"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1.5 sm:col-span-1">
              <span className="of-label">{t('common.nameEn')}</span>
              <input
                type="text"
                value={nameEn}
                onChange={(event) => setNameEn(event.target.value)}
                className="of-field"
                placeholder={t('services.nameEnPlaceholder')}
                required
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-1">
              <span className="of-label">{t('common.namePl')}</span>
              <input
                type="text"
                value={namePl}
                onChange={(event) => setNamePl(event.target.value)}
                className="of-field"
                placeholder={t('services.namePlPlaceholder')}
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="of-label">{t('services.pricePln')}</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className="of-field"
                placeholder="50.00"
                required
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-3">
              <span className="of-label">{t('common.descriptionEn')}</span>
              <input
                type="text"
                value={descriptionEn}
                onChange={(event) => setDescriptionEn(event.target.value)}
                className="of-field"
                placeholder={t('services.descriptionEnPlaceholder')}
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-3">
              <span className="of-label">{t('common.descriptionPl')}</span>
              <input
                type="text"
                value={descriptionPl}
                onChange={(event) => setDescriptionPl(event.target.value)}
                className="of-field"
                placeholder={t('services.descriptionPlPlaceholder')}
              />
            </label>
          </div>

          <fieldset className="space-y-2">
            <legend className="of-label">{t('services.availableFor')}</legend>
            <p className="of-caption">{t('services.availableForHint')}</p>
            <div className="flex flex-wrap gap-2">
              {ALL_SPACE_TYPES.map((spaceType) => {
                const checked = applicableSpaceTypes.includes(spaceType)
                return (
                  <label
                    key={spaceType}
                    className={[
                      'inline-flex cursor-pointer items-center gap-2 border px-3.5 py-2 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.12em]',
                      checked
                        ? 'border-brand-600 bg-brand-600 text-[color:var(--of-on-brand)]'
                        : 'border-[color:var(--of-separator)] bg-transparent text-ink-700',
                    ].join(' ')}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSpaceType(spaceType)}
                      className="sr-only"
                    />
                    {getSpaceTypeLabel(spaceType)}
                  </label>
                )
              })}
            </div>
          </fieldset>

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
            {isSubmitting ? t('common.saving') : t('services.saveService')}
          </button>
        </form>
      ) : null}

      {actionError ? (
        <StatusBlock tone="error">{actionError}</StatusBlock>
      ) : null}

      {!isLoading && !error && services.length > 0 ? (
        <ServiceFilterBar filters={filters} onChange={setFilters} />
      ) : null}

      {isLoading ? <LoadingBlock label={t('services.loading')} /> : null}

      {error ? (
        <StatusBlock
          tone="error"
          title={t('services.loadErrorTitle')}
          action={
            <button
              type="button"
              onClick={() => void loadServices()}
              className="of-btn-primary"
            >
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
                    label={t('common.description')}
                    active={sortKey === 'description'}
                    direction={direction}
                    onClick={() => requestSort('description')}
                  />
                  <SortableTh
                    label={t('services.spaceTypes')}
                    active={sortKey === 'spaceTypes'}
                    direction={direction}
                    onClick={() => requestSort('spaceTypes')}
                  />
                  <SortableTh
                    label={t('common.price')}
                    active={sortKey === 'price'}
                    direction={direction}
                    onClick={() => requestSort('price')}
                  />
                  <th className="px-4 py-3 text-right font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--of-separator)]">
                {services.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-ink-400"
                    >
                      {t('services.empty')}
                    </td>
                  </tr>
                ) : filteredServices.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-ink-400"
                    >
                      {t('services.noMatchFilters')}
                    </td>
                  </tr>
                ) : (
                  pagination.items.map((service) => (
                    <tr key={service.id} className="of-row text-ink-800">
                      <td className="px-4 py-3 font-medium tracking-[-0.01em]">
                        {resolveLocalized(
                          service.nameEn,
                          service.namePl,
                          i18n.language,
                        )}
                      </td>
                      <td className="px-4 py-3 text-ink-500">
                        {resolveLocalizedOptional(
                          service.descriptionEn,
                          service.descriptionPl,
                          i18n.language,
                        ) ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-ink-600">
                        {formatApplicableSpaceTypes(service)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-brand-600">
                        {formatServicePrice(service)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(
                              service.id,
                              resolveLocalized(
                                service.nameEn,
                                service.namePl,
                                i18n.language,
                              ),
                            )
                          }
                          disabled={deletingId === service.id}
                          className="of-btn-danger"
                        >
                          {deletingId === service.id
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
          {filteredServices.length > 0 ? (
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
