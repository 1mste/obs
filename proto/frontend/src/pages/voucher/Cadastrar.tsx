import { useState } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2 } from 'lucide-react'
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/api/client'
import { verifyCredential } from '@/api/employees'
import { registerVisitors } from '@/api/visitors'
import { MAX_DAYS_N2, MAX_VISITORS_PER_REGISTRATION } from '@/config'
import type {
  EmployeeProfile,
  VisitorBatchCreate,
  VerifyCredentialRequest,
} from '@/types'

const PROFILE_LABELS: Record<EmployeeProfile, string> = {
  OPERADOR_N1: 'Operador N1 (1 dia)',
  OPERADOR_N2: 'Operador N2',
  ADMIN: 'Administrador',
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function mapRegistrationError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Credenciais inválidas. Confira usuário e senha.'
    if (error.status === 429)
      return 'Muitas tentativas. Aguarde um instante e tente novamente.'
    if (error.status === 422) {
      if (error.detail?.startsWith('Too many visitors'))
        return `Limite de visitantes excedido: máximo de ${MAX_VISITORS_PER_REGISTRATION} por envio.`
      if (error.detail?.startsWith('Invalid period'))
        return `Período não permitido para o seu perfil (máximo de ${MAX_DAYS_N2} dias).`
      if (error.detail === 'date_end must be on or after date_start')
        return 'A data final deve ser igual ou posterior à data inicial.'
    }
  }
  return 'Não foi possível concluir o cadastro. Tente novamente.'
}

const credentialSchema = z.object({
  username: z.string().min(1, 'Informe o usuário'),
  password: z.string().min(1, 'Informe a senha'),
})
type CredentialValues = z.infer<typeof credentialSchema>

const visitorSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome'),
  company: z.string().trim().min(1, 'Informe a empresa'),
})
const registrationSchema = z.object({
  visitors: z.array(visitorSchema).min(1, 'Adicione ao menos um visitante'),
  days: z.number().int().min(1).max(MAX_DAYS_N2),
})
type RegistrationValues = z.infer<typeof registrationSchema>

export default function Cadastrar() {
  const [credentials, setCredentials] = useState<VerifyCredentialRequest | null>(null)
  const [profile, setProfile] = useState<EmployeeProfile | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const credentialForm = useForm<CredentialValues>({
    resolver: zodResolver(credentialSchema),
    defaultValues: { username: '', password: '' },
  })

  const registrationForm = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { visitors: [{ name: '', company: '' }], days: 1 },
  })
  const { fields, append, remove } = useFieldArray({
    control: registrationForm.control,
    name: 'visitors',
  })

  async function onVerify(values: CredentialValues) {
    setServerError(null)
    try {
      const { profile: verifiedProfile } = await verifyCredential(values)
      setCredentials(values)
      setProfile(verifiedProfile)
    } catch (error) {
      setServerError(mapRegistrationError(error))
    }
  }

  async function onRegister(values: RegistrationValues) {
    if (!credentials) return
    setServerError(null)

    const start = new Date()
    const end = new Date()
    const days = profile === 'OPERADOR_N1' ? 1 : values.days
    end.setDate(end.getDate() + days - 1)

    const payload: VisitorBatchCreate = {
      username: credentials.username,
      password: credentials.password,
      visitors: values.visitors,
      date_start: formatDate(start),
      date_end: formatDate(end),
    }

    try {
      const created = await registerVisitors(payload)
      toast.success(
        `${created.length} visitante${created.length > 1 ? 's' : ''} cadastrado${
          created.length > 1 ? 's' : ''
        } com sucesso.`,
      )
      registrationForm.reset({ visitors: [{ name: '', company: '' }], days: 1 })
      credentialForm.reset()
      setCredentials(null)
      setProfile(null)
    } catch (error) {
      setServerError(mapRegistrationError(error))
    }
  }

  const verifying = credentialForm.formState.isSubmitting
  const registering = registrationForm.formState.isSubmitting

  return (
    <div className="flex flex-1 items-start justify-center p-4 py-6 sm:items-center sm:p-8">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div>
            <CardTitle className="text-xl font-semibold tracking-tight">
              Cadastrar visitantes
            </CardTitle>
            <CardDescription>
              {credentials
                ? `Passo 2 de 2 — Visitantes · perfil ${PROFILE_LABELS[profile ?? 'OPERADOR_N1']}`
                : 'Passo 1 de 2 — Confirme sua identidade de funcionário'}
            </CardDescription>
          </div>
          <div className="mt-2 flex gap-1.5">
            <span className="h-1.5 flex-1 rounded-full bg-primary" />
            <span
              className={
                credentials
                  ? 'h-1.5 flex-1 rounded-full bg-primary'
                  : 'h-1.5 flex-1 rounded-full bg-muted'
              }
            />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {serverError}
            </div>
          )}

          {!credentials && (
            <form
              onSubmit={credentialForm.handleSubmit(onVerify)}
              className="space-y-4"
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="username">Usuário</FieldLabel>
                  <Input
                    id="username"
                    autoComplete="username"
                    {...credentialForm.register('username')}
                  />
                  <FieldError
                    errors={[credentialForm.formState.errors.username]}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">Senha</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    {...credentialForm.register('password')}
                  />
                  <FieldError
                    errors={[credentialForm.formState.errors.password]}
                  />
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
                  disabled={verifying}
                >
                  {verifying ? 'Verificando…' : 'Confirmar identidade'}
                </Button>
              </div>
            </form>
          )}

          {credentials && profile && (
            <form
              onSubmit={registrationForm.handleSubmit(onRegister)}
              className="flex flex-col gap-4"
            >
              <FieldGroup className="flex flex-col gap-3">
                <Field>
                  <FieldLabel>Visitantes</FieldLabel>
                  <FieldDescription>
                    Até {MAX_VISITORS_PER_REGISTRATION} visitantes por envio.
                  </FieldDescription>
                  <div className="space-y-3">
                    {fields.map((field, index) => (
                      <div
                        key={field.id}
                        className="flex items-start gap-2 rounded-md border p-3"
                      >
                        <div className="grid flex-1 gap-3 sm:grid-cols-2">
                          <Field>
                            <FieldLabel htmlFor={`visitors.${index}.name`}>
                              Nome
                            </FieldLabel>
                            <Input
                              id={`visitors.${index}.name`}
                              {...registrationForm.register(
                                `visitors.${index}.name`,
                              )}
                            />
                            <FieldError
                              errors={[
                                registrationForm.formState.errors.visitors?.[
                                  index
                                ]?.name,
                              ]}
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor={`visitors.${index}.company`}>
                              Empresa
                            </FieldLabel>
                            <Input
                              id={`visitors.${index}.company`}
                              {...registrationForm.register(
                                `visitors.${index}.company`,
                              )}
                            />
                            <FieldError
                              errors={[
                                registrationForm.formState.errors.visitors?.[
                                  index
                                ]?.company,
                              ]}
                            />
                          </Field>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="mt-6"
                          disabled={fields.length <= 1}
                          onClick={() => remove(index)}
                          title="Remover visitante"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 self-start"
                    disabled={fields.length >= MAX_VISITORS_PER_REGISTRATION}
                    onClick={() => append({ name: '', company: '' })}
                  >
                    <Plus className="mr-2 size-4" />
                    Adicionar visitante
                  </Button>
                  <FieldError
                    errors={[registrationForm.formState.errors.visitors?.root]}
                  />
                </Field>

                {profile !== 'OPERADOR_N1' ? (
                  <Field>
                    <FieldLabel>Período de acesso</FieldLabel>
                    <Controller
                      control={registrationForm.control}
                      name="days"
                      render={({ field }) => (
                        <Select
                          value={String(field.value)}
                          onValueChange={(value) =>
                            field.onChange(Number(value))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione os dias" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from(
                              { length: MAX_DAYS_N2 },
                              (_, i) => i + 1,
                            ).map((day) => (
                              <SelectItem key={day} value={String(day)}>
                                {day} {day === 1 ? 'dia' : 'dias'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldDescription>
                      O mesmo período vale para todos os visitantes deste envio.
                    </FieldDescription>
                  </Field>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Perfil Operador N1: o acesso cadastrado é válido somente hoje
                    (1 dia).
                  </p>
                )}
              </FieldGroup>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1"
                  onClick={() => {
                    setCredentials(null)
                    setProfile(null)
                    setServerError(null)
                  }}
                >
                  Voltar
                </Button>
                <Button
                  type="submit"
                  className="h-11 flex-1"
                  disabled={registering}
                >
                  {registering ? 'Cadastrando…' : 'Cadastrar visitantes'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
