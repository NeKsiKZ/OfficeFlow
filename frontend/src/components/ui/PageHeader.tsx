import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: string
  action?: ReactNode
  index?: string
}

export function PageHeader({
  title,
  description,
  action,
  index,
}: PageHeaderProps) {
  return (
    <div className="of-enter flex flex-wrap items-end justify-between gap-4 border-b border-[color:var(--of-separator)] pb-6">
      <div className="max-w-2xl space-y-3">
        {index ? <p className="of-section-index">{index}</p> : null}
        <h1 className="of-display">{title}</h1>
        {description ? <p className="of-body max-w-xl">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
