import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  Contact,
  LogOut,
  ScrollText,
  Ticket,
  TicketCheck,
  UserRound,
  Users,
} from 'lucide-react'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/Logo'
import { clearSession, clearToken, getSession, getToken } from '@/api/client'
import { EmployeePanel } from '@/components/admin/EmployeePanel'
import { VisitorPanel } from '@/components/admin/VisitorPanel'
import { VoucherPanel } from '@/components/admin/VoucherPanel'
import { ClaimPanel } from '@/components/admin/ClaimPanel'
import { LogPanel } from '@/components/admin/LogPanel'

const PANELS = [
  { value: 'employees', label: 'Funcionários', icon: Users, component: EmployeePanel },
  { value: 'visitors', label: 'Visitantes', icon: Contact, component: VisitorPanel },
  { value: 'vouchers', label: 'Vouchers', icon: Ticket, component: VoucherPanel },
  { value: 'claims', label: 'Resgates', icon: TicketCheck, component: ClaimPanel },
  { value: 'logs', label: 'Logs', icon: ScrollText, component: LogPanel },
] as const

type PanelValue = (typeof PANELS)[number]['value']

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') ?? ''
  const activePanel = PANELS.find((p) => p.value === tabParam) ?? PANELS[0]

  useEffect(() => {
    if (!getToken()) navigate('/admin')
  }, [navigate])

  function onPanelChange(value: PanelValue) {
    setSearchParams({ tab: value }, { replace: true })
  }

  function logout() {
    clearToken()
    clearSession()
    navigate('/admin')
  }

  return (
    <SidebarProvider>
      <DashboardShell
        activePanel={activePanel}
        onPanelChange={onPanelChange}
        onLogout={logout}
      />
    </SidebarProvider>
  )
}

function DashboardShell({
  activePanel,
  onPanelChange,
  onLogout,
}: {
  activePanel: (typeof PANELS)[number]
  onPanelChange: (value: PanelValue) => void
  onLogout: () => void
}) {
  const { setOpenMobile, toggleSidebar } = useSidebar()
  const ActiveComponent = activePanel.component
  const session = getSession()

  function select(value: PanelValue) {
    onPanelChange(value)
    setOpenMobile(false)
  }

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="flex flex-row items-center justify-between gap-2 p-4 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2">
          <Logo className="group-data-[collapsible=icon]:hidden" />
          <button
            type="button"
            aria-label="Expandir menu"
            title="Expandir menu"
            onClick={toggleSidebar}
            className="hidden size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground group-data-[collapsible=icon]:flex"
          >
            P
          </button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="size-7 text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden"
            title="Ocultar menu"
          >
            <ChevronLeft className="size-4" />
          </Button>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Painéis</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-2">
                {PANELS.map((panel) => (
                  <SidebarMenuItem key={panel.value}>
                    <SidebarMenuButton
                      isActive={panel.value === activePanel.value}
                      onClick={() => select(panel.value)}
                      tooltip={panel.label}
                      className="h-11 text-base [&_svg]:size-5 data-active:bg-[var(--action)]! data-active:text-primary-foreground! data-active:hover:bg-[var(--action-hover)]! hover:data-active:bg-[var(--action-hover)]! group-data-[collapsible=icon]:[&_svg]:!size-4 group-data-[collapsible=icon]:[&_span]:hidden"
                    >
                      <panel.icon className="size-5" />
                      <span>{panel.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="gap-2">
          <div
            className="flex items-center gap-3 overflow-hidden rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-2.5 group-data-[collapsible=icon]:hidden"
            title={`${session?.name ?? 'Administrador'} (${session?.username ?? 'admin'})`}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--action)] text-primary-foreground">
              <UserRound className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {session?.name ?? 'Administrador'}
              </p>
              <p className="truncate text-xs text-sidebar-foreground/70">
                {session?.username ?? 'admin'}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onLogout}
              className="size-8 shrink-0 text-sidebar-foreground/70 hover:text-sidebar-foreground"
              title="Sair"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={onLogout}
            className="hidden size-8 self-center group-data-[collapsible=icon]:flex"
            title="Sair"
          >
            <LogOut className="size-4" />
          </Button>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="flex items-center gap-2 border-b bg-card px-4 py-3 sm:px-6">
          <h1 className="text-lg font-semibold tracking-tight">
            {activePanel.label}
          </h1>
        </header>
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-6">
          <ActiveComponent />
        </main>
      </SidebarInset>
    </>
  )
}
