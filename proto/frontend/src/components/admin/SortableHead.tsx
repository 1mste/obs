import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

import { TableHead } from '@/components/ui/table'

interface SortableHeadProps {
  label: string
  field: string
  sort: string | null
  order: 'asc' | 'desc'
  onSort: (field: string) => void
  className?: string
}

export function SortableHead({
  label,
  field,
  sort,
  order,
  onSort,
  className,
}: SortableHeadProps) {
  const active = sort === field
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown
  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 font-medium hover:text-foreground ${
          active ? 'text-foreground' : 'text-muted-foreground'
        }`}
        aria-label={`Ordenar por ${label}`}
      >
        {label}
        <Icon className="size-3.5" />
      </button>
    </TableHead>
  )
}
