import { useTranslation } from 'react-i18next'
import { PAGE_SIZE_OPTIONS } from '../../lib/pagination'

interface PaginationBarProps {
  page: number
  totalPages: number
  totalItems: number
  from: number
  to: number
  pageSize: number
  canGoPrev: boolean
  canGoNext: boolean
  onPrev: () => void
  onNext: () => void
  onPageSizeChange: (pageSize: number) => void
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  from,
  to,
  pageSize,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
  onPageSizeChange,
}: PaginationBarProps) {
  const { t } = useTranslation()

  if (totalItems === 0) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] px-3 py-2">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          <span className="of-caption shrink-0">{t('common.pageSize')}</span>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="of-field w-auto min-w-[4.5rem] py-1.5"
            aria-label={t('common.pageSize')}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <p className="of-caption">
          {t('common.paginationShowing', { from, to, total: totalItems })}
          {totalPages > 1
            ? t('common.paginationPage', { page, totalPages })
            : null}
        </p>
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!canGoPrev}
            className="of-btn-secondary"
          >
            {t('common.previous')}
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!canGoNext}
            className="of-btn-secondary"
          >
            {t('common.next')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
