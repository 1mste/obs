import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ApiError, clearToken } from '@/api/client'
import type { ListParams } from '@/api/admin'
import type { Page } from '@/types'

export const PAGE_SIZE = 20

export function usePagedQuery<T>(
  fetcher: (params: ListParams) => Promise<Page<T>>,
  deps: unknown[] = [],
) {
  const navigate = useNavigate()
  const [page, setPage] = useState(0)
  const [sorting, setSorting] = useState<{
    sort: string | null
    order: 'asc' | 'desc'
  }>({ sort: null, order: 'asc' })
  const [data, setData] = useState<Page<T> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(
        await fetcher({
          offset: page * PAGE_SIZE,
          limit: PAGE_SIZE,
          sort: sorting.sort ?? undefined,
          order: sorting.order,
        }),
      )
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearToken()
        navigate('/admin')
        return
      }
      setError('Não foi possível carregar os dados. Tente novamente.')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, sorting, ...deps])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setPage(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    setPage(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorting])

  function toggleSort(field: string) {
    setSorting((prev) =>
      prev.sort === field
        ? { sort: field, order: prev.order === 'asc' ? 'desc' : 'asc' }
        : { sort: field, order: 'asc' },
    )
  }

  return {
    data,
    loading,
    error,
    page,
    setPage,
    reload: load,
    setError,
    sort: sorting.sort,
    order: sorting.order,
    toggleSort,
  }
}
