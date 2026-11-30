import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Pencil, Trash2 } from 'lucide-react'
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
import { formatDateBR } from '@/lib/dates'
import type { VisitorFull } from '@/types'

const visitorSchema = z.object({
  name: z.string().min(1, 'Informe o nome'),
  company: z.string().min(1, 'Informe a empresa'),
  email: z.string().email('E-mail inválido').or(z.literal('')),
  date_start: z.string().min(1, 'Informe a data inicial'),
  date_end: z.string().min(1, 'Informe a data final'),
  max_vouchers: z.string(),
})
type VisitorForm = z.infer<typeof visitorSchema>

function mapError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detail === 'date_end must be on or after date_start')
      return 'A data final deve ser igual ou posterior à data inicial.'
    if (
      error.detail?.includes('voucher claims') ||
      error.status === 409
    )
      return 'Não é possível excluir: há vouchers reivindicados por este visitante.'
    if (error.status === 404) return 'Registro não encontrado.'
  }
  return 'Operação não concluída. Tente novamente.'
}

function formatDateTime(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleString('pt-BR')
}

export function VisitorPanel() {
  const { data, loading, error, page, setPage, reload, sort, order, toggleSort } =
    usePagedQuery<VisitorFull>(adminApi.listVisitors)
  const [editing, setEditing] = useState<VisitorFull | null>(null)
  const [deleting, setDeleting] = useState<VisitorFull | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<VisitorForm>({
    resolver: zodResolver(visitorSchema),
  })

  function openEdit(visitor: VisitorFull) {
    setFormError(null)
    form.reset({
      name: visitor.name,
      company: visitor.company,
      email: visitor.email ?? '',
      date_start: visitor.date_start,
      date_end: visitor.date_end,
      max_vouchers:
        visitor.max_vouchers === null ? '' : String(visitor.max_vouchers),
    })
    setEditing(visitor)
  }

  async function onSubmit(values: VisitorForm) {
    if (!editing) return
    setFormError(null)
    try {
      await adminApi.updateVisitor(editing.id, {
        name: values.name,
        company: values.company,
        email: values.email || null,
        date_start: values.date_start,
        date_end: values.date_end,
        max_vouchers:
          values.max_vouchers === '' ? null : Number(values.max_vouchers),
      })
      toast.success('Visitante atualizado.')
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
      await adminApi.deleteVisitor(deleting.id)
      toast.success('Visitante excluído.')
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error(mapError(err))
    } finally {
      setDeletingBusy(false)
    }
  }

  return (
    <div className="flex flex-col">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-card">
      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="max-h-full min-h-0 flex-1 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted/50 shadow-sm">
            <TableRow>
              <SortableHead label="Nome" field="name" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Empresa" field="company" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Período" field="date_start" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Dias" field="requested_days" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Limite vouchers" field="max_vouchers" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Cadastrado em" field="created_in" sort={sort} order={order} onSort={toggleSort} />
              <TableHead className="w-24 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((visitor) => (
              <TableRow key={visitor.id}>
                <TableCell>{visitor.name}</TableCell>
                <TableCell>{visitor.company}</TableCell>
                <TableCell>
                  {formatDateBR(visitor.date_start)} a {formatDateBR(visitor.date_end)}
                </TableCell>
                <TableCell>{visitor.requested_days}</TableCell>
                <TableCell>
                  {visitor.max_vouchers === null ? 'Ilimitado' : visitor.max_vouchers}
                </TableCell>
                <TableCell>{formatDateTime(visitor.created_in)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Editar"
                    onClick={() => openEdit(visitor)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Excluir"
                    onClick={() => setDeleting(visitor)}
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
            <DialogTitle>Editar visitante</DialogTitle>
            <DialogDescription>
              Atualize os dados do cadastro de {editing?.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            {formError && (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            )}
            <Field>
              <FieldLabel htmlFor="v-name">Nome</FieldLabel>
              <Input id="v-name" {...form.register('name')} />
              <FieldError errors={[form.formState.errors.name]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="v-company">Empresa</FieldLabel>
              <Input id="v-company" {...form.register('company')} />
              <FieldError errors={[form.formState.errors.company]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="v-email">E-mail (opcional)</FieldLabel>
              <Input id="v-email" type="email" {...form.register('email')} />
              <FieldError errors={[form.formState.errors.email]} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="v-start">Início</FieldLabel>
                <Input id="v-start" type="date" {...form.register('date_start')} />
                <FieldError errors={[form.formState.errors.date_start]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="v-end">Fim</FieldLabel>
                <Input id="v-end" type="date" {...form.register('date_end')} />
                <FieldError errors={[form.formState.errors.date_end]} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="v-max">
                Limite de vouchers (vazio = ilimitado)
              </FieldLabel>
              <Input
                id="v-max"
                type="number"
                min={0}
                {...form.register('max_vouchers')}
              />
              <FieldError errors={[form.formState.errors.max_vouchers]} />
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
        title="Excluir visitante"
        description={`Confirma a exclusão de ${deleting?.name}? Esta ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        deleting={deletingBusy}
      />
    </div>
  )
}
