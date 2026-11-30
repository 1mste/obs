import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Copy, Wifi } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/api/client'
import { claimVoucher, consultVouchers } from '@/api/vouchers'
import { formatDateBR } from '@/lib/dates'
import type { VoucherConsultResponse } from '@/types'

const searchSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome'),
  company: z.string().trim().min(1, 'Informe a empresa'),
})
type SearchValues = z.infer<typeof searchSchema>

interface RevealedVoucher {
  code: string
  claimed_at: string
}

function mapConsultError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detail === 'Visitor not found')
      return 'Visitante não encontrado. Confira nome e empresa.'
    if (error.detail === 'Registration is outside the valid period')
      return 'Cadastro fora do período válido de uso.'
  }
  return 'Não foi possível consultar. Tente novamente.'
}

function mapClaimError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detail === 'Visitor not found')
      return 'Visitante não encontrado. Refaça a consulta.'
    if (error.detail === 'Registration is outside the valid period')
      return 'Cadastro fora do período válido de uso.'
    if (error.detail === 'Visitor has reached the voucher limit')
      return 'Você já usou todos os vouchers disponíveis.'
    if (error.detail === 'No voucher available for the required duration')
      return 'Nenhum voucher disponível no momento. Procure um funcionário.'
    if (error.status === 429)
      return 'Muitas tentativas. Aguarde um instante e tente novamente.'
  }
  return 'Não foi possível liberar o voucher. Tente novamente.'
}

export default function Consultar() {
  const [result, setResult] = useState<VoucherConsultResponse | null>(null)
  const [slots, setSlots] = useState<RevealedVoucher[]>([])
  const [remaining, setRemaining] = useState(0)
  const [serverError, setServerError] = useState<string | null>(null)
  const [claiming, setClaiming] = useState(false)

  const form = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { name: '', company: '' },
  })

  async function onSearch(values: SearchValues) {
    setServerError(null)
    try {
      const response = await consultVouchers(values)
      setResult(response)
      setSlots(response.claimed_vouchers)
      setRemaining(response.remaining_slots ?? Number.POSITIVE_INFINITY)
    } catch (error) {
      setResult(null)
      setServerError(mapConsultError(error))
    }
  }

  async function onClaim() {
    const values = form.getValues()
    setServerError(null)
    setClaiming(true)
    try {
      const voucher = await claimVoucher(values)
      setSlots((current) => [
        ...current,
        { code: voucher.code, claimed_at: new Date().toISOString() },
      ])
      setRemaining((current) => Math.max(0, current - 1))
      toast.success('Voucher liberado. Anote ou copie o código.')
    } catch (error) {
      setServerError(mapClaimError(error))
    } finally {
      setClaiming(false)
    }
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code).then(
      () => toast.success('Código copiado'),
      () => toast.error('Não foi possível copiar'),
    )
  }

  const searching = form.formState.isSubmitting
  const unlimited = result?.max_vouchers === null
  const availableSlots = Number.isFinite(remaining) ? remaining : 0
  const searchedValues = result ? form.getValues() : null

  function backToForm() {
    setResult(null)
    setSlots([])
    setRemaining(0)
    setServerError(null)
  }

  return (
    <div className="flex flex-1 items-start justify-center p-4 py-6 sm:items-center sm:p-8">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div>
            <CardTitle className="text-xl font-semibold tracking-tight">
              Consultar vouchers
            </CardTitle>
            <CardDescription>
              Informe nome e empresa usados no cadastro.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {serverError}
            </div>
          )}

          {!result && (
            <form onSubmit={form.handleSubmit(onSearch)} className="space-y-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="name">Nome</FieldLabel>
                  <Input id="name" {...form.register('name')} />
                  <FieldError errors={[form.formState.errors.name]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="company">Empresa</FieldLabel>
                  <Input id="company" {...form.register('company')} />
                  <FieldError errors={[form.formState.errors.company]} />
                </Field>
              </FieldGroup>
              <div className="flex gap-2">
                <Button
                  render={<Link to="/" />}
                  variant="outline"
                  className="h-11 flex-1"
                >
                  Voltar
                </Button>
                <Button
                  type="submit"
                  className="h-11 flex-1"
                  disabled={searching}
                >
                  {searching ? 'Consultando…' : 'Consultar'}
                </Button>
              </div>
            </form>
          )}

          {result && searchedValues && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-secondary/50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Nome
                  </p>
                  <p className="text-sm font-medium">{searchedValues.name}</p>
                </div>
                <div className="rounded-lg border bg-secondary/50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Empresa
                  </p>
                  <p className="text-sm font-medium">{searchedValues.company}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Período válido: {formatDateBR(result.date_start)} a{' '}
                {formatDateBR(result.date_end)}
                {' — '}
                {unlimited
                  ? `${result.used_slots} voucher(s) em uso, sem limite de dispositivos`
                  : `${result.used_slots} de ${result.max_vouchers} voucher(s) em uso`}
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                {slots.map((slot) => (
                  <div
                    key={slot.code}
                    className="flex items-center justify-between rounded-lg border bg-secondary p-3"
                  >
                    <div className="flex items-center gap-2">
                      <Wifi className="size-4 text-primary" />
                      <code className="font-mono text-lg font-semibold tracking-wide">
                        {slot.code}
                      </code>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title="Copiar código"
                      onClick={() => copyCode(slot.code)}
                    >
                      <Copy className="size-4" />
                    </Button>
                  </div>
                ))}

                {Array.from({ length: availableSlots }, (_, index) => (
                  <div
                    key={`pending-${index}`}
                    className="flex items-center justify-between rounded-lg border border-dashed border-primary/40 p-3"
                  >
                    <Skeleton className="h-6 w-24" />
                    <Button
                      type="button"
                      size="sm"
                      disabled={claiming}
                      onClick={onClaim}
                    >
                      {claiming ? 'Liberando…' : 'Usar'}
                    </Button>
                  </div>
                ))}

                {unlimited && (
                  <div className="flex items-center justify-between rounded-md border border-dashed p-3">
                    <Skeleton className="h-6 w-24" />
                    <Button
                      type="button"
                      size="sm"
                      disabled={claiming}
                      onClick={onClaim}
                    >
                      {claiming ? 'Liberando…' : 'Usar'}
                    </Button>
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                className="h-11 w-full"
                onClick={backToForm}
              >
                Voltar
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
