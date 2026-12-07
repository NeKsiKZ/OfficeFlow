import axios from 'axios'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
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
  const { locations, isLoading, error, refetch } = useLocations()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [address, setAddress] = useState('')
  const [description, setDescription] = useState('')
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
    setName('')
    setCode('')
    setAddress('')
    setDescription('')
    setMinFloor(String(DEFAULT_MIN_FLOOR))
    setMaxFloor(String(DEFAULT_MAX_FLOOR))
    setAutoConfirm(false)
    setEditingId(null)
    setIsFormOpen(false)
    setFormError(null)
  }

  function openCreateForm() {
    setEditingId(null)
    setName('')
    setCode('')
    setAddress('')
    setDescription('')
    setMinFloor(String(DEFAULT_MIN_FLOOR))
    setMaxFloor(String(DEFAULT_MAX_FLOOR))
    setAutoConfirm(false)
    setFormError(null)
    setIsFormOpen(true)
  }

  function startEdit(location: Location) {
    setEditingId(location.id)
    setName(location.name)
    setCode(location.code)
    setAddress(location.address ?? '')
    setDescription(location.description ?? '')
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

    if (!name.trim() || (!editingId && !code.trim())) {
      setFormError('Name and code are required.')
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
        `Floor range must be integers within ${SYSTEM_MIN_FLOOR}…${SYSTEM_MAX_FLOOR}, min ≤ max.`,
      )
      return
    }

    setIsSubmitting(true)
    try {
      if (editingId) {
        const current = locations.find((location) => location.id === editingId)
        await updateLocation(editingId, {
          name: name.trim(),
          address: address.trim() || null,
          description: description.trim() || null,
          isActive: current?.isActive ?? true,
          minFloorNumber: parsedMin,
          maxFloorNumber: parsedMax,
          autoConfirmReservations: autoConfirm,
        })
      } else {
        await createLocation({
          name: name.trim(),
          code: code.trim(),
          address: address.trim() || null,
          description: description.trim() || null,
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
          editingId ? 'Could not update location.' : 'Could not create location.',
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
        name: location.name,
        address: location.address,
        description: location.description,
        isActive: !location.isActive,
        minFloorNumber: location.minFloorNumber,
        maxFloorNumber: location.maxFloorNumber,
        autoConfirmReservations: location.autoConfirmReservations,
      })
      refetch()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not update location.'))
    }
  }

  async function handleToggleAutoConfirm(location: Location) {
    setActionError(null)
    try {
      await updateLocation(location.id, {
        name: location.name,
        address: location.address,
        description: location.description,
        isActive: location.isActive,
        minFloorNumber: location.minFloorNumber,
        maxFloorNumber: location.maxFloorNumber,
        autoConfirmReservations: !location.autoConfirmReservations,
      })
      refetch()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not update location.'))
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
      setActionError(getApiErrorMessage(err, 'Could not upload location image.'))
    } finally {
      setUploadingId(null)
    }
  }

  async function handleDelete(location: Location) {
    if (
      !window.confirm(
        `Delete location "${location.name}"? This fails if spaces still exist.`,
      )
    ) {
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
      setActionError(getApiErrorMessage(err, 'Could not delete location.'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ ADMIN / LOC ]"
        title="Manage locations"
        description="Configure buildings: floor range, auto-confirm reservations, and site details."
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/" className="of-btn-ghost">
              ← Locations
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
              {isFormOpen && !editingId ? 'Cancel' : 'Add location'}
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
              {editingId ? `Edit · ${code}` : 'New location'}
            </p>
            <label className="block space-y-1.5">
              <span className="of-label">Name</span>
              <input
                className="of-field"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="East Campus"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="of-label">Code</span>
              <input
                className="of-field"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="EAST"
                disabled={editingId != null}
              />
            </label>
            <label className="block space-y-1.5 md:col-span-2">
              <span className="of-label">Address</span>
              <input
                className="of-field"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Optional street / city"
              />
            </label>
            <label className="block space-y-1.5 md:col-span-2">
              <span className="of-label">Description</span>
              <textarea
                className="of-field min-h-[5rem]"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Optional notes"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="of-label">Min floor</span>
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
              <span className="of-label">Max floor</span>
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
                Auto-confirm reservations when the space is free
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
                  ? 'Saving…'
                  : editingId
                    ? 'Save changes'
                    : 'Add location'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  className="of-btn-ghost"
                  onClick={resetForm}
                >
                  Cancel edit
                </button>
              ) : (
                <button
                  type="button"
                  className="of-btn-ghost"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
      ) : null}

      <div className="pt-8">
        {actionError ? (
          <StatusBlock tone="error" title="Action failed">
            {actionError}
          </StatusBlock>
        ) : null}

        {isLoading ? <LoadingBlock label="Loading locations..." /> : null}

        {error ? (
          <StatusBlock
            tone="error"
            title="Could not load locations"
            action={
              <button type="button" onClick={refetch} className="of-btn-primary">
                Try again
              </button>
            }
          >
            {error}
          </StatusBlock>
        ) : null}

        {!isLoading && !error ? (
          <div className="of-grid-frame overflow-x-auto">
            <div className="of-grid-cell p-0">
              <table className="w-full min-w-[52rem] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[color:var(--of-separator)] font-mono text-[0.625rem] uppercase tracking-[0.14em] text-[color:var(--of-ink-secondary)]">
                    <th className="px-4 py-3 font-medium">Image</th>
                    <th className="px-4 py-3 font-medium">Code</th>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Floors</th>
                    <th className="px-4 py-3 font-medium">Auto</th>
                    <th className="px-4 py-3 font-medium">Spaces</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {locations.map((location) => (
                    <tr
                      key={location.id}
                      className="border-b border-[color:var(--of-separator-soft)]"
                    >
                      <td className="px-4 py-3">
                        <div className="h-14 w-20 overflow-hidden border border-[color:var(--of-separator-soft)] bg-[color:var(--of-map-floor)]">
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
                      <td className="px-4 py-3 font-mono text-xs">
                        {location.code}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-display font-medium">
                          {location.name}
                        </div>
                        {location.address ? (
                          <div className="font-mono text-[0.625rem] text-[color:var(--of-ink-secondary)]">
                            {location.address}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        {location.minFloorNumber}…{location.maxFloorNumber}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            location.autoConfirmReservations
                              ? 'of-stamp-brand'
                              : 'of-stamp'
                          }
                        >
                          {location.autoConfirmReservations ? 'ON' : 'OFF'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        {location.spaceCount}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            location.isActive ? 'of-stamp' : 'of-stamp-danger'
                          }
                        >
                          {location.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="of-btn-ghost"
                            onClick={() => startEdit(location)}
                          >
                            Edit
                          </button>
                          <Link
                            to={`/locations/${location.id}`}
                            className="of-btn-ghost"
                          >
                            Open
                          </Link>
                          <label className="of-btn-ghost cursor-pointer">
                            {uploadingId === location.id
                              ? 'Uploading…'
                              : 'Upload photo'}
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
                            className="of-btn-ghost"
                            onClick={() => void handleToggleAutoConfirm(location)}
                          >
                            Auto {location.autoConfirmReservations ? 'off' : 'on'}
                          </button>
                          <button
                            type="button"
                            className="of-btn-ghost"
                            onClick={() => void handleToggleActive(location)}
                          >
                            {location.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="of-btn-ghost text-[color:var(--of-danger)]"
                            disabled={deletingId === location.id}
                            onClick={() => void handleDelete(location)}
                          >
                            {deletingId === location.id ? 'Deleting…' : 'Delete'}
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
      </div>
    </section>
  )
}
