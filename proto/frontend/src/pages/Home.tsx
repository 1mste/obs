import { Link } from 'react-router-dom'
import { ArrowRight, Lock, Search, ShieldCheck, UserPlus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const EMPLOYEE_BADGE_BG = 'var(--badge-employee-bg)'
const EMPLOYEE_BADGE_FG = 'var(--badge-employee-fg)'
const VISITOR_BADGE_BG = 'var(--badge-visitor-bg)'
const VISITOR_BADGE_FG = 'var(--badge-visitor-fg)'

const ACTIONS = [
  {
    to: '/voucher/cadastrar',
    icon: UserPlus,
    title: 'Cadastrar visitante',
    description:
      'Libere vouchers de acesso Wi-Fi para seus visitantes de forma rápida e segura.',
    badge: 'Colaborador',
    badgeBg: EMPLOYEE_BADGE_BG,
    badgeFg: EMPLOYEE_BADGE_FG,
    iconBg: 'var(--card-icon-employee)',
    cta: 'Iniciar cadastro',
    variant: 'gradient' as const,
    note: 'Acesso exclusivo para funcionários',
    noteIcon: Lock,
  },
  {
    to: '/voucher/consultar',
    icon: Search,
    title: 'Consultar voucher',
    description:
      'Já possui um convite? Consulte seus vouchers disponíveis e visualize o código de rede.',
    badge: 'Visitante',
    badgeBg: VISITOR_BADGE_BG,
    badgeFg: VISITOR_BADGE_FG,
    iconBg: 'var(--card-icon-visitor)',
    cta: 'Consultar vouchers',
    variant: 'secondary-action' as const,
    note: 'Público para visitantes',
    noteIcon: ShieldCheck,
  },
]

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 p-4 sm:p-8">
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Vouchers Wi-Fi
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Sistema corporativo para geração e consulta de acesso temporário à
          rede interna de visitantes.
        </p>
      </div>
      <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
        {ACTIONS.map(
          ({
            to,
            icon: Icon,
            title,
            description,
            badge,
            badgeBg,
            badgeFg,
            iconBg,
            cta,
            variant,
            note,
            noteIcon: NoteIcon,
          }) => (
            <Card
              key={to}
              className="relative flex flex-col gap-4 p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className="flex size-11 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: iconBg }}
                >
                  <Icon className="size-5" />
                </div>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-medium"
                  style={{ backgroundColor: badgeBg, color: badgeFg }}
                >
                  {badge}
                </span>
              </div>
              <CardContent className="flex flex-1 flex-col gap-4 p-0">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {title}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {description}
                  </p>
                </div>
                <div className="mt-auto flex flex-col gap-2">
                  <Button
                    variant={variant}
                    render={
                      <Link to={to} className="w-full" />
                    }
                    className="h-11 w-full text-sm font-semibold"
                  >
                    {cta}
                    <ArrowRight className="size-4" />
                  </Button>
                  <p className="inline-flex items-center justify-center gap-1 text-xs text-muted-foreground">
                    <NoteIcon className="size-3.5" />
                    {note}
                  </p>
                </div>
              </CardContent>
            </Card>
          ),
        )}
      </div>
    </div>
  )
}
