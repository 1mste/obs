import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { KeyRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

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
import { ApiError, getToken, setSession, setToken } from '@/api/client'
import { login } from '@/api/auth'

const loginSchema = z.object({
  username: z.string().min(1, 'Informe o usuário'),
  password: z.string().min(1, 'Informe a senha'),
})
type LoginValues = z.infer<typeof loginSchema>

export default function AdminLogin() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  })

  useEffect(() => {
    if (getToken()) navigate('/admin/dashboard', { replace: true })
  }, [navigate])

  async function onSubmit(values: LoginValues) {
    setServerError(null)
    try {
      const { access_token, name, username, profile } = await login(values)
      setToken(access_token)
      setSession({ name, username, profile })
      navigate('/admin/dashboard')
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 || error.status === 403) {
          setServerError('Usuário ou senha inválidos.')
          return
        }
        if (error.status === 429) {
          setServerError('Muitas tentativas. Aguarde um instante e tente novamente.')
          return
        }
      }
      setServerError('Não foi possível entrar. Tente novamente.')
    }
  }

  const submitting = form.formState.isSubmitting

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <KeyRound className="size-4" />
              Acesso administrativo
            </CardTitle>
            <CardDescription>
              Exclusivo para funcionários com perfil Administrador.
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
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="username">Usuário</FieldLabel>
                <Input
                  id="username"
                  autoComplete="username"
                  {...form.register('username')}
                />
                <FieldError errors={[form.formState.errors.username]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Senha</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  {...form.register('password')}
                />
                <FieldError errors={[form.formState.errors.password]} />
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
                disabled={submitting}
              >
                {submitting ? 'Entrando…' : 'Entrar'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
