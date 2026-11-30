import { useState } from 'react'
import { Search } from 'lucide-react'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Pagination } from '@/components/admin/Pagination'
import { SortableHead } from '@/components/admin/SortableHead'
import { adminApi } from '@/api/admin'
import { usePagedQuery } from '@/hooks/usePagedQuery'
import type { LogEntry } from '@/types'

const ACTIONS = [
  'REGISTER',
  'CLAIM',
  'LOGIN',
  'VERIFY_CREDENTIAL_FAILED',
  'ADMIN_UPDATE',
  'ADMIN_DELETE',
]

export function LogPanel() {
  const [action, setAction] = useState('')
  const [userType, setUserType] = useState('')
  const [visitorName, setVisitorName] = useState('')
  const [filters, setFilters] = useState({
    action: '',
    user_type: '',
    visitor_name: '',
  })

  const { data, loading, error, page, setPage, sort, order, toggleSort } =
    usePagedQuery<LogEntry>(
      (params) => adminApi.listLogs({ ...params, ...filters }),
      [filters],
    )

  function applyFilters() {
    setFilters({ action, user_type: userType, visitor_name: visitorName })
  }

  return (
    <div className="flex flex-col">
      <div className="mb-3 flex shrink-0 flex-wrap items-end gap-2">
        <Select value={action} onValueChange={(v) => setAction(v === '__all__' ? '' : v ?? '')}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Ação (todas)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todas as ações</SelectItem>
            {ACTIONS.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={userType}
          onValueChange={(v) => setUserType(v === '__all__' ? '' : v ?? '')}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tipo (todos)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todos os tipos</SelectItem>
            <SelectItem value="VISITOR">Visitante</SelectItem>
            <SelectItem value="EMPLOYEE">Funcionário</SelectItem>
          </SelectContent>
        </Select>
        <Input
          className="w-56"
          placeholder="Nome exato (filtro)"
          value={visitorName}
          onChange={(event) => setVisitorName(event.target.value)}
        />
        <Button onClick={applyFilters}>
          <Search className="mr-2 size-4" />
          Filtrar
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-card">
      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="max-h-full min-h-0 flex-1 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted/50 shadow-sm">
            <TableRow>
              <SortableHead label="Data" field="created_in" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Nome" field="name" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Empresa" field="company" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Tipo" field="user_type" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Ação" field="action" sort={sort} order={order} onSort={toggleSort} />
              <TableHead>Voucher</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((log) => (
              <TableRow key={log.id}>
                <TableCell>
                  {new Date(log.created_in).toLocaleString('pt-BR')}
                </TableCell>
                <TableCell>{log.name}</TableCell>
                <TableCell>{log.company}</TableCell>
                <TableCell>{log.user_type}</TableCell>
                <TableCell>{log.action}</TableCell>
                <TableCell>
                  {log.voucher_id ? (
                    <code className="font-mono text-xs">{log.voucher_id}</code>
                  ) : (
                    '—'
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
      )}
      </div>
      <Pagination page={data} currentPage={page} onPageChange={setPage} />
    </div>
  )
}
