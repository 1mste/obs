import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2 } from 'lucide-react'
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
import type { VoucherClaim } from '@/types'

const claimSchema = z.object({
  visitor_id: z.string().uuid('Informe um UUID válido'),
  voucher_id: z.string().uuid('Informe um UUID válido'),
})
type ClaimForm = z.infer<typeof claimSchema>

function mapError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 409)
      return 'Conflito: voucher ou visitante já possui um uso vinculado, ou referência inexistente.'
    if (error.status === 404) return 'Registro não encontrado.'
  }
  return 'Operação não concluída. Tente novamente.'
}

export function ClaimPanel() {
  const { data, loading, error, page, setPage, reload, sort, order, toggleSort } =
    usePagedQuery<VoucherClaim>(adminApi.listClaims)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState<VoucherClaim | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<ClaimForm>({
    resolver: zodResolver(claimSchema),
    defaultValues: { visitor_id: '', voucher_id: '' },
  })

  function openCreate() {
    setFormError(null)
    form.reset()
    setDialogOpen(true)
  }

  async function onSubmit(values: ClaimForm) {
    setFormError(null)
    try {
      await adminApi.createClaim(values)
      toast.success('Uso registrado.')
      setDialogOpen(false)
      reload()
    } catch (err) {
      setFormError(mapError(err))
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setDeletingBusy(true)
    try {
      await adminApi.deleteClaim(deleting.id)
      toast.success('Registro de uso excluído.')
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
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Uso administrativo/correção — o fluxo normal é via tela pública de
          consulta.
        </p>
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          Novo uso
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
              <SortableHead label="Visitante (ID)" field="visitor_id" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Voucher (ID)" field="voucher_id" sort={sort} order={order} onSort={toggleSort} />
              <SortableHead label="Reivindicado em" field="claimed_at" sort={sort} order={order} onSort={toggleSort} />
              <TableHead className="w-16 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((claim) => (
              <TableRow key={claim.id}>
                <TableCell>
                  <code className="font-mono text-xs">{claim.visitor_id}</code>
                </TableCell>
                <TableCell>
                  <code className="font-mono text-xs">{claim.voucher_id}</code>
                </TableCell>
                <TableCell>
                  {new Date(claim.claimed_at).toLocaleString('pt-BR')}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Excluir"
                    onClick={() => setDeleting(claim)}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo uso (claim)</DialogTitle>
            <DialogDescription>
              Vincule manualmente um voucher a um visitante.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            {formError && (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            )}
            <Field>
              <FieldLabel htmlFor="c-visitor">ID do visitante</FieldLabel>
              <Input id="c-visitor" {...form.register('visitor_id')} />
              <FieldError errors={[form.formState.errors.visitor_id]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="c-voucher">ID do voucher</FieldLabel>
              <Input id="c-voucher" {...form.register('voucher_id')} />
              <FieldError errors={[form.formState.errors.voucher_id]} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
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
        title="Excluir uso"
        description="Confirma a exclusão deste registro de uso? O voucher vinculado não é alterado."
        onConfirm={confirmDelete}
        deleting={deletingBusy}
      />
    </div>
  )
}
