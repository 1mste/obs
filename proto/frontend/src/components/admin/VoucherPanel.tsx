import { useRef, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Pencil, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { Pagination } from '@/components/admin/Pagination'
import { DeleteDialog } from '@/components/admin/DeleteDialog'
import { SortableHead } from '@/components/admin/SortableHead'
import { ApiError } from '@/api/client'
import { adminApi } from '@/api/admin'
import { usePagedQuery } from '@/hooks/usePagedQuery'
import type { Voucher, VoucherImportResult, VoucherStatus } from '@/types'

const voucherSchema = z.object({
  roll_id: z.coerce.number().int('Inválido'),
  code: z.string().min(1, 'Informe o código'),
  duration_minutes: z.coerce.number().int().min(1, 'Informe a duração'),
  status: z.enum(['AVAILABLE', 'RESERVED', 'EXPIRED']),
})
type VoucherForm = z.infer<typeof voucherSchema>

const STATUS_LABELS: Record<VoucherStatus, string> = {
  AVAILABLE: 'Disponível',
  RESERVED: 'Reservado',
  EXPIRED: 'Expirado',
}

function mapError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detail === 'Voucher code already exists')
      return 'Já existe um voucher com este código.'
    if (error.detail === 'Cannot delete voucher with related voucher claims or logs')
      return 'Não é possível excluir: há usos/logs vinculados a este voucher.'
    if (error.detail === 'Referenced visitor does not exist')
      return 'O visitante vinculado não existe.'
    if (error.status === 404) return 'Registro não encontrado.'
    if (error.status === 422 && error.detail?.startsWith('CSV header'))
      return 'Cabeçalho do CSV inválido. Use: roll_id,code,duration_minutes'
  }
  return 'Operação não concluída. Tente novamente.'
}

function formatDuration(minutes: number): string {
  const days = minutes / 480
  return Number.isInteger(days)
    ? `${days} ${days === 1 ? 'dia' : 'dias'} (${minutes} min)`
    : `${minutes} min`
}

export function VoucherPanel() {
  const { data, loading, error, page, setPage, reload, sort, order, toggleSort } =
    usePagedQuery<Voucher>(adminApi.listVouchers)
  const [editing, setEditing] = useState<Voucher | null>(null)
  const [deleting, setDeleting] = useState<Voucher | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<VoucherImportResult | null>(null)
  const [importing, setImporting] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const form = useForm<VoucherForm>({
    resolver: zodResolver(voucherSchema),
  })

  function openEdit(voucher: Voucher) {
    setFormError(null)
    form.reset({
      roll_id: voucher.roll_id,
      code: voucher.code,
      duration_minutes: voucher.duration_minutes,
      status: voucher.status,
    })
    setEditing(voucher)
  }

  async function onSubmit(values: VoucherForm) {
    if (!editing) return
    setFormError(null)
    try {
      await adminApi.updateVoucher(editing.id, values)
      toast.success('Voucher atualizado.')
      setEditing(null)
      reload()
    } catch (err) {
      setFormError(mapError(err))
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setDeletingBusy(true)
    try {
      await adminApi.deleteVoucher(deleting.id)
      toast.success('Voucher excluído.')
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error(mapError(err))
    } finally {
      setDeletingBusy(false)
    }
  }

  async function onImportFile(file: File | undefined) {
    if (!file) return
    setImporting(true)
    setImportResult(null)
    try {
      const result = await adminApi.importVouchers(file)
      setImportResult(result)
      toast.success(`${result.created} voucher(s) importados.`)
      reload()
    } catch (err) {
      toast.error(mapError(err))
    } finally {
      setImporting(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <div className="flex flex-col">
      <div className="mb-3 flex shrink-0 justify-end">
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(event) => onImportFile(event.target.files?.[0])}
        />
        <Button
          disabled={importing}
          onClick={() => fileInput.current?.click()}
        >
          <Upload className="mr-2 size-4" />
          {importing ? 'Importando…' : 'Importar CSV'}
        </Button>
      </div>

      {importResult && (
        <div className="mb-3 space-y-1 rounded-md border p-3 text-sm">
          <p>
            <strong>{importResult.created}</strong> voucher(s) criados.
          </p>
          {importResult.duplicate_codes.length > 0 && (
            <p>
              <strong>{importResult.duplicate_codes.length}</strong> código(s)
              ignorados por duplicidade:{' '}
              <code className="break-all">
                {importResult.duplicate_codes.join(', ')}
              </code>
            </p>
          )}
          {importResult.malformed_rows.length > 0 && (
            <p>
              <strong>{importResult.malformed_rows.length}</strong> linha(s)
              malformada(s) ignoradas (linhas:{' '}
              {importResult.malformed_rows.map((row) => row.line).join(', ')}).
            </p>
          )}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-card">
      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="max-h-full min-h-0 flex-1 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted/50 shadow-sm">
            <TableRow>
              <SortableHead label="Código" field="code" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Lote" field="roll_id" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Duração" field="duration_minutes" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Status" field="status" sort={sort} order={order} onSort={toggleSort} />
              <TableHead className="w-24 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((voucher) => (
              <TableRow key={voucher.id}>
                <TableCell>
                  <code className="font-mono">{voucher.code}</code>
                </TableCell>
                <TableCell>{voucher.roll_id}</TableCell>
                <TableCell>{formatDuration(voucher.duration_minutes)}</TableCell>
                <TableCell>{STATUS_LABELS[voucher.status]}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Editar"
                    onClick={() => openEdit(voucher)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Excluir"
                    onClick={() => setDeleting(voucher)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
      )}
      </div>
      <Pagination page={data} currentPage={page} onPageChange={setPage} />

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar voucher</DialogTitle>
            <DialogDescription>
              Atualize os dados do voucher {editing?.code}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            {formError && (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            )}
            <Field>
              <FieldLabel htmlFor="vo-code">Código</FieldLabel>
              <Input id="vo-code" {...form.register('code')} />
              <FieldError errors={[form.formState.errors.code]} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="vo-roll">Lote</FieldLabel>
                <Input
                  id="vo-roll"
                  type="number"
                  {...form.register('roll_id')}
                />
                <FieldError errors={[form.formState.errors.roll_id]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="vo-duration">Duração (min)</FieldLabel>
                <Input
                  id="vo-duration"
                  type="number"
                  {...form.register('duration_minutes')}
                />
                <FieldError errors={[form.formState.errors.duration_minutes]} />
              </Field>
            </div>
            <Field>
              <FieldLabel>Status</FieldLabel>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value as VoucherStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AVAILABLE">Disponível</SelectItem>
                      <SelectItem value="RESERVED">Reservado</SelectItem>
                      <SelectItem value="EXPIRED">Expirado</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <DeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Excluir voucher"
        description={`Confirma a exclusão do voucher ${deleting?.code}? Esta ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        deleting={deletingBusy}
      />
    </div>
  )
}
