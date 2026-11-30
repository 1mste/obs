import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Page } from '@/types'

interface PaginationProps {
  page: Page<unknown> | null
  currentPage: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, currentPage, onPageChange }: PaginationProps) {
  const totalPages = page?.pages ?? 1
  return (
    <div className="flex items-center justify-between py-2">
      <p className="text-sm text-muted-foreground">
        {page
          ? `${page.total} registro(s) — página ${currentPage + 1} de ${Math.max(totalPages, 1)}`
          : ''}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 0}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft className="size-4" />
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage + 1 >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Próxima
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
