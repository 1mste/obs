import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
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
import { Checkbox } from '@/components/ui/checkbox'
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
import type { Employee, EmployeeProfile } from '@/types'

const employeeSchema = z.object({
  name: z.string().min(1, 'Informe o nome'),
  company: z.string().min(1, 'Informe a empresa'),
  email: z.string().email('E-mail inválido').or(z.literal('')),
  username: z.string().min(1, 'Informe o usuário'),
  password: z.string(),
  profile: z.enum(['OPERADOR_N1', 'OPERADOR_N2', 'ADMIN']),
  is_active: z.boolean(),
})
type EmployeeForm = z.infer<typeof employeeSchema>

function mapError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detail === 'Username already exists') return 'Usuário já existe.'
    if (error.detail === 'Cannot delete employee with related visitors')
      return 'Não é possível excluir: há visitantes cadastrados por este funcionário.'
    if (error.detail === 'Admin cannot delete itself')
      return 'Um administrador não pode excluir a si mesmo.'
    if (error.status === 404) return 'Registro não encontrado.'
  }
  return 'Operação não concluída. Tente novamente.'
}

export function EmployeePanel() {
  const { data, loading, error, page, setPage, reload, sort, order, toggleSort } =
    usePagedQuery<Employee>(adminApi.listEmployees)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [deleting, setDeleting] = useState<Employee | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<EmployeeForm>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: '',
      company: '',
      email: '',
      username: '',
      password: '',
      profile: 'OPERADOR_N1',
      is_active: true,
    },
  })

  function openCreate() {
    setEditing(null)
    setFormError(null)
    form.reset({
      name: '',
      company: '',
      email: '',
      username: '',
      password: '',
      profile: 'OPERADOR_N1',
      is_active: true,
    })
    setDialogOpen(true)
  }

  function openEdit(employee: Employee) {
    setEditing(employee)
    setFormError(null)
    form.reset({
      name: employee.name,
      company: employee.company,
      email: employee.email ?? '',
      username: employee.username,
      password: '',
      profile: employee.profile,
      is_active: employee.is_active,
    })
    setDialogOpen(true)
  }

  async function onSubmit(values: EmployeeForm) {
    setFormError(null)
    try {
      if (editing) {
        await adminApi.updateEmployee(editing.id, {
          name: values.name,
          company: values.company,
          email: values.email || null,
          ...(values.password ? { password: values.password } : {}),
          profile: values.profile,
          is_active: values.is_active,
        })
        toast.success('Funcionário atualizado.')
      } else {
        if (!values.password) {
          form.setError('password', { message: 'Informe a senha' })
          return
        }
        await adminApi.createEmployee({
          name: values.name,
          company: values.company,
          email: values.email || undefined,
          username: values.username,
          password: values.password,
          profile: values.profile,
          is_active: values.is_active,
        })
        toast.success('Funcionário criado.')
      }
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
      await adminApi.deleteEmployee(deleting.id)
      toast.success('Funcionário excluído.')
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
      <div className="mb-3 flex shrink-0 justify-end">
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          Novo funcionário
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
                  <SortableHead label="Nome" field="name" sort={sort} order={order} onSort={toggleSort} />
                  <SortableHead label="Usuário" field="username" sort={sort} order={order} onSort={toggleSort} />
                  <SortableHead label="Empresa" field="company" sort={sort} order={order} onSort={toggleSort} />
                  <SortableHead label="Perfil" field="profile" sort={sort} order={order} onSort={toggleSort} />
                  <SortableHead label="Ativo" field="is_active" sort={sort} order={order} onSort={toggleSort} />
                  <TableHead className="w-24 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell>{employee.name}</TableCell>
                    <TableCell>{employee.username}</TableCell>
                    <TableCell>{employee.company}</TableCell>
                    <TableCell>{employee.profile}</TableCell>
                    <TableCell>{employee.is_active ? 'Sim' : 'Não'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Editar"
                        onClick={() => openEdit(employee)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Excluir"
                        onClick={() => setDeleting(employee)}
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
            <DialogTitle>
              {editing ? 'Editar funcionário' : 'Novo funcionário'}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? 'Deixe a senha em branco para mantê-la. O usuário de login não pode ser alterado.'
                : 'Preencha os dados do novo funcionário.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            {formError && (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            )}
            <Field>
              <FieldLabel htmlFor="e-name">Nome</FieldLabel>
              <Input id="e-name" {...form.register('name')} />
              <FieldError errors={[form.formState.errors.name]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="e-company">Empresa</FieldLabel>
              <Input id="e-company" {...form.register('company')} />
              <FieldError errors={[form.formState.errors.company]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="e-email">E-mail (opcional)</FieldLabel>
              <Input id="e-email" type="email" {...form.register('email')} />
              <FieldError errors={[form.formState.errors.email]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="e-username">Usuário</FieldLabel>
              <Input
                id="e-username"
                disabled={!!editing}
                {...form.register('username')}
              />
              <FieldError errors={[form.formState.errors.username]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="e-password">
                {editing ? 'Nova senha (opcional)' : 'Senha'}
              </FieldLabel>
              <Input
                id="e-password"
                type="password"
                autoComplete="new-password"
                {...form.register('password')}
              />
              <FieldError errors={[form.formState.errors.password]} />
            </Field>
            <Field>
              <FieldLabel>Perfil</FieldLabel>
              <Controller
                control={form.control}
                name="profile"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) =>
                      field.onChange(value as EmployeeProfile)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPERADOR_N1">Operador N1</SelectItem>
                      <SelectItem value="OPERADOR_N2">Operador N2</SelectItem>
                      <SelectItem value="ADMIN">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="e-active"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                  <FieldLabel htmlFor="e-active">Funcionário ativo</FieldLabel>
                </div>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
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
        title="Excluir funcionário"
        description={`Confirma a exclusão de ${deleting?.name}? Esta ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        deleting={deletingBusy}
      />
    </div>
  )
}
