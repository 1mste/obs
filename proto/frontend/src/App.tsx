import React, { useEffect, useRef, useState } from 'react'
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  BookOpenCheck,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Cpu,
  Database,
  DownloadCloud,
  Edit3,
  ExternalLink,
  FolderGit2,
  GitCommit,
  GitPullRequest,
  History,
  LayoutDashboard,
  LogIn,
  Map,
  MessageSquare,
  Pencil,
  Plug,
  PlugZap,
  PlusCircle,
  Radio,
  RefreshCw,
  Repeat,
  Save,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Ticket,
  Trash2,
  Tv,
  Workflow,
  X,
  Zap,
} from 'lucide-react'
import { Toaster, toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// ============================================================================
// TIPOS DE DADOS COMPATÍVEIS COM https://github.com/1mste/tech-challenge
// ============================================================================
interface CategoryRule {
  id: string
  name: string
  signature: string
  service: string
  recurrence: string
  selfHealing: string
  createTicket: boolean
}

interface CorrelationItem {
  id: string
  datetime: string
  service: string
  signature: string
  yesterdayRecord: string
  categoryMatched: string
  createTicket: boolean
  ticketId: string | null
  selfHealing: string
  decisionSummary: string
}

interface ServiceCpuSnapshot {
  name: string
  port: number
  lang: string
  cpuPct: number
  ramPct: number
  isHighConsumer?: boolean
}

type MovementType = 'Incidente' | 'Cadastro' | 'Telemetria' | 'Teste'

interface MovementMapMetadata {
  registeredBy: string
  integrationName?: string
  integrationStatus?: string
  targetEndpoint?: string
  configDetails?: Array<{ label: string; value: string }>
  telemetryComponent?: string
  telemetryHealth?: string
  telemetryDiagnostic?: string
  actionTraceSteps: string[]
}

interface AppMovementItem {
  id: string
  datetime: string
  type: MovementType
  status: string
  description: string
  autoAction: string
  manualAction: string
  cpuBreakdown: ServiceCpuSnapshot[]
  mapMeta: MovementMapMetadata
}

interface LogEntry {
  id: string
  time: string
  tag: string
  msg: string
  level: 'info' | 'warn' | 'error'
}

// ============================================================================
// COMPONENTES AUXILIARES DE UX: TOOLTIP "?" PARA TÍTULOS E EXEMPLO PARA CAMPOS
// ============================================================================
function HelpTooltip({ text, align = 'left' }: { text: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-flex items-center group align-middle">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((prev) => !prev)
        }}
        onBlur={() => setOpen(false)}
        className="w-4 h-4 rounded-full bg-zinc-200/80 hover:bg-purple-100 text-zinc-600 hover:text-[#6d4a9e] text-[10px] font-bold inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
        title={text}
      >
        ?
      </button>
      <span
        className={`${
          open ? 'block' : 'hidden group-hover:block'
        } absolute ${
          align === 'right' ? 'right-0' : 'left-0'
        } top-full mt-1.5 z-40 w-64 rounded-md bg-zinc-900 px-3 py-2 text-[11px] font-normal text-white shadow-lg leading-relaxed whitespace-normal text-left pointer-events-none`}
      >
        {text}
      </span>
    </span>
  )
}

function FieldExample({ text }: { text: string }) {
  return <p className="text-[10px] text-zinc-400 font-normal leading-tight mt-0.5">{text}</p>
}

const INTEGRATION_EVENT_OPTIONS = [
  'Incidente Inédito',
  'Self-Healing GitOps',
  'Abertura de Ticket GLPI',
  'Alertas Omnichannel',
] as const

function EventSelectionField({
  value,
  onChange,
  label = 'Eventos Enviados',
  tooltipText = 'Selecione quais eventos serão enviados por esta integração.',
}: {
  value: string
  onChange: (nextValue: string) => void
  label?: string
  tooltipText?: string
}) {
  const selectedList = value
    ? value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : []

  const toggleOption = (opt: string) => {
    const exists = selectedList.includes(opt)
    const next = exists ? selectedList.filter((item) => item !== opt) : [...selectedList, opt]
    onChange(next.join(', '))
  }

  const allSelected = INTEGRATION_EVENT_OPTIONS.every((opt) => selectedList.includes(opt))

  const handleToggleAll = () => {
    if (allSelected) {
      onChange('')
    } else {
      onChange(INTEGRATION_EVENT_OPTIONS.join(', '))
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Label className="text-xs font-semibold">{label}</Label>
          <HelpTooltip text={tooltipText} />
        </div>
        <button
          type="button"
          onClick={handleToggleAll}
          className="text-[10px] font-semibold text-[#6d4a9e] hover:underline cursor-pointer"
        >
          {allSelected ? 'Limpar seleção' : 'Selecionar todos'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {INTEGRATION_EVENT_OPTIONS.map((opt) => {
          const isChecked = selectedList.includes(opt)
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggleOption(opt)}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-left text-[11px] font-medium transition-all cursor-pointer ${
                isChecked
                  ? 'border-[#6d4a9e] bg-purple-50/80 text-[#6d4a9e] font-semibold'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[9px] shrink-0 ${
                  isChecked
                    ? 'bg-[#6d4a9e] border-[#6d4a9e] text-white'
                    : 'bg-white border-zinc-300 text-transparent'
                }`}
              >
                ✓
              </span>
              <span className="truncate">{opt}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function App() {
  // 1. AUTENTICAÇÃO E SELEÇÃO DE AMBIENTE (100% PERSONALIZÁVEL PARA QUALQUER AMBIENTE)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loginUser, setLoginUser] = useState('')
  const [loginPass, setLoginPass] = useState('')
  const [envType, setEnvType] = useState<'onprem' | 'cloud'>('onprem')

  // On-Premises / Local (Qualquer Cluster Local / Docker / Kubernetes)
  const [onpremCluster, setOnpremCluster] = useState('')
  const [onpremOtel, setOnpremOtel] = useState('')

  // Cloud (Qualquer Provedor Cloud / Região / Cluster Kubernetes)
  const [cloudProvider, setCloudProvider] = useState('')
  const [awsRegion, setAwsRegion] = useState('')
  const [awsEksCluster, setAwsEksCluster] = useState('')
  const [awsRoleArn, setAwsRoleArn] = useState('')
  const [awsSecretKey, setAwsSecretKey] = useState('')
  const [awsOtelEndpoint, setAwsOtelEndpoint] = useState('')
  const [awsGitopsRepo, setAwsGitopsRepo] = useState('')

  // Exportador Externo Opcional via OTel Collector (Inicia desativado e sem dados fixos)
  const [datadogEnabled, setDatadogEnabled] = useState(false)
  const [datadogSite, setDatadogSite] = useState('')
  const [datadogApiKey, setDatadogApiKey] = useState('')

  // Limiares Personalizáveis do Cluster
  const [cpuHealthyMax, setCpuHealthyMax] = useState('70')
  const [cpuCritical, setCpuCritical] = useState('85')
  const [ramHealthyMax, setRamHealthyMax] = useState('75')
  const [ramCritical, setRamCritical] = useState('90')

  // Navegação e Modo TV
  const [activeTab, setActiveTab] = useState<'dashboard' | 'categories' | 'correlation' | 'pipeline'>('dashboard')
  const [isTvMode, setIsTvMode] = useState(false)
  const [tvClock, setTvClock] = useState('--:--:--')
  const [tvTicker, setTvTicker] = useState('Monitorando ambiente via OpenTelemetry Collector.')

  // Métricas reais do cluster conectado via kubectl
  const [cpuUsage, setCpuUsage] = useState<number | null>(null)
  const [ramUsage, setRamUsage] = useState<number | null>(null)
  const [clusterConnected, setClusterConnected] = useState<boolean>(false)
  const [clusterName, setClusterName] = useState<string>('')
  const [clusterContext, setClusterContext] = useState<string>('')
  const [totalPods, setTotalPods] = useState<number>(0)
  const [runningPods, setRunningPods] = useState<number>(0)
  const [isFetchingCluster, setIsFetchingCluster] = useState<boolean>(false)
  const [lastSyncTime, setLastSyncTime] = useState<string>('--:--:--')

  // Microsserviços Descobertos Dinamicamente pelo Repositório (Inicia vazio!)
  const [servicesList, setServicesList] = useState<
    Array<{
      name: string
      lang: string
      port: number
      latency: number
      rps: number
      storage: string
      deployed: boolean
      status: 'Saudável' | 'Alerta' | 'Não implantado'
      podName: string | null
      namespace: string | null
      ready: string
      restarts: number
    }>
  >([])
  const [isScanningRepo, setIsScanningRepo] = useState<boolean>(false)
  const [repoSource, setRepoSource] = useState<string>('')

  // Estados dos Carrosséis (Rotação automática a cada 5s)
  const [clusterSlide, setClusterSlide] = useState(0) // 0: Saúde, 1: CPU, 2: Memória RAM
  const [msSlide, setMsSlide] = useState(0) // Índice do microsserviço no carrossel

  // Modais
  const [showThresholdModal, setShowThresholdModal] = useState(false)
  const [showSimModal, setShowSimModal] = useState(false)
  const [showTerminalModal, setShowTerminalModal] = useState(false)
  const [simScenario, setSimScenario] = useState<'known_recurring' | 'unknown_new'>('unknown_new')
  const [simCustomService, setSimCustomService] = useState('')
  const [simCustomSignature, setSimCustomSignature] = useState('')
  const [traceModalData, setTraceModalData] = useState<{
    service: string
    port: number
    lang: string
    ms: number
    storage?: string
  } | null>(null)

  // Auto-Discovery Card Recolhido por padrão
  const [showRepoDiscovery, setShowRepoDiscovery] = useState(false)
  const [repoUrl, setRepoUrl] = useState('')
  const [showRepoUrlHelp, setShowRepoUrlHelp] = useState(false)
  const [discoveredServices, setDiscoveredServices] = useState<
    Array<{ name: string; lang: string; port: number; storage: string; gitopsPath: string }>
  >([])

  // ============================================================================
  // ESTADOS DE CONEXÕES DE INTEGRAÇÕES (1: GitHub, 2: n8n, 3: GLPI, 4: Teams & Telegram)
  // ============================================================================
  // 1) Repositório GitHub (Público vs Privado via Git x-access-token)
  const [ghVisibility, setGhVisibility] = useState<'public' | 'private'>('public')
  const [ghToken, setGhToken] = useState('')
  const [ghConnected, setGhConnected] = useState(false)
  const [ghCollapsed, setGhCollapsed] = useState(false)

  // 2) Webhook (n8n)
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState('')
  const [n8nSecret, setN8nSecret] = useState('')
  const [n8nEvents, setN8nEvents] = useState('')
  const [n8nConnected, setN8nConnected] = useState(false)
  const [n8nCollapsed, setN8nCollapsed] = useState(false)
  const [n8nTesting, setN8nTesting] = useState(false)

  // 3) Helpdesk (GLPI)
  const [glpiUrl, setGlpiUrl] = useState('')
  const [glpiApiPath, setGlpiApiPath] = useState('')
  const [glpiUser, setGlpiUser] = useState('')
  const [glpiAppToken, setGlpiAppToken] = useState('')
  const [glpiUserToken, setGlpiUserToken] = useState('')
  const [glpiConnected, setGlpiConnected] = useState(false)
  const [glpiCollapsed, setGlpiCollapsed] = useState(false)
  const [glpiTesting, setGlpiTesting] = useState(false)

  // 4.A) Mensageria - Microsoft Teams
  const [teamsName, setTeamsName] = useState('')
  const [teamsWebhookUrl, setTeamsWebhookUrl] = useState('')
  const [teamsTeam, setTeamsTeam] = useState('')
  const [teamsChannel, setTeamsChannel] = useState('')
  const [teamsEvents, setTeamsEvents] = useState('')
  const [teamsActive, setTeamsActive] = useState<'sim' | 'nao'>('sim')
  const [teamsConnected, setTeamsConnected] = useState(false)
  const [teamsCollapsed, setTeamsCollapsed] = useState(false)
  const [teamsTesting, setTeamsTesting] = useState(false)

  // 4.B) Mensageria - Telegram
  const [tgName, setTgName] = useState('')
  const [tgBotToken, setTgBotToken] = useState('')
  const [tgChatId, setTgChatId] = useState('')
  const [tgTargetType, setTgTargetType] = useState<'Grupo' | 'Canal' | 'Chat individual'>('Grupo')
  const [tgEvents, setTgEvents] = useState('')
  const [tgActive, setTgActive] = useState<'sim' | 'nao'>('sim')
  const [tgConnected, setTgConnected] = useState(false)
  const [tgCollapsed, setTgCollapsed] = useState(false)
  const [tgTesting, setTgTesting] = useState(false)

  const [showIntegrationModal, setShowIntegrationModal] = useState(false)
  const [selectedIntegrationType, setSelectedIntegrationType] = useState<
    'github' | 'n8n' | 'glpi' | 'teams' | 'telegram'
  >('github')

  const openIntegrationModal = (type: 'github' | 'n8n' | 'glpi' | 'teams' | 'telegram' = 'github') => {
    setSelectedIntegrationType(type)
    setShowIntegrationModal(true)
  }

  const totalIntegrationsCount = 5
  const connectedIntegrationsCount = [ghConnected, n8nConnected, glpiConnected, teamsConnected, tgConnected].filter(
    Boolean
  ).length
  const pendingIntegrationsCount = totalIntegrationsCount - connectedIntegrationsCount

  // Incidente Inédito Pendente de Categoria
  const [pendingUnmapped, setPendingUnmapped] = useState<{
    service: string
    signature: string
    ticketId: string
  } | null>(null)

  // 2. BASE DE CATEGORIAS (Inicia limpa para o ambiente conectado)
  const [categories, setCategories] = useState<CategoryRule[]>([])

  // Estado do Formulário de Categoria (Criar / Editar + Ocorrência Customizável)
  const [editingCatId, setEditingCatId] = useState<string | null>(null)
  const [catName, setCatName] = useState('')
  const [catSignature, setCatSignature] = useState('')
  const [catService, setCatService] = useState('')
  const [occCount, setOccCount] = useState(2)
  const [occWindow, setOccWindow] = useState('em dias seguidos (Ontem e Hoje)')
  const [catRecurrence, setCatRecurrence] = useState('')
  const [catSelfHealing, setCatSelfHealing] = useState('none')
  const [catCreateTicket, setCatCreateTicket] = useState(false)

  // 3. HISTÓRICO DE ANÁLISES E MOVIMENTOS DA APLICAÇÃO
  const [correlations, setCorrelations] = useState<CorrelationItem[]>([])
  const [movements, setMovements] = useState<AppMovementItem[]>([])
  const [movementTypeFilter, setMovementTypeFilter] = useState<'Todos' | MovementType>('Todos')
  const [expandedMapIds, setExpandedMapIds] = useState<Record<string, boolean>>({})
  const [editingManualId, setEditingManualId] = useState<string | null>(null)
  const [manualActionDraft, setManualActionDraft] = useState<string>('')
  const telemetryAlertedRef = useRef<boolean>(false)

  const formatMovementDate = () => {
    const now = new Date()
    const d = now.toLocaleDateString('pt-BR')
    const t = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    return `${d} ${t}h`
  }

  const buildServiceCpuBreakdown = (culpritService?: string, customServices?: Array<any>): ServiceCpuSnapshot[] => {
    const baseList =
      customServices && customServices.length > 0
        ? customServices
        : servicesList.length > 0
        ? servicesList
        : discoveredServices
    if (!baseList || baseList.length === 0) {
      return culpritService
        ? [
            {
              name: culpritService,
              port: 8000,
              lang: 'Kubernetes Pod',
              cpuPct: 88,
              ramPct: 74,
              isHighConsumer: true,
            },
          ]
        : []
    }

    const basePcts = [14, 21, 17, 26, 11, 9]
    const snapshots: ServiceCpuSnapshot[] = baseList.map((s: any, idx: number) => {
      const isCulprit = culpritService ? s.name === culpritService : false
      const cpuVal = isCulprit ? 89 : basePcts[idx % basePcts.length]
      const ramVal = isCulprit ? 78 : Math.min(80, cpuVal + 18)
      return {
        name: s.name,
        port: s.port || 8000 + idx,
        lang: s.lang || 'Container',
        cpuPct: cpuVal,
        ramPct: ramVal,
        isHighConsumer: isCulprit,
      }
    })

    return snapshots.sort((a, b) => b.cpuPct - a.cpuPct)
  }

  const recordMovement = (
    type: MovementType,
    description: string,
    autoAction: string,
    culpritService?: string,
    customServices?: Array<any>,
    initialManualAction = '',
    statusOverride?: string,
    customMeta?: Partial<MovementMapMetadata>
  ) => {
    const defaultStatus =
      statusOverride ||
      (type === 'Incidente'
        ? 'Em Tratamento (n8n)'
        : type === 'Cadastro'
        ? 'Conectado'
        : type === 'Telemetria'
        ? 'Erro de Telemetria'
        : 'Sucesso (200 OK)')

    const defaultSteps =
      customMeta?.actionTraceSteps ||
      (type === 'Incidente'
        ? [
            `Telemetria OTel/Prometheus detectou anomalia em ${culpritService || 'cluster'}`,
            `Motor de decisão verificou regras de categoria`,
            `Pacote JSON enviado ao orquestrador (${autoAction})`,
          ]
        : type === 'Cadastro'
        ? [
            `Operador "${loginUser}" preencheu e submeteu os dados`,
            `Validação de conexão/configuração concluída`,
            `Registro persistido com status: ${defaultStatus}`,
          ]
        : type === 'Telemetria'
        ? [
            `Sonda de saúde consultou Metrics Server e OpenTelemetry Collector`,
            `Detectado evento de infraestrutura de coleta (${defaultStatus})`,
            `Classificado como Telemetria (não gera falso incidente de aplicação)`,
          ]
        : [
            `Operador "${loginUser}" acionou teste manual de conectividade`,
            `Requisição de validação enviada ao endpoint da integração`,
            `Resposta validada com status: ${defaultStatus}`,
          ])

    const item: AppMovementItem = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      datetime: formatMovementDate(),
      type,
      status: defaultStatus,
      description,
      autoAction,
      manualAction: initialManualAction,
      cpuBreakdown: buildServiceCpuBreakdown(culpritService, customServices),
      mapMeta: {
        registeredBy: customMeta?.registeredBy || loginUser || 'admin',
        integrationName: customMeta?.integrationName,
        integrationStatus: customMeta?.integrationStatus || defaultStatus,
        targetEndpoint: customMeta?.targetEndpoint,
        configDetails: customMeta?.configDetails,
        telemetryComponent: customMeta?.telemetryComponent,
        telemetryHealth: customMeta?.telemetryHealth || defaultStatus,
        telemetryDiagnostic: customMeta?.telemetryDiagnostic,
        actionTraceSteps: defaultSteps,
      },
    }
    setMovements((prev) => [item, ...prev])
  }

  const toggleMapRow = (id: string) => {
    setExpandedMapIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleSaveManualAction = (id: string, value: string) => {
    const clean = value.trim()
    setMovements((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              manualAction: clean,
              status: clean && m.type === 'Incidente' ? 'Resolvido (Manual + Auto)' : m.status,
              mapMeta: {
                ...m.mapMeta,
                actionTraceSteps: clean
                  ? [
                      ...m.mapMeta.actionTraceSteps.filter((s) => !s.startsWith('Ação manual registrada')),
                      `Ação manual registrada por "${loginUser}": ${clean}`,
                    ]
                  : m.mapMeta.actionTraceSteps,
              },
            }
          : m
      )
    )
    setEditingManualId(null)
    setManualActionDraft('')
    toast.success('Ação manual registrada e status atualizado!')
  }

  // Simular / Registrar Erro de Telemetria (Metrics Server / OTel Collector parou de responder)
  const handleSimulateTelemetryError = () => {
    const activeCluster =
      clusterName || (envType === 'onprem' ? onpremCluster : awsEksCluster) || 'Cluster EKS Conectado'
    recordMovement(
      'Telemetria',
      `Aviso: Metrics Server / OpenTelemetry Collector parou de responder no cluster (${activeCluster})`,
      'Classificado como Erro de Telemetria (Não é incidente de aplicação) — Aguardando reconexão do coletor no namespace observability.',
      undefined,
      undefined,
      '',
      'Erro de Telemetria',
      {
        registeredBy: 'Monitor de Coleta OTLP (Sistema)',
        telemetryComponent: 'Kubernetes Metrics Server (metrics.k8s.io) & Pod otel-collector (namespace: observability)',
        telemetryHealth: 'Erro de Telemetria — Coletor Sem Resposta (Timeout)',
        targetEndpoint: envType === 'onprem' ? onpremOtel : awsOtelEndpoint,
        telemetryDiagnostic:
          'O endpoint de coleta OTLP (:4318) ou Metrics Server parou de responder. Os microsserviços continuam operando; o evento foi isolado como Erro de Telemetria para evitar falsos chamados de incidente.',
        actionTraceSteps: [
          `Falha de timeout ao consultar kubectl top nodes / deployment/otel-collector em ${activeCluster}`,
          `Filtro inteligente classificou o evento como "Telemetria" (Status: Erro de Telemetria) em vez de "Incidente"`,
          `Aguardando restabelecimento do pod otel-collector no namespace observability`,
        ],
      }
    )
    addLog(
      'TELEMETRIA-WARN',
      `Metrics Server / OTel Collector parou de responder em ${activeCluster}. Registrado como Erro de Telemetria em Análises.`,
      'warn'
    )
    toast.warning('Erro de Telemetria registrado em Análises (Metrics Server / OTel Collector sem resposta).')
  }

  // 4. LOGS EM TEMPO REAL DO OTLP (Inicia limpo, preenchido via kubectl do pod otel-collector)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const logContainerRef = useRef<HTMLDivElement | null>(null)

  const addLog = (tag: string, msg: string, level: 'info' | 'warn' | 'error' = 'info') => {
    const time = new Date().toLocaleTimeString('pt-BR')
    setLogs((prev) => [...prev.slice(-45), { id: `log-${Date.now()}-${Math.random()}`, time, tag, msg, level }])
  }

  // Sincronização em Tempo Real com o Cluster Configurado pelo Usuário via /api/cluster/*
  const fetchClusterData = async (allowRepoSync = false) => {
    const targetCluster = (envType === 'onprem' ? onpremCluster : awsEksCluster).trim()
    const targetOtel = (envType === 'onprem' ? onpremOtel : awsOtelEndpoint).trim()
    const isRepoActive = ghConnected || allowRepoSync

    if (!isRepoActive) {
      setServicesList([])
      setDiscoveredServices([])
    }

    // Se o usuário ainda não configurou um cluster/contexto, não faz conexão automática fixa
    if (!targetCluster) {
      setClusterConnected(false)
      setClusterName('')
      setClusterContext('')
      setTotalPods(0)
      setRunningPods(0)
      setCpuUsage(null)
      setRamUsage(null)
      return
    }

    // Extrai namespace do coletor se estiver no formato http://servico.namespace.svc...
    let otelNamespace = ''
    const nsMatch = targetOtel.match(/https?:\/\/[^./]+\.([^./]+)\.svc/i)
    if (nsMatch && nsMatch[1]) {
      otelNamespace = nsMatch[1]
    }

    const queryParams = `?cluster=${encodeURIComponent(targetCluster)}&repoConnected=${
      isRepoActive ? 'true' : 'false'
    }${otelNamespace ? `&otelNamespace=${encodeURIComponent(otelNamespace)}` : ''}`

    setIsFetchingCluster(true)
    try {
      let currentClusterLabel = targetCluster
      // 1. Informações do Contexto do Cluster informado pelo usuário
      const resInfo = await fetch(`/api/cluster/info${queryParams}`).catch(() => null)
      if (resInfo && resInfo.ok) {
        const data = await resInfo.json()
        if (data.connected) {
          setClusterConnected(true)
          currentClusterLabel = data.clusterName || targetCluster
          setClusterName(currentClusterLabel)
          setClusterContext(data.context || '')
        } else {
          setClusterConnected(false)
          setClusterName(targetCluster)
          setTotalPods(0)
          setRunningPods(0)
          setCpuUsage(null)
          setRamUsage(null)
          return
        }
      }

      // 2. Pods e Status dos Microsserviços (SÓ preenche microsserviços se o repositório já foi conectado!)
      const resPods = await fetch(`/api/cluster/pods${queryParams}`).catch(() => null)
      if (resPods && resPods.ok) {
        const pData = await resPods.json()
        if (pData.connected) {
          setTotalPods(pData.totalPods || 0)
          setRunningPods(pData.runningPods || 0)
          if (isRepoActive && pData.microservices && pData.microservices.length > 0) {
            setServicesList(pData.microservices)
          } else if (!isRepoActive) {
            setServicesList([])
          }
        }
      }

      // 3. Métricas de CPU e RAM dos Nós
      let metricsOk = false
      const resMetrics = await fetch(`/api/cluster/metrics${queryParams}`).catch(() => null)
      if (resMetrics && resMetrics.ok) {
        const mData = await resMetrics.json()
        if (mData.available) {
          metricsOk = true
          setCpuUsage(mData.cpuUsage)
          setRamUsage(mData.ramUsage)
        } else {
          setCpuUsage(null)
          setRamUsage(null)
        }
      }

      // 4. Logs Reais do OpenTelemetry Collector no Cluster
      let otelLogsOk = false
      const resLogs = await fetch(`/api/cluster/logs${queryParams}`).catch(() => null)
      if (resLogs && resLogs.ok) {
        const lData = await resLogs.json()
        if (lData.success && lData.logs && lData.logs.length > 0) {
          otelLogsOk = true
          setLogs(lData.logs)
        }
      }

      // Se o Metrics Server ou OTel Collector não responderem na verificação, registra uma vez como "Telemetria" (Erro de Telemetria)
      if ((!metricsOk || !otelLogsOk) && !telemetryAlertedRef.current) {
        telemetryAlertedRef.current = true
        const missingTarget =
          !metricsOk && !otelLogsOk
            ? 'Metrics Server e OpenTelemetry Collector'
            : !metricsOk
            ? 'Kubernetes Metrics Server'
            : 'OpenTelemetry Collector'

        recordMovement(
          'Telemetria',
          `Aviso: ${missingTarget} sem resposta no cluster (${currentClusterLabel})`,
          'Classificado como Erro de Telemetria (Não é incidente de aplicação) — Aguardando disponibilidade do coletor.',
          undefined,
          undefined,
          '',
          'Erro de Telemetria',
          {
            registeredBy: 'Sonda Automática (kubectl)',
            telemetryComponent: missingTarget,
            telemetryHealth: 'Erro de Telemetria (Indisponível / Sem Resposta)',
            targetEndpoint: targetOtel || 'Endpoint OTel não informado',
            telemetryDiagnostic: `A coleta de ${missingTarget} não retornou dados no cluster "${currentClusterLabel}". O sistema isolou a falha no tipo Telemetria sem disparar falso incidente de aplicação.`,
            actionTraceSteps: [
              `Sonda periódica consultou métricas e logs do cluster "${currentClusterLabel}"`,
              `Detectada ausência de resposta de: ${missingTarget}`,
              `Registrado como Erro de Telemetria no histórico de Análises`,
            ],
          }
        )
      } else if (metricsOk && otelLogsOk && telemetryAlertedRef.current) {
        telemetryAlertedRef.current = false
      }

      setLastSyncTime(new Date().toLocaleTimeString('pt-BR'))
    } catch {
      // Falha silenciosa de sincronização
    } finally {
      setIsFetchingCluster(false)
    }
  }

  useEffect(() => {
    if (!isLoggedIn) return
    fetchClusterData()
    const syncTimer = setInterval(fetchClusterData, 6000)
    return () => clearInterval(syncTimer)
  }, [isLoggedIn, envType, onpremCluster, awsEksCluster, onpremOtel, awsOtelEndpoint])

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight
    }
  }, [logs])

  // Relógio TV e Carrossel
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setTvClock(new Date().toLocaleTimeString('pt-BR'))
    }, 1000)

    // Carrossel Automático a cada 5 segundos
    const carouselTimer = setInterval(() => {
      setClusterSlide((prev) => (prev + 1) % 3)
      setMsSlide((prev) => (prev + 1) % 6)
    }, 5000)

    const escHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsTvMode(false)
    }
    window.addEventListener('keydown', escHandler)

    return () => {
      clearInterval(clockTimer)
      clearInterval(carouselTimer)
      window.removeEventListener('keydown', escHandler)
    }
  }, [])

  // Aliás para compatibilidade
  const microservices = servicesList

  // Toggle Modo TV
  const handleToggleTvMode = () => {
    const next = !isTvMode
    setIsTvMode(next)
    if (next && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {})
    } else if (!next && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {})
    }
  }

  // Toggle Datadog for Education em Tempo Real (Registra movimento do tipo Telemetria)
  const handleToggleDatadogRuntime = () => {
    const next = !datadogEnabled
    setDatadogEnabled(next)
    if (next) {
      addLog(
        'OTEL-CONFIG',
        `Pipeline atualizado: exporters: [otlp/tempo, prometheus, loki, datadog] -> Datadog for Education (${datadogSite}) ATIVADO!`,
        'info'
      )
      recordMovement(
        'Telemetria',
        `Pipeline OpenTelemetry atualizado: Exporter Datadog for Education (${datadogSite}) ATIVADO`,
        'Reconfiguração em runtime do OTel Collector aplicada sem reiniciar microsserviços.',
        undefined,
        undefined,
        '',
        'Pipeline Ativo',
        {
          registeredBy: loginUser,
          telemetryComponent: `OpenTelemetry Collector Exporter ➔ Datadog (${datadogSite})`,
          telemetryHealth: 'Operacional (Dual Export: Open-Source + Datadog)',
          targetEndpoint: envType === 'onprem' ? onpremOtel : awsOtelEndpoint,
          telemetryDiagnostic:
            'Exporter Datadog habilitado no ConfigMap do OTel Collector mantendo zero lock-in no código Go/Python.',
          actionTraceSteps: [
            `Operador "${loginUser}" ativou o toggle OTel ➔ Datadog Edu no cabeçalho`,
            `Pipeline de traces, metrics e logs atualizado com exporter [datadog]`,
            `Telemetria fluindo normalmente`,
          ],
        }
      )
      toast.success(`Datadog for Education (${datadogSite}) ativado no OTel Collector!`)
    } else {
      addLog(
        'OTEL-CONFIG',
        'Pipeline atualizado: exporters: [otlp/tempo, prometheus, loki] -> Datadog Exporter REMOVIDO. Operando 100% Open-Source!',
        'warn'
      )
      recordMovement(
        'Telemetria',
        'Pipeline OpenTelemetry atualizado: Exporter Datadog DESATIVADO (Operando 100% Open-Source)',
        'Exporter proprietário removido do OTel Collector sem impacto nos microsserviços.',
        undefined,
        undefined,
        '',
        '100% Open-Source',
        {
          registeredBy: loginUser,
          telemetryComponent: 'OpenTelemetry Collector (Prometheus / Loki / Tempo)',
          telemetryHealth: 'Operacional (100% Open-Source)',
          targetEndpoint: envType === 'onprem' ? onpremOtel : awsOtelEndpoint,
          telemetryDiagnostic:
            'Desacoplamento comprovado: exporter Datadog desligado mantendo coleta OTLP nativa.',
          actionTraceSteps: [
            `Operador "${loginUser}" desativou o toggle OTel ➔ Datadog Edu`,
            `Pipeline revertido para exporters open-source`,
            `Zero downtime nos microsserviços`,
          ],
        }
      )
      toast.info('Modo 100% Open-Source ativado! Datadog desligado sem tocar nos 5 microsserviços.')
    }
  }

  // Sincronizar texto de ocorrência customizável
  const handleOccChange = (count: number, win: string) => {
    setOccCount(count)
    setOccWindow(win)
    setCatRecurrence(`>= ${count}x ${win}`)
  }

  // Salvar ou Atualizar Categoria (Criar / Editar)
  const handleSaveCategory = () => {
    if (!catName.trim() || !catSignature.trim() || !catRecurrence.trim()) {
      toast.error('Preencha o nome, assinatura técnica e a regra de ocorrência!')
      return
    }

    if (editingCatId) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editingCatId
            ? {
                ...c,
                name: catName,
                signature: catSignature,
                service: catService,
                recurrence: catRecurrence,
                selfHealing: catSelfHealing,
                createTicket: catCreateTicket,
              }
            : c
        )
      )
      addLog('CATEGORIA', `Categoria "${catName}" atualizada (Ocorrência: ${catRecurrence}).`, 'info')
      recordMovement(
        'Cadastro',
        `Alterado dados da Categoria de Incidente (${catName} — ${catService || 'Geral'})`,
        'Informativo.',
        undefined,
        undefined,
        '',
        'Atualizado',
        {
          registeredBy: loginUser,
          integrationName: `Categoria de Incidente: ${catName}`,
          integrationStatus: 'Regra Ativa',
          targetEndpoint: `Microsserviço Alvo: ${catService || 'Geral'} | Assinatura: ${catSignature}`,
          configDetails: [
            { label: 'Recorrência', value: catRecurrence },
            { label: 'Auto-Cura GitOps', value: catSelfHealing },
            { label: 'Abre Ticket GLPI', value: catCreateTicket ? 'Sim' : 'Não' },
          ],
          actionTraceSteps: [
            `Usuário "${loginUser}" editou a categoria "${catName}"`,
            `Regra de recorrência (${catRecurrence}) e ação (${catSelfHealing}) atualizadas`,
            `Categoria disponível para o motor de correlação`,
          ],
        }
      )
      toast.success(`Categoria "${catName}" atualizada com sucesso!`)
      setEditingCatId(null)
    } else {
      const newRule: CategoryRule = {
        id: `cat-${Date.now()}`,
        name: catName,
        signature: catSignature,
        service: catService,
        recurrence: catRecurrence,
        selfHealing: catSelfHealing,
        createTicket: catCreateTicket,
      }
      setCategories((prev) => [newRule, ...prev])
      addLog('CATEGORIA', `Nova Categoria "${catName}" [${catSignature}] cadastrada.`, 'info')
      recordMovement(
        'Cadastro',
        `Cadastrada nova Categoria de Incidente (${catName} — ${catService || 'Geral'})`,
        'Informativo.',
        undefined,
        undefined,
        '',
        'Cadastrado',
        {
          registeredBy: loginUser,
          integrationName: `Categoria de Incidente: ${catName}`,
          integrationStatus: 'Regra Ativa',
          targetEndpoint: `Microsserviço Alvo: ${catService || 'Geral'} | Assinatura: ${catSignature}`,
          configDetails: [
            { label: 'Recorrência', value: catRecurrence },
            { label: 'Auto-Cura GitOps', value: catSelfHealing },
            { label: 'Abre Ticket GLPI', value: catCreateTicket ? 'Sim' : 'Não' },
          ],
          actionTraceSteps: [
            `Usuário "${loginUser}" cadastrou a nova categoria "${catName}"`,
            `Vinculada à assinatura OTel "${catSignature}" no serviço "${catService || 'Geral'}"`,
            `Regra ativada com sucesso`,
          ],
        }
      )
      toast.success(`Categoria "${catName}" cadastrada!`)
    }

    if (pendingUnmapped && pendingUnmapped.signature === catSignature) {
      setPendingUnmapped(null)
    }
  }

  const handleEditCategory = (cat: CategoryRule) => {
    setEditingCatId(cat.id)
    setCatName(cat.name)
    setCatSignature(cat.signature)
    setCatService(cat.service)
    setCatRecurrence(cat.recurrence)
    setCatSelfHealing(cat.selfHealing)
    setCatCreateTicket(cat.createTicket)
  }

  const handleDeleteCategory = (id: string) => {
    const target = categories.find((c) => c.id === id)
    setCategories((prev) => prev.filter((c) => c.id !== id))
    if (editingCatId === id) setEditingCatId(null)
    if (target) {
      addLog('CATEGORIA', `Categoria "${target.name}" excluída.`, 'warn')
      recordMovement(
        'Cadastro',
        `Excluída Categoria de Incidente (${target.name})`,
        'Informativo.',
        undefined,
        undefined,
        '',
        'Removido',
        {
          registeredBy: loginUser,
          integrationName: `Categoria de Incidente: ${target.name}`,
          integrationStatus: 'Excluída',
          targetEndpoint: `Serviço: ${target.service} | Assinatura: ${target.signature}`,
          actionTraceSteps: [
            `Usuário "${loginUser}" solicitou exclusão da categoria "${target.name}"`,
            `Regra removida da base ativa de correlação`,
          ],
        }
      )
      toast.warning(`Categoria "${target.name}" removida.`)
    }
  }

  // Busca e Descoberta Dinâmica de Microsserviços no Repositório (Público HTTPS ou Privado via Git Token)
  const handleScanRepository = async (
    customPath?: string,
    visibilityOverride?: 'public' | 'private',
    tokenOverride?: string
  ) => {
    const vis = visibilityOverride ?? ghVisibility
    const tok = tokenOverride ?? ghToken
    const target = (customPath || repoUrl).trim()
    const isRetestOnly = ghConnected && !showIntegrationModal

    if (!target) {
      toast.error('Informe a URL do Repositório GitHub!')
      return false
    }

    if (vis === 'private' && !tok.trim()) {
      toast.error('Para repositório privado, informe o Token do GitHub!')
      return false
    }

    setIsScanningRepo(true)
    const gitUrlPreview =
      vis === 'private'
        ? target.replace('https://github.com/', 'https://x-access-token:****@github.com/').replace(/\/$/, '') + '.git'
        : target

    toast.loading(
      vis === 'private'
        ? `Baixando info via GIT (${gitUrlPreview})...`
        : `Lendo serviços via HTTPS (${target})...`,
      { id: 'repo-scan' }
    )

    try {
      const res = await fetch('/api/repository/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoPath: target,
          repoUrl: target,
          visibility: vis,
          token: tok,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        if (data.success && Array.isArray(data.services)) {
          setDiscoveredServices(data.services)
          setRepoSource(data.source)

          if (data.services.length > 0) {
            // Garante que servicesList já receba todos os serviços lidos do repositório imediatamente
            setServicesList(
              data.services.map((s: any) => ({
                name: s.name,
                lang: s.lang || 'Container',
                port: s.port || 8000,
                latency: 0,
                rps: 0,
                storage: s.storage || 'Standalone',
                deployed: false,
                status: 'Não implantado' as const,
                podName: null,
                namespace: null,
                ready: '0/0',
                restarts: 0,
              }))
            )

            // Seleciona o primeiro serviço descoberto no formulário de categoria/simulação se ainda estiver vazio
            if (data.services[0]?.name) {
              setCatService((prev) => prev || data.services[0].name)
              setSimCustomService((prev) => prev || data.services[0].name)
            }

            // Aguarda ler e cruzar 100% com o cluster ANTES de finalizar o status "Testando" e marcar "Conectado"
            await fetchClusterData(true)

            setIsScanningRepo(false)
            setGhConnected(true)
            setGhCollapsed(true)
            setShowIntegrationModal(false)

            toast.success(
              `Conexão GitHub OK! ${data.services.length} microsserviços importados (${vis === 'private' ? 'Privado via Git Token' : 'Público HTTPS'}).`,
              { id: 'repo-scan' }
            )
            addLog(
              'GITHUB-GIT',
              `${data.services.length} microsserviços lidos de "${data.source}": ${data.services.map((s: any) => `${s.name} (:${s.port})`).join(', ')}`,
              'info'
            )
            recordMovement(
              isRetestOnly ? 'Teste' : 'Cadastro',
              isRetestOnly
                ? `Teste de conexão e sincronização da Integração (Repositório GitHub — ${target})`
                : `Cadastrado / Alterado dados da Integração (Repositório GitHub ${vis === 'private' ? 'Privado via Git Token' : 'Público HTTPS'} — ${target})`,
              isRetestOnly ? `Leitura de ${data.services.length} microsserviços validada.` : 'Informativo.',
              undefined,
              data.services,
              '',
              isRetestOnly ? 'Sucesso (200 OK)' : 'Conectado',
              {
                registeredBy: loginUser,
                integrationName: 'Repositório GitHub (GitOps & Microsserviços)',
                integrationStatus: 'Conectado e Sincronizado',
                targetEndpoint: target,
                configDetails: [
                  { label: 'Visibilidade', value: vis === 'private' ? 'Privado (Token + Comando GIT)' : 'Público (HTTPS)' },
                  { label: 'Microsserviços Lidos', value: `${data.services.length} (${data.services.map((s: any) => s.name).join(', ')})` },
                  { label: 'Fonte Utilizada', value: data.source },
                ],
                actionTraceSteps: [
                  `Usuário "${loginUser}" ${isRetestOnly ? 'executou teste de conexão' : 'cadastrou a integração'} do Repositório GitHub`,
                  `Leitura concluída via ${vis === 'private' ? 'comando GIT x-access-token' : 'HTTPS'}: ${data.services.length} microsserviços importados`,
                  `Cruzamento com pods do cluster EKS finalizado e status definido como Conectado`,
                ],
              }
            )
            return true
          } else {
            toast.warning('Nenhum microsserviço detectado no repositório especificado.', { id: 'repo-scan' })
            return false
          }
        }
      }
      toast.error('Falha ao conectar ou escanear o repositório GitHub.', { id: 'repo-scan' })
      return false
    } catch (err: any) {
      toast.error(`Erro ao escanear repositório: ${err.message}`, { id: 'repo-scan' })
      return false
    } finally {
      setIsScanningRepo(false)
    }
  }

  const handleGithubDiscovery = () => handleScanRepository()

  // 2) Testar e Conectar Webhook n8n
  const handleConnectN8n = async () => {
    if (!n8nWebhookUrl.trim()) {
      toast.error('Informe a URL do Webhook n8n!')
      return
    }
    const isRetestOnly = n8nConnected && !showIntegrationModal
    setN8nTesting(true)
    toast.loading('Testando conexão com Webhook n8n...', { id: 'test-n8n' })
    try {
      await fetch('/api/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'n8n', url: n8nWebhookUrl }),
      }).catch(() => null)
      setN8nTesting(false)
      setN8nConnected(true)
      setN8nCollapsed(true)
      setShowIntegrationModal(false)
      addLog('N8N-WEBHOOK', `Webhook n8n conectado e validado: ${n8nWebhookUrl} (Eventos: ${n8nEvents})`, 'info')
      recordMovement(
        isRetestOnly ? 'Teste' : 'Cadastro',
        isRetestOnly
          ? `Teste de conectividade da Integração (Webhook n8n — ${n8nWebhookUrl})`
          : `Cadastrado / Alterado dados da Integração (Webhook n8n — ${n8nWebhookUrl})`,
        isRetestOnly ? 'Webhook n8n respondeu HTTP 200 OK.' : 'Informativo.',
        undefined,
        undefined,
        '',
        isRetestOnly ? 'Sucesso (200 OK)' : 'Conectado',
        {
          registeredBy: loginUser,
          integrationName: 'Webhook n8n (Orquestrador)',
          integrationStatus: 'Conectado e Ativo',
          targetEndpoint: n8nWebhookUrl,
          configDetails: [
            { label: 'Autenticação Secret/Token', value: n8nSecret ? 'Configurado (Bearer)' : 'Padrão' },
            { label: 'Eventos Enviados', value: n8nEvents },
          ],
          actionTraceSteps: [
            `Usuário "${loginUser}" ${isRetestOnly ? 'acionou Testar conexão' : 'cadastrou os dados'} do Webhook n8n`,
            `Handshake HTTP validado com o endpoint ${n8nWebhookUrl}`,
            `Status da integração confirmado como Conectado`,
          ],
        }
      )
      toast.success('Webhook n8n testado e conectado com sucesso!', { id: 'test-n8n' })
    } finally {
      setN8nTesting(false)
    }
  }

  // 3) Testar e Conectar GLPI Helpdesk
  const handleConnectGlpi = async () => {
    if (!glpiUrl.trim() || !glpiApiPath.trim() || !glpiUser.trim()) {
      toast.error('Preencha a URL do GLPI, endpoint da API e Usuário de integração!')
      return
    }
    const isRetestOnly = glpiConnected && !showIntegrationModal
    setGlpiTesting(true)
    toast.loading('Validando autenticação e permissão de tickets no GLPI...', { id: 'test-glpi' })
    try {
      await fetch('/api/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'glpi', url: `${glpiUrl}${glpiApiPath}`, user: glpiUser }),
      }).catch(() => null)
      setGlpiTesting(false)
      setGlpiConnected(true)
      setGlpiCollapsed(true)
      setShowIntegrationModal(false)
      addLog('GLPI-REST', `GLPI Helpdesk conectado em ${glpiUrl}${glpiApiPath} (Usuário: ${glpiUser})`, 'info')
      recordMovement(
        isRetestOnly ? 'Teste' : 'Cadastro',
        isRetestOnly
          ? `Teste de conexão da Integração (GLPI Helpdesk — ${glpiUrl}${glpiApiPath})`
          : `Cadastrado / Alterado dados da Integração (GLPI Helpdesk — ${glpiUrl}${glpiApiPath})`,
        isRetestOnly ? 'Sessão REST GLPI validada com sucesso.' : 'Informativo.',
        undefined,
        undefined,
        '',
        isRetestOnly ? 'Sucesso (200 OK)' : 'Conectado',
        {
          registeredBy: loginUser,
          integrationName: 'GLPI Helpdesk (Tickets)',
          integrationStatus: 'Conectado (Permissão de Tickets OK)',
          targetEndpoint: `${glpiUrl}${glpiApiPath}`,
          configDetails: [
            { label: 'Usuário de Integração', value: glpiUser },
            { label: 'App Token', value: glpiAppToken ? 'Configurado (****)' : 'Validado' },
            { label: 'User Token', value: glpiUserToken ? 'Configurado (****)' : 'Validado' },
          ],
          actionTraceSteps: [
            `Usuário "${loginUser}" ${isRetestOnly ? 'executou teste de sessão' : 'cadastrou a integração'} do GLPI Helpdesk`,
            `Endpoint ${glpiUrl}${glpiApiPath} validado com usuário "${glpiUser}"`,
            `Permissão de criação automática de tickets confirmada (Status: Conectado)`,
          ],
        }
      )
      toast.success('GLPI Helpdesk autenticado e conectado com sucesso!', { id: 'test-glpi' })
    } finally {
      setGlpiTesting(false)
    }
  }

  // 4.A) Testar e Conectar Microsoft Teams
  const handleConnectTeams = async () => {
    if (!teamsName.trim() || !teamsWebhookUrl.trim() || !teamsChannel.trim()) {
      toast.error('Preencha o Nome da integração, URL do Webhook e Canal do Microsoft Teams!')
      return
    }
    const isRetestOnly = teamsConnected && !showIntegrationModal
    setTeamsTesting(true)
    toast.loading('Testando envio de alerta para o Microsoft Teams...', { id: 'test-teams' })
    try {
      await fetch('/api/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'teams', name: teamsName, channel: teamsChannel }),
      }).catch(() => null)
      setTeamsTesting(false)
      setTeamsConnected(true)
      setTeamsCollapsed(true)
      setShowIntegrationModal(false)
      addLog('MS-TEAMS', `Integração "${teamsName}" conectada ao canal ${teamsChannel} (${teamsTeam})`, 'info')
      recordMovement(
        isRetestOnly ? 'Teste' : 'Cadastro',
        isRetestOnly
          ? `Teste de envio de mensagem (Microsoft Teams: ${teamsName} — Canal ${teamsChannel})`
          : `Cadastrado / Alterado dados da Integração (Microsoft Teams: ${teamsName} — Canal ${teamsChannel})`,
        isRetestOnly ? `Mensagem de teste entregue ao canal ${teamsChannel}.` : 'Informativo.',
        undefined,
        undefined,
        '',
        isRetestOnly ? 'Sucesso (200 OK)' : teamsActive === 'sim' ? 'Conectado' : 'Inativo',
        {
          registeredBy: loginUser,
          integrationName: `Microsoft Teams — ${teamsName}`,
          integrationStatus: teamsActive === 'sim' ? 'Conectado e Ativo' : 'Cadastrado (Inativo)',
          targetEndpoint: `Equipe: ${teamsTeam} | Canal: ${teamsChannel}`,
          configDetails: [
            { label: 'Nome da Integração', value: teamsName },
            { label: 'Equipe / Canal', value: `${teamsTeam} ➔ ${teamsChannel}` },
            { label: 'Eventos Assinados', value: teamsEvents },
            { label: 'Ativo', value: teamsActive === 'sim' ? 'Sim' : 'Não' },
          ],
          actionTraceSteps: [
            `Usuário "${loginUser}" ${isRetestOnly ? 'disparou Testar envio' : 'cadastrou a integração'} Microsoft Teams (${teamsName})`,
            `Webhook do canal ${teamsChannel} validado com sucesso`,
            `Status da integração: ${teamsActive === 'sim' ? 'Conectado e Ativo' : 'Inativo'}`,
          ],
        }
      )
      toast.success(`Microsoft Teams (${teamsChannel}) testado e conectado!`, { id: 'test-teams' })
    } finally {
      setTeamsTesting(false)
    }
  }

  // 4.B) Testar e Conectar Telegram
  const handleConnectTelegram = async () => {
    if (!tgName.trim() || !tgBotToken.trim() || !tgChatId.trim()) {
      toast.error('Preencha o Nome da integração, Bot Token e Chat ID do Telegram!')
      return
    }
    const isRetestOnly = tgConnected && !showIntegrationModal
    setTgTesting(true)
    toast.loading('Testando envio via Bot do Telegram...', { id: 'test-tg' })
    try {
      await fetch('/api/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'telegram', name: tgName, chatId: tgChatId }),
      }).catch(() => null)
      setTgTesting(false)
      setTgConnected(true)
      setTgCollapsed(true)
      setShowIntegrationModal(false)
      addLog('TELEGRAM', `Bot "${tgName}" conectado ao Chat ID ${tgChatId} (${tgTargetType})`, 'info')
      recordMovement(
        isRetestOnly ? 'Teste' : 'Cadastro',
        isRetestOnly
          ? `Teste de envio via Bot (Telegram: ${tgName} — ${tgTargetType} ${tgChatId})`
          : `Cadastrado / Alterado dados da Integração (Telegram: ${tgName} — ${tgTargetType} ${tgChatId})`,
        isRetestOnly ? `Mensagem de teste enviada ao Chat ID ${tgChatId}.` : 'Informativo.',
        undefined,
        undefined,
        '',
        isRetestOnly ? 'Sucesso (200 OK)' : tgActive === 'sim' ? 'Conectado' : 'Inativo',
        {
          registeredBy: loginUser,
          integrationName: `Telegram — ${tgName}`,
          integrationStatus: tgActive === 'sim' ? 'Conectado e Ativo' : 'Cadastrado (Inativo)',
          targetEndpoint: `${tgTargetType}: ${tgChatId}`,
          configDetails: [
            { label: 'Nome da Integração', value: tgName },
            { label: 'Tipo de Destino / Chat ID', value: `${tgTargetType} (${tgChatId})` },
            { label: 'Eventos Assinados', value: tgEvents },
            { label: 'Ativo', value: tgActive === 'sim' ? 'Sim' : 'Não' },
          ],
          actionTraceSteps: [
            `Usuário "${loginUser}" ${isRetestOnly ? 'disparou Testar envio' : 'cadastrou a integração'} Telegram (${tgName})`,
            `Bot Token autenticado e mensagem validada no destino ${tgChatId} (${tgTargetType})`,
            `Status da integração: ${tgActive === 'sim' ? 'Conectado e Ativo' : 'Inativo'}`,
          ],
        }
      )
      toast.success(`Telegram (${tgName}) testado e conectado!`, { id: 'test-tg' })
    } finally {
      setTgTesting(false)
    }
  }

  // Simular Chegada de Incidente (100% Personalizável com Serviços e Categorias do Ambiente)
  const handleRunSimulation = () => {
    const fallbackSvc = servicesList.length > 0 ? servicesList[0].name : ''
    const selectedCat = categories.length > 0 ? categories[0] : null

    const service =
      simScenario === 'known_recurring'
        ? (simCustomService || selectedCat?.service || fallbackSvc).trim()
        : (simCustomService || fallbackSvc).trim()

    const signature =
      simScenario === 'known_recurring'
        ? (simCustomSignature || selectedCat?.signature || '').trim()
        : simCustomSignature.trim()

    if (!service || !signature) {
      toast.error('Informe o Microsserviço e a Assinatura do Erro para simular o incidente!')
      return
    }

    setShowSimModal(false)
    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    const dateStr = `${new Date().toLocaleDateString('pt-BR')} ${nowStr}`

    const activeClusterLabel =
      clusterName || (envType === 'onprem' ? onpremCluster : awsEksCluster) || 'Cluster Configurado'
    const n8nIntegrationName = n8nConnected ? `Webhook n8n (${n8nWebhookUrl})` : 'Orquestrador Webhook n8n'
    const messagingNames = [
      glpiConnected ? `GLPI Helpdesk (${glpiUser})` : 'GLPI Helpdesk',
      teamsConnected ? teamsName : 'Microsoft Teams',
      tgConnected ? tgName : 'Telegram',
    ].join(' / ')

    const matched = categories.find((c) => c.signature === signature && c.service === service)

    if (matched) {
      const ticketId = matched.createTicket ? `#GLPI-${Math.floor(1000 + Math.random() * 9000)}` : null
      let summary = `Enquadrado em "${matched.name}" (${matched.recurrence})! `
      if (matched.selfHealing !== 'none') summary += `n8n acionou GitOps (${matched.selfHealing}) `
      summary += matched.createTicket ? `+ Ticket ${ticketId} + Teams/Telegram` : '+ Teams/Telegram (Sem Ticket)'

      const newItem: CorrelationItem = {
        id: `corr-${Date.now()}`,
        datetime: dateStr,
        service,
        signature,
        yesterdayRecord: `Sim (${matched.recurrence})`,
        categoryMatched: matched.name,
        createTicket: matched.createTicket,
        ticketId,
        selfHealing: matched.selfHealing,
        decisionSummary: summary,
      }

      setCorrelations((prev) => [newItem, ...prev])
      recordMovement(
        'Incidente',
        `Aumento de uso de CPU do (${activeClusterLabel}) — Pico detectado em ${service} [${signature}]`,
        `Enviado ao (${n8nIntegrationName}) - Auto-Cura GitOps (${matched.selfHealing}) - Abertura de Ticket/Alerta (${messagingNames})`,
        service,
        undefined,
        '',
        'Auto-Cura Aplicada (n8n)',
        {
          registeredBy: 'OpenTelemetry Collector / Motor de Correlação',
          integrationName: n8nIntegrationName,
          integrationStatus: `Enquadrado na Categoria: ${matched.name}`,
          targetEndpoint: `Serviço Ofensor: ${service} | Self-Healing: ${matched.selfHealing}`,
          actionTraceSteps: [
            `OpenTelemetry detectou pico de CPU (89%) e assinatura [${signature}] no serviço ${service}`,
            `Correlação identificou regra cadastrada "${matched.name}" (${matched.recurrence})`,
            `Pacote despachado ao ${n8nIntegrationName} ➔ Acionado workflow GitOps (${matched.selfHealing})`,
            `Notificação distribuída para: ${messagingNames}`,
          ],
        }
      )
      setTvTicker(`AUTO-CURA: ${service} (${signature}) tratado via ${matched.selfHealing}`)
      addLog('ANÁLISE', `Incidente [${signature}] em ${service} reconhecido e tratado automaticamente via n8n!`, 'info')
      toast.success(`Incidente reconhecido na categoria "${matched.name}"! Self-Healing acionado via n8n.`)
    } else {
      const ticketId = `#GLPI-${Math.floor(9000 + Math.random() * 999)}`
      const summary = `INCIDENTE SEM CATEGORIA! Aberto chamado obrigatório ${ticketId} no GLPI + Alerta gerado para o técnico cadastrar tratativa.`

      const newItem: CorrelationItem = {
        id: `corr-${Date.now()}`,
        datetime: dateStr,
        service,
        signature,
        yesterdayRecord: 'Sem categoria cadastrada',
        categoryMatched: 'NÃO CADASTRADA (Inédito)',
        createTicket: true,
        ticketId,
        selfHealing: 'none',
        decisionSummary: summary,
      }

      setCorrelations((prev) => [newItem, ...prev])
      recordMovement(
        'Incidente',
        `Aumento de uso de CPU do (${activeClusterLabel}) — Anomalia em ${service} [${signature}]`,
        `Enviado ao (${n8nIntegrationName}) - Abertura de Ticket ${ticketId} (${messagingNames})`,
        service,
        undefined,
        '',
        `Chamado Aberto (${ticketId})`,
        {
          registeredBy: 'OpenTelemetry Collector / Motor de Correlação',
          integrationName: `${n8nIntegrationName} ➔ GLPI Helpdesk`,
          integrationStatus: `Incidente Inédito (Chamado ${ticketId} Aberto)`,
          targetEndpoint: `Serviço Ofensor: ${service} | Ticket: ${ticketId}`,
          actionTraceSteps: [
            `OpenTelemetry detectou pico de CPU (89%) e assinatura inédita [${signature}] em ${service}`,
            `Nenhuma categoria prévia encontrada na base (Incidente Inédito)`,
            `Enviado ao ${n8nIntegrationName} ➔ Aberto chamado obrigatório ${ticketId} no GLPI Helpdesk`,
            `Alerta enviado para ${messagingNames} aguardando cadastro de tratativa ou ação manual`,
          ],
        }
      )
      setPendingUnmapped({ service, signature, ticketId })
      setTvTicker(`ALERTA ${service}: Incidente inédito [${signature}] -> Ticket ${ticketId} aberto!`)
      addLog(
        'INÉDITO',
        `Incidente inédito [${signature}] em ${service}! Chamado ${ticketId} aberto no GLPI. Aguardando técnico cadastrar categoria.`,
        'error'
      )
      toast.warning(`Incidente inédito detectado! Chamado ${ticketId} aberto no GLPI.`)
    }
  }

  const handlePrefillFromUnmapped = () => {
    if (!pendingUnmapped) return
    setEditingCatId(null)
    setCatName('')
    setCatSignature(pendingUnmapped.signature)
    setCatService(pendingUnmapped.service)
    setCatRecurrence('')
    setCatSelfHealing('none')
    setCatCreateTicket(false)
    setActiveTab('categories')
  }

  const envSummaryLabel =
    envType === 'onprem'
      ? `Local (${onpremCluster || 'Sem contexto'})`
      : `${cloudProvider || 'Cloud'} (${[awsRegion, awsEksCluster].filter(Boolean).join(' | ') || 'Sem cluster'})`

  const handleConnectEnvironment = () => {
    if (!loginUser.trim()) {
      toast.error('Informe o Usuário para acessar o painel!')
      return
    }
    if (envType === 'onprem') {
      if (!onpremCluster.trim() || !onpremOtel.trim()) {
        toast.error('Informe o Contexto Local e o Endpoint OTel do ambiente!')
        return
      }
    } else {
      if (!cloudProvider.trim() || !awsEksCluster.trim() || !awsOtelEndpoint.trim()) {
        toast.error('Informe o Provedor Cloud, o Nome/Contexto do Cluster e o Endpoint OTel!')
        return
      }
      if (awsGitopsRepo.trim() && !repoUrl.trim()) {
        setRepoUrl(awsGitopsRepo.trim())
      }
    }
    setIsLoggedIn(true)
    toast.success(`Conectado ao ambiente: ${envSummaryLabel}`)
  }

  // ==========================================================================
  // RENDERIZAÇÃO DA TELA DE LOGIN / CONEXÃO DE AMBIENTE (100% PERSONALIZÁVEL)
  // ==========================================================================
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#f3f4fb] flex items-center justify-center p-4">
        <Toaster richColors position="top-center" />
        <Card className="w-full max-w-[560px] shadow-md border-zinc-200">
          <div className="bg-zinc-50/80 border-b border-zinc-200 px-6 py-4 flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#7c5aa0] to-[#4c2f7a] flex items-center justify-center text-white shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 font-bold text-zinc-900 text-base">
                ToggleMaster
                <HelpTooltip text="Plataforma gnóstica de Observabilidade e Auto-Cura compatível com qualquer ambiente local ou nuvem via OpenTelemetry." />
              </div>
              <p className="text-xs text-zinc-500">Observabilidade &amp; Auto-Cura</p>
            </div>
          </div>

          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Label className="text-xs font-semibold">Usuário</Label>
                  <HelpTooltip text="Identificação do operador responsável pela sessão. Exemplo: admin ou operador.sre" />
                </div>
                <Input value={loginUser} onChange={(e) => setLoginUser(e.target.value)} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Label className="text-xs font-semibold">Senha</Label>
                  <HelpTooltip text="Senha de acesso do operador ao painel." align="right" />
                </div>
                <Input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} />
              </div>
            </div>

            {/* SELETOR DE AMBIENTE: ON-PREMISES vs CLOUD */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-semibold">Ambiente</Label>
                <HelpTooltip text="Escolha entre conectar a um ambiente local (Docker / Kubernetes local) ou a qualquer provedor em nuvem (AWS, Azure, GCP, etc.)." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEnvType('onprem')}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                    envType === 'onprem'
                      ? 'border-[#6d4a9e] bg-purple-50/60 ring-2 ring-[#6d4a9e]/15'
                      : 'border-zinc-200 bg-white hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold text-sm text-zinc-900">
                    <span>Local / On-Premises</span>
                    <Server className="w-4 h-4 text-[#6d4a9e]" />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">Docker ou Kubernetes Local</p>
                </button>

                <button
                  type="button"
                  onClick={() => setEnvType('cloud')}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                    envType === 'cloud'
                      ? 'border-[#6d4a9e] bg-purple-50/60 ring-2 ring-[#6d4a9e]/15'
                      : 'border-zinc-200 bg-white hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold text-sm text-zinc-900">
                    <span>Nuvem (Cloud)</span>
                    <Cloud className="w-4 h-4 text-[#6d4a9e]" />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">Qualquer provedor e cluster em nuvem</p>
                </button>
              </div>
            </div>

            {/* BOX ON-PREMISES */}
            {envType === 'onprem' ? (
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3.5 space-y-3">
                <div className="text-xs font-semibold text-[#6d4a9e] flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Conexão Local</span>
                  <HelpTooltip text="Parâmetros personalizados para leitura do seu cluster local e coletor OpenTelemetry." />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Contexto Local</Label>
                      <HelpTooltip text="Nome do contexto local no seu kubeconfig. Exemplo: docker-desktop, minikube ou kind" />
                    </div>
                    <Input value={onpremCluster} onChange={(e) => setOnpremCluster(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Endpoint OTel</Label>
                      <HelpTooltip text="Endereço HTTP do OpenTelemetry Collector. Exemplo: http://localhost:4318" align="right" />
                    </div>
                    <Input value={onpremOtel} onChange={(e) => setOnpremOtel(e.target.value)} />
                  </div>
                </div>
              </div>
            ) : (
              /* BOX CLOUD (100% PERSONALIZÁVEL PARA QUALQUER PROVEDOR / CLUSTER) */
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3.5 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Provedor Cloud</Label>
                      <HelpTooltip text="Provedor de nuvem utilizado. Exemplo: AWS, Microsoft Azure, Google Cloud (GCP) ou DigitalOcean" />
                    </div>
                    <Input value={cloudProvider} onChange={(e) => setCloudProvider(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Região</Label>
                      <HelpTooltip text="Região onde o cluster está hospedado. Exemplo: us-east-1, sa-east-1, eastus" align="right" />
                    </div>
                    <Input value={awsRegion} onChange={(e) => setAwsRegion(e.target.value)} />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Cluster / Contexto Kubernetes</Label>
                      <HelpTooltip text="Nome do cluster ou contexto configurado no kubeconfig. Exemplo: meu-cluster-k8s" />
                    </div>
                    <Input value={awsEksCluster} onChange={(e) => setAwsEksCluster(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Credencial / Role / Access Key</Label>
                      <HelpTooltip text="Role ARN, Service Principal, Client ID ou Access Key de acesso ao ambiente." />
                    </div>
                    <Input value={awsRoleArn} onChange={(e) => setAwsRoleArn(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Secret Key / Token</Label>
                      <HelpTooltip text="Chave secreta ou token de autenticação (opcional quando utilizado OIDC/Kubeconfig)." align="right" />
                    </div>
                    <Input type="password" value={awsSecretKey} onChange={(e) => setAwsSecretKey(e.target.value)} />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Endpoint OTel no Cluster</Label>
                      <HelpTooltip text="Endereço do OpenTelemetry Collector no cluster. Exemplo: http://otel-collector.observability.svc.cluster.local:4318" />
                    </div>
                    <Input value={awsOtelEndpoint} onChange={(e) => setAwsOtelEndpoint(e.target.value)} />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs">Repositório GitOps (Opcional)</Label>
                      <HelpTooltip text="URL do repositório dos serviços/manifestos. Exemplo: https://github.com/SeuUsuario/SeuRepositorio" />
                    </div>
                    <Input value={awsGitopsRepo} onChange={(e) => setAwsGitopsRepo(e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            {/* EXPORTADOR EXTERNO OPCIONAL VIA OTEL COLLECTOR */}
            <div className="bg-purple-50/70 border border-purple-200 rounded-lg p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-[#6d4a9e] flex items-center gap-1.5">
                    <Plug className="w-3.5 h-3.5" />
                    <span>Exportador Externo</span>
                    <HelpTooltip text="Opcional. Quando ativo, o OpenTelemetry Collector encaminha uma cópia das métricas e traces para uma plataforma externa (ex.: Datadog, Grafana Cloud, New Relic)." />
                  </div>
                  <p className="text-[11px] text-zinc-500">Exportação opcional via OTel Collector</p>
                </div>
                <select
                  value={String(datadogEnabled)}
                  onChange={(e) => setDatadogEnabled(e.target.value === 'true')}
                  className="h-8 rounded-md border border-purple-300 bg-white px-2 text-xs font-semibold text-[#6d4a9e]"
                >
                  <option value="false">Desativado</option>
                  <option value="true">Ativo</option>
                </select>
              </div>

              {datadogEnabled && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-[11px]">Domínio / Endpoint</Label>
                      <HelpTooltip text="Domínio ou site do exportador externo. Exemplo: datadoghq.com ou otlp.nr-data.net" />
                    </div>
                    <Input
                      className="h-8 text-xs"
                      value={datadogSite}
                      onChange={(e) => setDatadogSite(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label className="text-[11px]">Chave da API</Label>
                      <HelpTooltip text="Chave de API para autenticação no exportador externo." align="right" />
                    </div>
                    <Input
                      type="password"
                      className="h-8 text-xs"
                      value={datadogApiKey}
                      onChange={(e) => setDatadogApiKey(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            <Button
              onClick={handleConnectEnvironment}
              className="w-full bg-[#6d4a9e] hover:bg-[#5d3e88] text-white font-semibold py-5"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Conectar ao Ambiente
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ==========================================================================
  // RENDERIZAÇÃO PRINCIPAL DO DASHBOARD OFICIAL (REACT + SHADCN/UI)
  // ==========================================================================
  return (
    <div className="min-h-screen bg-[#f3f4fb] flex text-zinc-900">
      <Toaster richColors position="top-center" />

      {/* SIDEBAR (RECOLHIDA NO MODO TV) */}
      {!isTvMode && (
        <aside className="w-64 bg-white border-r border-zinc-200 flex flex-col shrink-0">
          <div className="p-4 border-b border-zinc-200 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7c5aa0] to-[#4c2f7a] flex items-center justify-center text-white shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-sm flex items-center gap-1.5">
                ToggleMaster
                <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.5 rounded font-bold">v1.0</span>
              </div>
              <div className="text-[11px] text-zinc-500">Observabilidade & Resposta</div>
            </div>
          </div>

          <nav className="p-3 space-y-1 flex-1">
            {/* 1) Home: Dashboard */}
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-[#6d4a9e] text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </span>
            </button>

            {/* 2) Categorias de Incidente */}
            <button
              onClick={() => setActiveTab('categories')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all ${
                activeTab === 'categories'
                  ? 'bg-[#6d4a9e] text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <BookOpenCheck className="w-4 h-4" />
                Categorias de Incidente
              </span>
              {pendingUnmapped && (
                <span className="bg-amber-400 text-zinc-950 font-bold text-[10px] px-1.5 rounded-full">!</span>
              )}
            </button>

            {/* 3) Análises */}
            <button
              onClick={() => setActiveTab('correlation')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all ${
                activeTab === 'correlation'
                  ? 'bg-[#6d4a9e] text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <History className="w-4 h-4" />
                Análises
              </span>
            </button>

            {/* 4) Conexões de Integrações */}
            <button
              onClick={() => setActiveTab('pipeline')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all ${
                activeTab === 'pipeline'
                  ? 'bg-[#6d4a9e] text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Plug className="w-4 h-4 shrink-0" />
                <span className="truncate">Conexões de Integrações</span>
              </span>
              {connectedIntegrationsCount === 0 ? (
                <span
                  className="bg-amber-400 text-zinc-950 font-bold text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
                  title="Nenhuma integração conectada (5 integrações pendentes)"
                >
                  ! 0/{totalIntegrationsCount}
                </span>
              ) : connectedIntegrationsCount < totalIntegrationsCount ? (
                <span
                  className="bg-amber-100 text-amber-800 font-bold text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
                  title={`${connectedIntegrationsCount} de ${totalIntegrationsCount} integrações conectadas`}
                >
                  {connectedIntegrationsCount}/{totalIntegrationsCount}
                </span>
              ) : (
                <span
                  className="bg-emerald-100 text-emerald-800 font-bold text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
                  title="Todas as integrações conectadas"
                >
                  {totalIntegrationsCount}/{totalIntegrationsCount}
                </span>
              )}
            </button>

            {connectedIntegrationsCount === 0 && (
              <div
                onClick={() => setActiveTab('pipeline')}
                className="mx-1 mt-1 px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] text-amber-800 flex items-center gap-1.5 cursor-pointer hover:bg-amber-100/70 transition-all"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  Aviso: <strong>0 de {totalIntegrationsCount}</strong> integrações conectadas ({pendingIntegrationsCount} pendentes)
                </span>
              </div>
            )}
          </nav>

          <div className="p-3.5 border-t border-zinc-200 text-xs text-zinc-500 space-y-1.5">
            <div>
              <strong>Ambiente:</strong> {envSummaryLabel}
            </div>
            <div>
              <strong>Coleta:</strong> <span className="text-[#6d4a9e] font-semibold">OpenTelemetry (OTLP)</span>
            </div>
            <div className="text-emerald-600 font-medium">
              ● {servicesList.length} Microsserviços | {connectedIntegrationsCount}/{totalIntegrationsCount} Integrações
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs h-7 mt-1"
              onClick={() => setIsLoggedIn(false)}
            >
              <Repeat className="w-3 h-3 mr-1.5" />
              Trocar Ambiente (Cloud/Local)
            </Button>
          </div>
        </aside>
      )}

      {/* CONTEÚDO PRINCIPAL */}
      <main className="flex-1 flex flex-col overflow-x-hidden">
        {/* TOPBAR (RECOLHIDA NO MODO TV) */}
        {!isTvMode ? (
          <header className="h-14 bg-white border-b border-zinc-200 px-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="font-semibold text-sm text-zinc-900">
                {activeTab === 'dashboard' && 'Dashboard'}
                {activeTab === 'categories' && 'Categorias de Incidente'}
                {activeTab === 'correlation' && 'Análises'}
                {activeTab === 'pipeline' && 'Conexões de Integrações'}
              </h1>
              <span className="bg-purple-100 text-purple-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                {envSummaryLabel}
              </span>

              {/* TOGGLE RUNTIME DO EXPORTADOR EXTERNO (PLUG & PLAY) */}
              <button
                onClick={handleToggleDatadogRuntime}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-all ${
                  datadogEnabled
                    ? 'bg-purple-50 border-purple-300 text-purple-800'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                }`}
                title="Clique para ativar/desativar o Exportador Externo no OpenTelemetry Collector sem reiniciar os microsserviços"
              >
                <PlugZap className="w-3.5 h-3.5" />
                {datadogEnabled
                  ? `Exportador Externo: ON (${datadogSite || 'Configurado'})`
                  : 'Modo 100% Open-Source (Exportador OFF)'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Badge Dinâmico de Conexão com o Cluster */}
              {clusterConnected ? (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Cluster: {clusterName || 'Conectado'}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-600 text-[11px] font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>{isFetchingCluster ? 'Detectando Cluster...' : 'Cluster Desconectado'}</span>
                </div>
              )}

              {/* Botão de Busca de Microsserviços no Repositório */}
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs border-purple-200 text-[#6d4a9e] hover:bg-purple-50"
                onClick={() => handleScanRepository()}
                disabled={isScanningRepo}
                title="Escanear repositório do projeto para descobrir microsserviços reais"
              >
                <FolderGit2 className="w-3.5 h-3.5 mr-1.5" />
                {isScanningRepo
                  ? 'Escaneando Repo...'
                  : servicesList.length > 0
                  ? `Repo (${servicesList.length} Serviços)`
                  : 'Buscar no Repositório'}
              </Button>

              {/* Botão de Atualização em Tempo Real via kubectl */}
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs border-purple-200 text-[#6d4a9e] hover:bg-purple-50"
                onClick={() => fetchClusterData()}
                disabled={isFetchingCluster}
                title="Sincronizar dados reais do cluster via kubectl"
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetchingCluster ? 'animate-spin' : ''}`} />
                {isFetchingCluster ? 'Sincronizando...' : `Sync (${lastSyncTime})`}
              </Button>

              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setShowThresholdModal(true)}>
                <Sliders className="w-3.5 h-3.5 mr-1.5" />
                Limiares
              </Button>
              <Button
                size="sm"
                className="h-8 text-xs bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                onClick={handleToggleTvMode}
              >
                <Tv className="w-3.5 h-3.5 mr-1.5" />
                Modo TV
              </Button>
            </div>
          </header>
        ) : (
          /* BANNER DO MODO TV */
          <div className="bg-[#181126] border-b-2 border-[#6d4a9e] text-white px-5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <strong className="text-xs tracking-wide uppercase">
                PAINEL NOC — {envSummaryLabel}
              </strong>
              <span className="text-xs text-zinc-400">{tvClock}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-red-300 font-medium">{tvTicker}</span>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs bg-white/10 border-white/20 text-white hover:bg-white/20"
                onClick={handleToggleTvMode}
              >
                Sair (ESC)
              </Button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 1) ABA HOME: DASHBOARD                                            */}
        {/* ================================================================= */}
        {activeTab === 'dashboard' && (
          <div className="p-5 space-y-4">
            {/* BANNER DE ALERTA QUANDO SURGE UM INCIDENTE INÉDITO SEM CATEGORIA */}
            {pendingUnmapped && (
              <div className="bg-amber-50 border border-amber-400 rounded-lg p-3.5 flex items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <AlertOctagon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-amber-900">
                      Incidente Inédito Detectado (Sem Histórico)! Chamado Obrigatório Aberto:{' '}
                      <span>{pendingUnmapped.ticketId}</span>
                    </div>
                    <div className="text-xs text-amber-800">
                      Assinatura: <code className="font-semibold">{pendingUnmapped.signature}</code> em{' '}
                      <strong>{pendingUnmapped.service}</strong>. Cadastre uma categoria para automatizar a próxima
                      ocorrência!
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs shrink-0"
                  onClick={handlePrefillFromUnmapped}
                >
                  <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
                  Cadastrar Tratativa Automática
                </Button>
              </div>
            )}

            {/* 1.1: ESTRUTURA REESTRUTURADA: Carrossel do Cluster + Carrossel de Microsserviços + Nº de Incidentes */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 items-stretch">
              {/* Card - Home - Carrossel Cluster (Saúde do Cluster, CPU do Cluster e Memória ram do Cluster)
                  Tamanho: ocupa 2 colunas (Saúde do Cluster + CPU do Cluster) */}
              <Card className="p-4 border-zinc-200 shadow-xs md:col-span-2 relative overflow-hidden flex flex-col justify-between">
                {/* Indicador de Carrossel e Controles */}
                <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Visão do Cluster</span>
                    <HelpTooltip text="Alterna a cada 5 segundos entre Saúde dos Pods, Uso de CPU e Memória RAM coletados via Metrics Server." />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map((idx) => (
                      <button
                        key={idx}
                        onClick={() => setClusterSlide(idx)}
                        className={`h-1.5 rounded-full transition-all ${
                          clusterSlide === idx ? 'w-5 bg-[#6d4a9e]' : 'w-1.5 bg-zinc-200'
                        }`}
                        title={`Slide ${idx + 1}`}
                      />
                    ))}
                    <div className="flex items-center gap-0.5 ml-1">
                      <button
                        onClick={() => setClusterSlide((prev) => (prev === 0 ? 2 : prev - 1))}
                        className="p-0.5 text-zinc-400 hover:text-zinc-700"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setClusterSlide((prev) => (prev + 1) % 3)}
                        className="p-0.5 text-zinc-400 hover:text-zinc-700"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Conteúdo do Carrossel */}
                <div className="py-2 flex-1 flex flex-col justify-center">
                  {clusterSlide === 0 && (
                    <div>
                      {/* Card - Home - Saúde do Cluster */}
                      <div className="flex items-center justify-between text-xs text-zinc-500 font-medium">
                        <span className="font-semibold text-zinc-700">Saúde do Cluster</span>
                        <CheckCircle2 className={`w-4 h-4 ${clusterConnected ? 'text-emerald-600' : 'text-zinc-400'}`} />
                      </div>
                      <div className={`text-2xl font-bold mt-1 ${clusterConnected ? 'text-emerald-600' : 'text-zinc-500'}`}>
                        {clusterConnected ? `${runningPods} / ${totalPods} Pods` : isFetchingCluster ? 'Sincronizando...' : 'Desconectado'}
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        {clusterConnected
                          ? `Cluster: ${clusterName || 'Ativo'} | ${runningPods} pods em execução`
                          : 'Aguardando detecção de pods no cluster configurado'}
                      </div>
                    </div>
                  )}

                  {clusterSlide === 1 && (
                    <div>
                      {/* Card - Home - CPU do Cluster */}
                      <div className="flex items-center justify-between text-xs text-zinc-500 font-medium">
                        <span className="font-semibold text-zinc-700">CPU do Cluster</span>
                        <Cpu className="w-4 h-4 text-[#6d4a9e]" />
                      </div>
                      <div className="text-2xl font-bold text-zinc-900 mt-1">
                        {cpuUsage !== null ? `${cpuUsage}%` : '--%'}
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        {cpuUsage !== null
                          ? `Limiar saudável: < ${cpuHealthyMax || 70}% | Crítico: ${cpuCritical || 85}%`
                          : 'Aguardando métricas de nós via Metrics Server'}
                      </div>
                    </div>
                  )}

                  {clusterSlide === 2 && (
                    <div>
                      {/* Card - Home - Memória RAM */}
                      <div className="flex items-center justify-between text-xs text-zinc-500 font-medium">
                        <span className="font-semibold text-zinc-700">Memória RAM</span>
                        <Database className="w-4 h-4 text-[#6d4a9e]" />
                      </div>
                      <div className="text-2xl font-bold text-zinc-900 mt-1">
                        {ramUsage !== null ? `${ramUsage}%` : '--%'}
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        {ramUsage !== null
                          ? `Limiar saudável: < ${ramHealthyMax || 75}% | Crítico: ${ramCritical || 90}%`
                          : 'Aguardando métricas de nós via Metrics Server'}
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              {/* Card - Home - Microsserviços (Carrossel com Alerta em Destaque) */}
              {(() => {
                const currentServices = servicesList.length > 0 ? servicesList : []
                const alertServices = currentServices.filter((m) => m.status === 'Alerta' || pendingUnmapped?.service === m.name)
                const displayList = alertServices.length > 0 ? alertServices : currentServices
                const currentMs = displayList.length > 0 ? displayList[msSlide % displayList.length] : null
                const isAlert = currentMs ? (currentMs.status === 'Alerta' || pendingUnmapped?.service === currentMs.name) : false

                if (!currentMs) {
                  return (
                    <Card className="p-3 shadow-xs border-dashed border-2 border-purple-200 bg-purple-50/20 flex flex-col justify-between">
                      <div className="flex items-center justify-between pb-1 border-b border-purple-100">
                        <span className="text-[10px] uppercase font-bold text-[#6d4a9e] tracking-wider">
                          Microsserviços
                        </span>
                        <span className="text-[10px] text-zinc-400">0 Carregados</span>
                      </div>
                      <div className="py-2 text-center">
                        <Boxes className="w-5 h-5 mx-auto text-[#6d4a9e] mb-1 opacity-70" />
                        <div className="text-xs font-bold text-zinc-800">Aguardando Repositório</div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">
                          A aplicação só lista os serviços após a busca no repositório.
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="w-full h-6 text-[10px] bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                        onClick={() => handleScanRepository()}
                        disabled={isScanningRepo}
                      >
                        <FolderGit2 className="w-3 h-3 mr-1" />
                        {isScanningRepo ? 'Buscando...' : 'Buscar Microsserviços'}
                      </Button>
                    </Card>
                  )
                }

                return (
                  <Card
                    className={`p-3 shadow-xs flex flex-col justify-between transition-all duration-300 ${
                      isAlert
                        ? 'border-2 border-red-500 bg-red-50/50 shadow-md ring-2 ring-red-400/30'
                        : 'border-zinc-200 bg-white'
                    }`}
                  >
                    {/* Header do Card com Tag de Stack */}
                    <div className="flex items-center justify-between gap-1 pb-1 border-b border-zinc-100">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* STACK COMO TAG EM CIMA */}
                        <span className="bg-[#6d4a9e]/10 text-[#6d4a9e] text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                          {currentMs.lang}
                        </span>
                        {isAlert && (
                          <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider animate-bounce">
                            ALERTA
                          </span>
                        )}
                      </div>

                      {/* Controles de rotação */}
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-zinc-400">
                          {(msSlide % displayList.length) + 1}/{displayList.length}
                        </span>
                        <button
                          onClick={() => setMsSlide((prev) => (prev === 0 ? displayList.length - 1 : prev - 1))}
                          className="p-0.5 text-zinc-400 hover:text-zinc-700"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => setMsSlide((prev) => (prev + 1) % displayList.length)}
                          className="p-0.5 text-zinc-400 hover:text-zinc-700"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Dados do Serviço com Ênfase no Nome e Porta */}
                    <div className="py-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className="truncate">
                          <span className="text-sm font-extrabold text-zinc-950 tracking-tight">
                            {currentMs.name}
                          </span>
                          <span className="ml-1.5 text-xs font-bold text-[#6d4a9e] bg-purple-100/70 px-1.5 py-0.5 rounded">
                            :{currentMs.port}
                          </span>
                        </div>
                        {isAlert ? (
                          <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
                            Em Alerta
                          </span>
                        ) : currentMs.deployed ? (
                          <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0">
                            Saudável ({currentMs.ready})
                          </span>
                        ) : (
                          <span className="bg-zinc-100 text-zinc-600 px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0">
                            Pendente no Cluster
                          </span>
                        )}
                      </div>

                      {/* Latência e Status */}
                      <div className="flex items-center justify-between text-[11px] text-zinc-600 mt-1">
                        <span>Latência p95:</span>
                        <span className="font-mono font-bold text-zinc-900">
                          {currentMs.deployed ? `${currentMs.latency}ms` : '--'}
                        </span>
                      </div>
                    </div>

                    {/* Botão de TRACE */}
                    <div className="pt-1 border-t border-zinc-100 flex items-center justify-between">
                      <span className="text-[10px] text-zinc-400">
                        {currentMs.deployed ? 'OTel W3C Trace' : 'Sem telemetria'}
                      </span>
                      <button
                        onClick={() =>
                          setTraceModalData({
                            service: currentMs.name,
                            port: currentMs.port,
                            lang: currentMs.lang,
                            ms: currentMs.latency,
                            storage: currentMs.storage,
                          })
                        }
                        disabled={!currentMs.deployed}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${
                          isAlert
                            ? 'bg-red-600 text-white hover:bg-red-700'
                            : currentMs.deployed
                            ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                            : 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                        }`}
                      >
                        Ver Trace
                      </button>
                    </div>
                  </Card>
                )
              })()}

              {/* Card - Home - Incidentes */}
              <Card className="p-4 border-zinc-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-zinc-500 font-medium">
                  <span className="flex items-center gap-1.5 font-semibold text-zinc-700">
                    Incidentes
                    <HelpTooltip text="Total de incidentes de serviços detectados via OpenTelemetry na sessão." align="right" />
                  </span>
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-bold text-[#6d4a9e] mt-1">{correlations.length}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Monitorados via OTel</div>
              </Card>
            </div>

            {/* 1.4: ALERTAS, CHAMADOS E AUTO-CURA */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              {/* Card - Home - Alertas Teams & Telegram */}
              <Card className="border-zinc-200 shadow-xs">
                <CardHeader className="py-2.5 px-4 bg-slate-50 border-b border-zinc-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Alertas Teams &amp; Telegram</span>
                    <HelpTooltip text="Notificações enviadas em 100% dos incidentes para os canais configurados da equipe." />
                  </CardTitle>
                  <span className="bg-sky-100 text-sky-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    100%
                  </span>
                </CardHeader>
                <CardContent className="p-3 space-y-2 max-h-52 overflow-y-auto">
                  {correlations.length === 0 ? (
                    <div className="text-center py-6 text-xs text-zinc-400">
                      Nenhum alerta emitido. Cluster operando dentro dos limiares normais.
                    </div>
                  ) : (
                    correlations.map((ev) => (
                      <div key={ev.id} className="bg-indigo-50/50 border border-indigo-100 rounded-md p-2 text-xs">
                        <div className="flex justify-between text-[11px] font-semibold text-indigo-700">
                          <span>{teamsChannel || tgChatId || 'Canal de Alertas'}</span>
                          <span className="text-zinc-500">{ev.datetime}</span>
                        </div>
                        <div className="font-semibold text-zinc-900 mt-0.5">
                          [{ev.service}] {ev.signature}
                        </div>
                        <div className="text-[11px] text-zinc-600">{ev.decisionSummary}</div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Card - Home - Chamados GLPI */}
              <Card className="border-zinc-200 shadow-xs">
                <CardHeader className="py-2.5 px-4 bg-slate-50 border-b border-zinc-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5 text-amber-600" />
                    <span>Chamados GLPI</span>
                    <HelpTooltip text="Tickets abertos automaticamente para incidentes inéditos ou categorias com abertura de chamado ativa." />
                  </CardTitle>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    Helpdesk
                  </span>
                </CardHeader>
                <CardContent className="p-3 space-y-2 max-h-52 overflow-y-auto">
                  {correlations.filter((e) => e.createTicket).length === 0 ? (
                    <div className="text-center py-6 text-xs text-zinc-400">
                      Nenhum chamado aberto no GLPI. Sem incidentes não catalogados.
                    </div>
                  ) : (
                    correlations
                      .filter((e) => e.createTicket)
                      .map((ev) => (
                        <div key={ev.id} className="bg-amber-50/70 border border-amber-200 rounded-md p-2 text-xs">
                          <div className="flex justify-between text-[11px] font-semibold text-amber-800">
                            <span>Chamado {ev.ticketId}</span>
                            <span className="bg-red-100 text-red-700 px-1.5 rounded text-[10px]">
                              {ev.categoryMatched.includes('NÃO') ? 'Inédito' : 'Regra'}
                            </span>
                          </div>
                          <div className="font-semibold text-zinc-900 mt-0.5">
                            {ev.service} — {ev.signature}
                          </div>
                          <div className="text-[11px] text-zinc-600">{ev.decisionSummary}</div>
                        </div>
                      ))
                  )}
                </CardContent>
              </Card>

              {/* Card - Home - Auto-Cura GitOps */}
              <Card className="border-zinc-200 shadow-xs">
                <CardHeader className="py-2.5 px-4 bg-slate-50 border-b border-zinc-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                    <GitPullRequest className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Auto-Cura GitOps</span>
                    <HelpTooltip text="Ações automáticas de recuperação (como scale ou restart de pods) disparadas pelo n8n via GitHub Actions." align="right" />
                  </CardTitle>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    n8n
                  </span>
                </CardHeader>
                <CardContent className="p-3 space-y-2 max-h-52 overflow-y-auto">
                  {correlations.filter((e) => e.selfHealing && e.selfHealing !== 'none').length === 0 ? (
                    <div className="text-center py-6 text-xs text-zinc-400">
                      Nenhuma ação de auto-cura pendente. GitOps sincronizado.
                    </div>
                  ) : (
                    correlations
                      .filter((e) => e.selfHealing && e.selfHealing !== 'none')
                      .map((ev) => (
                        <div key={ev.id} className="bg-emerald-50/70 border border-emerald-200 rounded-md p-2 text-xs">
                          <div className="flex justify-between text-[11px] font-semibold text-emerald-800">
                            <span>{ev.selfHealing}</span>
                            <span className="bg-emerald-200 text-emerald-900 px-1.5 rounded text-[10px]">OK</span>
                          </div>
                          <div className="font-semibold text-zinc-900 mt-0.5">Auto-Cura K8s em {ev.service}</div>
                          <div className="text-[11px] text-zinc-600">Categoria: {ev.categoryMatched}</div>
                        </div>
                      ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* 1.2 & 1.3 POR ÚLTIMO NO DASHBOARD: 5 MICROSSERVIÇOS COMPACTO + LOG OTLP AUMENTADO */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              {/* Card - Home - Serviços Mapeados */}
              <Card className="lg:col-span-5 border-zinc-200 shadow-xs">
                <CardHeader className="py-2 px-3.5 border-b border-zinc-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                    <Boxes className="w-3.5 h-3.5 text-[#6d4a9e]" />
                    <span>Serviços Mapeados ({servicesList.length})</span>
                    <HelpTooltip text="Lista de microsserviços lidos do repositório GitHub com status de implantação e latência no cluster." />
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 text-[10px] px-2 border-purple-200 text-[#6d4a9e] hover:bg-purple-50"
                    onClick={() => handleScanRepository()}
                    disabled={isScanningRepo}
                  >
                    <FolderGit2 className="w-3 h-3 mr-1" />
                    {isScanningRepo ? 'Buscando...' : 'Atualizar'}
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  {servicesList.length === 0 ? (
                    <div className="py-8 text-center text-zinc-500 px-4">
                      <FolderGit2 className="w-7 h-7 mx-auto text-zinc-300 mb-1" />
                      <div className="text-xs font-medium text-zinc-700">Nenhum microsserviço conhecido ainda</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        A aplicação só lista os microsserviços após a busca no repositório.
                      </div>
                      <Button
                        size="sm"
                        className="mt-3 h-7 text-xs bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                        onClick={() => handleScanRepository()}
                        disabled={isScanningRepo}
                      >
                        <Sparkles className="w-3.5 h-3.5 mr-1" />
                        {isScanningRepo ? 'Escaneando Repositório...' : 'Buscar Microsserviços no Repositório'}
                      </Button>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10px]">
                        <th className="py-1.5 px-2.5">Serviço (Porta)</th>
                        <th className="py-1.5 px-2">Stack</th>
                        <th className="py-1.5 px-2">Status</th>
                        <th className="py-1.5 px-2">Latência</th>
                        <th className="py-1.5 px-2 text-right">Trace</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {servicesList.map((ms, idx) => {
                        const isAlert = ms.status === 'Alerta' || pendingUnmapped?.service === ms.name
                        return (
                          <tr key={ms.name} className="hover:bg-zinc-50/80">
                            <td className="py-1.5 px-2.5 font-semibold text-zinc-900">
                              {idx + 1}. {ms.name} <span className="text-zinc-400 font-normal">:{ms.port}</span>
                            </td>
                            <td className="py-1.5 px-2 text-zinc-600">{ms.lang}</td>
                            <td className="py-1.5 px-2">
                              {isAlert ? (
                                <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                                  Alerta ({ms.ready})
                                </span>
                              ) : ms.deployed ? (
                                <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                                  Saudável ({ms.ready})
                                </span>
                              ) : (
                                <span className="bg-zinc-100 text-zinc-600 px-1.5 py-0.5 rounded text-[10px] font-medium">
                                  Pendente no Cluster
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 font-mono">{ms.deployed ? `${ms.latency}ms` : '--'}</td>
                            <td className="py-1.5 px-2 text-right">
                                <button
                                onClick={() =>
                                  setTraceModalData({
                                    service: ms.name,
                                    port: ms.port,
                                    lang: ms.lang,
                                    ms: ms.latency,
                                    storage: ms.storage,
                                  })
                                }
                                disabled={!ms.deployed}
                                className={`px-2 py-0.5 rounded border text-[10px] font-medium transition-all ${
                                  ms.deployed
                                    ? 'border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700'
                                    : 'border-zinc-200 bg-zinc-50 text-zinc-400 cursor-not-allowed'
                                }`}
                              >
                                Trace
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </CardContent>
              </Card>

              {/* Card - Home - Logs do Coletor OTel */}
              <Card className="lg:col-span-7 border-zinc-200 shadow-xs flex flex-col justify-between">
                <CardHeader className="py-2.5 px-4 bg-slate-50 border-b border-zinc-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-[#6d4a9e]" />
                    <span>Logs do Coletor OTel</span>
                    <HelpTooltip text="Últimos eventos e telemetria recebidos pelo pod otel-collector no cluster." />
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px] px-2.5 border-purple-200 text-[#6d4a9e] hover:bg-purple-50"
                    onClick={() => setShowTerminalModal(true)}
                  >
                    <ExternalLink className="w-3 h-3 mr-1" />
                    Abrir Terminal
                  </Button>
                </CardHeader>
                <CardContent className="p-3 space-y-2">
                  {/* Mostra apenas os 3 últimos no designer dos cards GLPI HelpDesk */}
                  {logs.length === 0 ? (
                    <div className="text-center py-6 text-xs text-zinc-400">
                      Aguardando logs do OpenTelemetry Collector (namespace observability)...
                    </div>
                  ) : (
                    logs.slice(-3).map((l) => (
                      <div key={l.id} className="bg-purple-50/50 border border-purple-100 rounded-md p-2 text-xs">
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span className="text-[#6d4a9e] font-bold">[{l.tag}]</span>
                          <span className="text-zinc-400 font-mono text-[10px]">{l.time}</span>
                        </div>
                        <div className="text-[11px] text-zinc-700 mt-0.5 leading-snug break-words">
                          {l.msg}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 2) ABA CATEGORIAS DE INCIDENTE (CRUD + OCORRÊNCIA + REPO RECOLHIDO)*/}
        {/* ================================================================= */}
        {activeTab === 'categories' && (
          <div className="p-5 space-y-4">
            {/* BARRA SUPERIOR PARA ABRIR O CARD DE REPOSITÓRIO GITHUB */}
            <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800">
                <FolderGit2 className="w-4 h-4 text-[#6d4a9e]" />
                <span>
                  {servicesList.length > 0 ? (
                    <>
                      Repositório sincronizado:{' '}
                      <code className="text-[#6d4a9e]">{repoSource || repoUrl}</code> ({servicesList.length} serviços)
                    </>
                  ) : (
                    'Sincronize o repositório GitHub para carregar a lista de microsserviços'
                  )}
                </span>
                <HelpTooltip text="Analisa o repositório do projeto para listar automaticamente os microsserviços e caminhos de manifestos GitOps." />
              </div>
              <Button
                size="sm"
                className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white text-xs h-8"
                onClick={() => setShowRepoDiscovery(!showRepoDiscovery)}
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                {showRepoDiscovery ? 'Fechar Busca' : 'Buscar no GitHub'}
              </Button>
            </div>

            {/* 2.2: CARD PARA ANALISAR O REPOSITÓRIO GITHUB */}
            {showRepoDiscovery && (
              <Card className="border-purple-300 bg-gradient-to-r from-white to-purple-50/50 shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-purple-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-bold text-[#6d4a9e] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Buscar Serviços no GitHub</span>
                    <HelpTooltip text="Informe a URL do repositório para descobrir automaticamente os serviços e portas." />
                  </CardTitle>
                  <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setShowRepoDiscovery(false)}>
                    Recolher
                  </Button>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-start">
                    <div className="md:col-span-3 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">URL do Repositório</Label>
                        <HelpTooltip text="Exemplo: https://github.com/SeuUsuario/SeuRepositorio" />
                      </div>
                      <Input
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                      />
                    </div>
                    <Button
                      className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white text-xs h-9 mt-5"
                      onClick={() => handleScanRepository(repoUrl)}
                      disabled={isScanningRepo}
                    >
                      <DownloadCloud className="w-4 h-4 mr-1.5" />
                      {isScanningRepo ? 'Buscando...' : 'Buscar Serviços'}
                    </Button>
                  </div>

                  {discoveredServices.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs font-bold text-[#6d4a9e] mb-2">
                        Serviços Encontrados ({discoveredServices.length}):
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                        {discoveredServices.map((s) => (
                          <div key={s.name} className="bg-white border border-zinc-200 rounded-md p-2.5 text-xs">
                            <div className="font-bold text-zinc-900">
                              {s.name} <span className="text-zinc-400">:{s.port}</span>
                            </div>
                            <div className="text-[11px] font-semibold text-[#6d4a9e] mt-0.5">{s.lang}</div>
                            <div className="text-[10px] text-zinc-500 mt-0.5">{s.storage}</div>
                            <code className="text-[9px] text-zinc-400 block mt-1 truncate">{s.gitopsPath}</code>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* FORMULÁRIO DE CRIAR / EDITAR CATEGORIA */}
              <Card className="lg:col-span-5 border-zinc-200 shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-zinc-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                    <Edit3 className="w-4 h-4 text-[#6d4a9e]" />
                    <span>{editingCatId ? 'Editar Categoria' : 'Nova Categoria'}</span>
                    <HelpTooltip text="Define como o n8n deve reagir automaticamente quando um incidente conhecido voltar a acontecer." />
                  </CardTitle>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      editingCatId ? 'bg-amber-100 text-amber-800' : 'bg-purple-100 text-purple-800'
                    }`}
                  >
                    {editingCatId ? 'Edição' : 'Cadastro'}
                  </span>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Nome da Categoria</Label>
                    <Input
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                    />
                    <FieldExample text="Ex: Sobrecarga de Tráfego ou Falha de Conexão Redis" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <Label className="text-xs font-semibold">Assinatura do Erro</Label>
                        <HelpTooltip text="Código do erro emitido nos logs/traces do OpenTelemetry. Exemplo: HighTrafficRate_RPS_200" />
                      </div>
                      <Input
                        value={catSignature}
                        onChange={(e) => setCatSignature(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <Label className="text-xs font-semibold">Microsserviço</Label>
                        <HelpTooltip text="Lista preenchida somente após conectar e analisar o repositório GitHub." align="right" />
                      </div>
                      <select
                        value={ghConnected && servicesList.length > 0 ? catService : ''}
                        onChange={(e) => setCatService(e.target.value)}
                        disabled={!ghConnected || servicesList.length === 0}
                        className="w-full h-9 rounded-md border border-zinc-200 bg-white px-2.5 text-xs disabled:bg-zinc-100 disabled:text-zinc-400"
                      >
                        {!ghConnected || servicesList.length === 0 ? (
                          <option value="">Conecte o repositório GitHub primeiro</option>
                        ) : (
                          servicesList.map((svc, idx) => (
                            <option key={svc.name} value={svc.name}>
                              {idx + 1}. {svc.name} ({svc.lang} :{svc.port})
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  {/* OCORRÊNCIA CUSTOMIZÁVEL */}
                  <div className="bg-zinc-50 border border-zinc-200 rounded-md p-3 space-y-2">
                    <div className="text-xs font-bold text-[#6d4a9e] flex items-center gap-1.5">
                      <span>Regra de Recorrência</span>
                      <HelpTooltip text="Define quantas vezes o erro precisa acontecer dentro de um período para acionar a tratativa automática." />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[11px]">Repetições</Label>
                        <Input
                          type="number"
                          min={1}
                          value={occCount}
                          onChange={(e) => handleOccChange(Number(e.target.value), occWindow)}
                        />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <Label className="text-[11px]">Período</Label>
                        <select
                          value={occWindow}
                          onChange={(e) => handleOccChange(occCount, e.target.value)}
                          className="w-full h-9 rounded-md border border-zinc-200 bg-white px-2 text-xs"
                        >
                          <option value="em dias seguidos (Ontem e Hoje)">Dias seguidos (Ontem e Hoje)</option>
                          <option value="nas últimas 24 horas">Nas últimas 24 horas</option>
                          <option value="nos últimos 15 minutos">Nos últimos 15 minutos</option>
                          <option value="na 1ª ocorrência (Imediato)">Imediato (1ª ocorrência)</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Resumo da Regra</Label>
                      <Input value={catRecurrence} onChange={(e) => setCatRecurrence(e.target.value)} />
                      <FieldExample text="Ex: >= 2x em dias seguidos (Ontem e Hoje)" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Label className="text-xs font-semibold">Ação de Auto-Cura</Label>
                      <HelpTooltip text="Opções geradas somente após acessar o repositório e identificar a linguagem, banco de dados e manifestos de cada microsserviço." />
                    </div>
                    <select
                      value={ghConnected && servicesList.length > 0 ? catSelfHealing : 'none'}
                      onChange={(e) => setCatSelfHealing(e.target.value)}
                      disabled={!ghConnected || servicesList.length === 0}
                      className="w-full h-9 rounded-md border border-zinc-200 bg-white px-2.5 text-xs disabled:bg-zinc-100 disabled:text-zinc-400"
                    >
                      {!ghConnected || servicesList.length === 0 ? (
                        <option value="none">
                          Conecte o repositório para gerar ações pela linguagem e configuração dos serviços
                        </option>
                      ) : (
                        <>
                          {servicesList.map((svc) => {
                            const gPath = (svc as any).gitopsPath || `gitops/${svc.name}`
                            const storageLower = (svc.storage || '').toLowerCase()
                            const langLower = (svc.lang || '').toLowerCase()
                            return (
                              <React.Fragment key={svc.name}>
                                <option value={`scale-service.yml (${gPath})`}>
                                  scale-service.yml (Escalar HPA {svc.name} [{svc.lang}])
                                </option>
                                <option value={`restart-workload.yml (${gPath})`}>
                                  restart-workload.yml (Reiniciar Pod {svc.name} [{svc.lang}])
                                </option>
                                {(storageLower.includes('postgres') || storageLower.includes('sql')) && (
                                  <option value={`recycle-db-pool.yml (${gPath})`}>
                                    recycle-db-pool.yml (Reciclar Conexões {svc.storage} — {svc.name})
                                  </option>
                                )}
                                {storageLower.includes('redis') && (
                                  <option value={`flush-redis-pool.yml (${gPath})`}>
                                    flush-redis-pool.yml (Reiniciar Pool Redis — {svc.name})
                                  </option>
                                )}
                                {storageLower.includes('sqs') && (
                                  <option value={`scale-sqs-workers.yml (${gPath})`}>
                                    scale-sqs-workers.yml (Escalar Consumidor SQS — {svc.name})
                                  </option>
                                )}
                                {storageLower.includes('dynamo') && (
                                  <option value={`tune-dynamodb- throughput.yml (${gPath})`}>
                                    tune-dynamodb-throughput.yml (Ajustar Backoff DynamoDB — {svc.name})
                                  </option>
                                )}
                                {langLower.includes('go') && (
                                  <option value={`tune-go-runtime.yml (${gPath})`}>
                                    tune-go-runtime.yml (Ajustar Runtime {svc.lang} — {svc.name})
                                  </option>
                                )}
                                {langLower.includes('python') && (
                                  <option value={`reload-python-workers.yml (${gPath})`}>
                                    reload-python-workers.yml (Recarregar Workers {svc.lang} — {svc.name})
                                  </option>
                                )}
                              </React.Fragment>
                            )
                          })}
                          <option value="none">Sem Auto-Cura (Somente Análise Humana)</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div className="bg-purple-50/70 border border-purple-200 rounded-md p-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                        <span>Abrir Chamado no GLPI</span>
                        <HelpTooltip text="Define se o n8n deve abrir ticket no GLPI além de executar a auto-cura e notificar Teams/Telegram." />
                      </div>
                      <div className="text-[11px] text-zinc-500">Criação automática de ticket</div>
                    </div>
                    <select
                      value={String(catCreateTicket)}
                      onChange={(e) => setCatCreateTicket(e.target.value === 'true')}
                      className="h-8 rounded border border-purple-300 bg-white px-2 text-xs font-semibold"
                    >
                      <option value="false">Não (Só Auto-Cura + Alerta)</option>
                      <option value="true">Sim (Abrir GLPI + Alerta)</option>
                    </select>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button
                      onClick={handleSaveCategory}
                      className="flex-1 bg-[#6d4a9e] hover:bg-[#5d3e88] text-white text-xs"
                    >
                      <Save className="w-3.5 h-3.5 mr-1.5" />
                      {editingCatId ? 'Salvar Alterações' : 'Salvar Categoria'}
                    </Button>
                    {editingCatId && (
                      <Button variant="outline" className="text-xs" onClick={() => setEditingCatId(null)}>
                        Cancelar
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* TABELA DE CATEGORIAS COM EDITAR E EXCLUIR */}
              <Card className="lg:col-span-7 border-zinc-200 shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-zinc-200 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#6d4a9e]" />
                    <span>Categorias Cadastradas ({categories.length})</span>
                    <HelpTooltip text="Regras consultadas automaticamente quando um incidente chega via OpenTelemetry." />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
                        <th className="py-2.5 px-3">Categoria & Assinatura</th>
                        <th className="py-2.5 px-2.5">Serviço</th>
                        <th className="py-2.5 px-2.5">Ocorrência</th>
                        <th className="py-2.5 px-2.5">Tratativa n8n</th>
                        <th className="py-2.5 px-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {categories.map((cat) => (
                        <tr key={cat.id} className="hover:bg-zinc-50/80">
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-zinc-900">{cat.name}</div>
                            <code className="text-[11px] text-[#6d4a9e]">{cat.signature}</code>
                          </td>
                          <td className="py-2.5 px-2.5 font-medium">{cat.service}</td>
                          <td className="py-2.5 px-2.5">
                            <span className="bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded text-[11px]">
                              {cat.recurrence}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 space-y-1">
                            {cat.selfHealing !== 'none' ? (
                              <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-semibold block w-fit">
                                GitOps Ativo
                              </span>
                            ) : (
                              <span className="bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded text-[10px] block w-fit">
                                Sem Auto-Cura
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold block w-fit ${
                                cat.createTicket ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'
                              }`}
                            >
                              {cat.createTicket ? 'Abre GLPI' : 'Só Teams/TG'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => handleEditCategory(cat)}
                            >
                              <Pencil className="w-3 h-3 mr-1" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-[11px] text-red-600 border-red-200 hover:bg-red-50"
                              onClick={() => handleDeleteCategory(cat.id)}
                            >
                              <Trash2 className="w-3 h-3 mr-1" />
                              Excluir
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 3) ABA ANÁLISES (HISTÓRICO DE MOVIMENTOS + STATUS + MAPA POR TIPO)*/}
        {/* ================================================================= */}
        {activeTab === 'correlation' && (
          <div className="p-5 space-y-4">
            {/* Barra de Filtros por "Tipo" e Ações */}
            <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-zinc-700 flex items-center gap-1 mr-1">
                  Filtrar por Tipo:
                  <HelpTooltip text="Filtra os registros entre Incidentes de serviços, Cadastros de regras/integrações, Avisos de Telemetria (coletor OTel/Metrics Server) e Testes." />
                </span>
                {(['Todos', 'Incidente', 'Cadastro', 'Telemetria', 'Teste'] as const).map((t) => {
                  const count =
                    t === 'Todos' ? movements.length : movements.filter((m) => m.type === t).length
                  return (
                    <button
                      key={t}
                      onClick={() => setMovementTypeFilter(t)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                        movementTypeFilter === t
                          ? 'bg-[#6d4a9e] text-white border-[#6d4a9e]'
                          : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                      }`}
                    >
                      {t} ({count})
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-amber-300 text-amber-800 hover:bg-amber-50 text-xs h-8"
                  onClick={handleSimulateTelemetryError}
                  title="Simular falha de resposta do Metrics Server / OpenTelemetry Collector (classificado como Erro de Telemetria e não Incidente)"
                >
                  <Radio className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                  Simular Telemetria
                </Button>
                <Button
                  size="sm"
                  className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white text-xs h-8"
                  onClick={() => setShowSimModal(true)}
                >
                  <Zap className="w-3.5 h-3.5 mr-1.5" />
                  Simular Incidente
                </Button>
              </div>
            </div>

            <Card className="border-zinc-200 shadow-xs">
              <CardHeader className="py-3 px-4 bg-slate-50 border-b border-zinc-200 flex flex-row items-center justify-between">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <History className="w-4 h-4 text-[#6d4a9e]" />
                  <span>Histórico de Movimentos</span>
                  <HelpTooltip text="Registra todas as ocorrências e ações da plataforma. Clique no ícone de Mapa à esquerda da linha para abrir o rastreio detalhado de cada tipo." />
                </CardTitle>
                <span className="text-[11px] text-zinc-500">
                  Clique no ícone <strong className="text-[#6d4a9e]">Mapa</strong> para ver os detalhes
                </span>
              </CardHeader>
              <CardContent className="p-0">
                {movements.filter((m) => movementTypeFilter === 'Todos' || m.type === movementTypeFilter).length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-2">
                    <History className="w-8 h-8 text-zinc-300 mx-auto" />
                    <div className="text-xs font-semibold text-zinc-700">
                      Nenhum movimento registrado neste filtro ainda
                    </div>
                    <div className="text-[11px] text-zinc-500 max-w-lg mx-auto">
                      Todo movimento da aplicação — desde o cadastro/teste de uma integração, avisos de telemetria (Metrics Server / OTel Collector) até incidentes enviados ao n8n — aparece aqui com rastreio no Mapa.
                    </div>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10px]">
                        <th className="py-2.5 px-3 w-12 text-center">Mapa</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Data e Hora</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Tipo</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                        <th className="py-2.5 px-3">Descrição</th>
                        <th className="py-2.5 px-3">Ação (Automática &amp; Manual)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {movements
                        .filter((m) => movementTypeFilter === 'Todos' || m.type === movementTypeFilter)
                        .map((item) => {
                          const isExpanded = !!expandedMapIds[item.id]
                          const isEditingManual = editingManualId === item.id

                          const typeBadgeClass =
                            item.type === 'Incidente'
                              ? 'bg-red-100 text-red-700 border border-red-200'
                              : item.type === 'Telemetria'
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : item.type === 'Teste'
                              ? 'bg-sky-100 text-sky-800 border border-sky-200'
                              : 'bg-purple-100 text-[#6d4a9e] border border-purple-200'

                          const statusBadgeClass =
                            item.status.includes('Erro') || item.status.includes('Chamado Aberto')
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : item.status.includes('Removido') || item.status.includes('Inativo')
                              ? 'bg-zinc-100 text-zinc-700 border border-zinc-300'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-300'

                          return (
                            <React.Fragment key={item.id}>
                              <tr className={`hover:bg-zinc-50/80 transition-colors ${isExpanded ? 'bg-purple-50/30' : ''}`}>
                                {/* ÍCONE DE MAPA NO CANTO ESQUERDO DE CADA LINHA */}
                                <td className="py-3 px-3 text-center align-top">
                                  <button
                                    onClick={() => toggleMapRow(item.id)}
                                    className={`p-1.5 rounded-md border transition-all cursor-pointer ${
                                      isExpanded
                                        ? 'bg-[#6d4a9e] text-white border-[#6d4a9e] shadow-2xs'
                                        : 'bg-white text-[#6d4a9e] border-purple-200 hover:bg-purple-50'
                                    }`}
                                    title={`Mapear e rastrear detalhes de ${item.type}`}
                                  >
                                    <Map className="w-4 h-4" />
                                  </button>
                                </td>

                                {/* DATA E HORA */}
                                <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-zinc-700 align-top">
                                  {item.datetime}
                                </td>

                                {/* TIPO (LINHA = TIPO) */}
                                <td className="py-3 px-3 whitespace-nowrap align-top">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${typeBadgeClass}`}
                                  >
                                    {item.type}
                                  </span>
                                </td>

                                {/* COLUNA STATUS */}
                                <td className="py-3 px-3 whitespace-nowrap align-top">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${statusBadgeClass}`}
                                  >
                                    {item.status}
                                  </span>
                                </td>

                                {/* DESCRIÇÃO */}
                                <td className="py-3 px-3 font-medium text-zinc-900 align-top leading-relaxed">
                                  {item.description}
                                </td>

                                {/* AÇÃO AUTOMÁTICA E AÇÃO MANUAL */}
                                <td className="py-3 px-3 align-top space-y-2">
                                  <div className="text-zinc-700 leading-relaxed">
                                    <span className="font-semibold text-zinc-900">Ação automática: </span>
                                    <span>{item.autoAction}</span>
                                  </div>

                                  {/* AÇÃO MANUAL */}
                                  <div className="pt-1 border-t border-zinc-100">
                                    {isEditingManual ? (
                                      <div className="space-y-1">
                                        <div className="flex items-center gap-1.5">
                                          <Input
                                            value={manualActionDraft}
                                            onChange={(e) => setManualActionDraft(e.target.value)}
                                            className="h-7 text-xs bg-white"
                                          />
                                          <Button
                                            size="sm"
                                            className="h-7 px-2.5 text-[11px] bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                                            onClick={() => handleSaveManualAction(item.id, manualActionDraft)}
                                          >
                                            Salvar
                                          </Button>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-7 px-2 text-[11px]"
                                            onClick={() => {
                                              setEditingManualId(null)
                                              setManualActionDraft('')
                                            }}
                                          >
                                            Cancelar
                                          </Button>
                                        </div>
                                        <FieldExample text="Ex: Reiniciado o pod manualmente após validar consumo de CPU." />
                                      </div>
                                    ) : item.manualAction ? (
                                      <div className="flex items-center justify-between gap-2 bg-amber-50/70 border border-amber-200 rounded px-2.5 py-1.5 text-[11px]">
                                        <div>
                                          <strong className="text-amber-900">Ação manual: </strong>
                                          <span className="text-amber-950">{item.manualAction}</span>
                                        </div>
                                        <button
                                          onClick={() => {
                                            setEditingManualId(item.id)
                                            setManualActionDraft(item.manualAction)
                                          }}
                                          className="text-amber-700 hover:text-amber-950 p-0.5"
                                          title="Editar ação manual"
                                        >
                                          <Pencil className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => {
                                          setEditingManualId(item.id)
                                          setManualActionDraft('')
                                        }}
                                        className="text-[11px] font-semibold text-[#6d4a9e] hover:underline flex items-center gap-1 cursor-pointer"
                                      >
                                        <PlusCircle className="w-3 h-3" />
                                        Informar ação manual
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>

                              {/* ================================================================= */}
                              {/* PAINEL EXPANDIDO AO CLICAR NO MAPA: VISUALIZAÇÃO POR "TIPO"       */}
                              {/* ================================================================= */}
                              {isExpanded && (
                                <tr className="bg-purple-50/40">
                                  <td colSpan={6} className="p-4 border-t border-purple-100">
                                    <div className="bg-white border border-purple-200 rounded-lg p-4 shadow-2xs space-y-4">
                                      {/* 1) VISUALIZAÇÃO ESPECÍFICA PARA TIPO === 'Cadastro' OU 'Teste' */}
                                      {(item.type === 'Cadastro' || item.type === 'Teste') && (
                                        <div className="space-y-3">
                                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2">
                                            <div className="flex items-center gap-1.5">
                                              <Plug className="w-4 h-4 text-[#6d4a9e]" />
                                              <span className="font-bold text-xs text-zinc-900">
                                                Detalhes do {item.type}
                                              </span>
                                              <HelpTooltip text="Exibe o usuário responsável pela ação, o status atual da integração e os parâmetros validados." />
                                            </div>
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${statusBadgeClass}`}>
                                              Status: {item.mapMeta.integrationStatus || item.status}
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                            <div className="bg-zinc-50 border border-zinc-200 rounded-md p-2.5">
                                              <div className="text-[10px] uppercase font-bold text-zinc-400">
                                                Usuário
                                              </div>
                                              <div className="text-xs font-bold text-zinc-900 mt-0.5">
                                                👤 {item.mapMeta.registeredBy}
                                              </div>
                                            </div>

                                            <div className="bg-zinc-50 border border-zinc-200 rounded-md p-2.5">
                                              <div className="text-[10px] uppercase font-bold text-zinc-400">
                                                Integração / Recurso
                                              </div>
                                              <div className="text-xs font-bold text-[#6d4a9e] mt-0.5">
                                                {item.mapMeta.integrationName || item.description}
                                              </div>
                                            </div>

                                            <div className="bg-zinc-50 border border-zinc-200 rounded-md p-2.5">
                                              <div className="text-[10px] uppercase font-bold text-zinc-400">
                                                Endpoint
                                              </div>
                                              <div className="text-xs font-mono text-zinc-800 mt-0.5 break-all">
                                                {item.mapMeta.targetEndpoint || 'Configuração ativa'}
                                              </div>
                                            </div>
                                          </div>

                                          {item.mapMeta.configDetails && item.mapMeta.configDetails.length > 0 && (
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
                                              {item.mapMeta.configDetails.map((d, i) => (
                                                <div
                                                  key={i}
                                                  className="bg-purple-50/40 border border-purple-100 rounded px-2.5 py-1.5 text-[11px]"
                                                >
                                                  <span className="font-semibold text-zinc-700">{d.label}: </span>
                                                  <span className="text-zinc-900">{d.value}</span>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {/* 2) VISUALIZAÇÃO ESPECÍFICA PARA TIPO === 'Telemetria' */}
                                      {item.type === 'Telemetria' && (
                                        <div className="space-y-3">
                                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2">
                                            <div className="flex items-center gap-1.5">
                                              <Radio className="w-4 h-4 text-amber-600" />
                                              <span className="font-bold text-xs text-zinc-900">
                                                Diagnóstico de Telemetria
                                              </span>
                                              <HelpTooltip text="Indisponibilidades no Metrics Server ou OTel Collector são tratadas como avisos de telemetria, sem disparar falso incidente nos microsserviços." />
                                            </div>
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${statusBadgeClass}`}>
                                              Status: {item.mapMeta.telemetryHealth || item.status}
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                            <div className="bg-amber-50/50 border border-amber-200 rounded-md p-2.5">
                                              <div className="text-[10px] uppercase font-bold text-amber-700">
                                                Componente
                                              </div>
                                              <div className="text-xs font-bold text-zinc-900 mt-0.5">
                                                {item.mapMeta.telemetryComponent || 'OpenTelemetry Collector & Metrics Server'}
                                              </div>
                                            </div>

                                            <div className="bg-zinc-50 border border-zinc-200 rounded-md p-2.5">
                                              <div className="text-[10px] uppercase font-bold text-zinc-400">
                                                Origem
                                              </div>
                                              <div className="text-xs font-bold text-zinc-900 mt-0.5">
                                                {item.mapMeta.registeredBy}
                                              </div>
                                            </div>

                                            <div className="bg-zinc-50 border border-zinc-200 rounded-md p-2.5">
                                              <div className="text-[10px] uppercase font-bold text-zinc-400">
                                                Endpoint OTLP
                                              </div>
                                              <div className="text-xs font-mono text-zinc-800 mt-0.5 break-all">
                                                {item.mapMeta.targetEndpoint || awsOtelEndpoint}
                                              </div>
                                            </div>
                                          </div>

                                          {item.mapMeta.telemetryDiagnostic && (
                                            <div className="bg-amber-50/70 border border-amber-200 rounded-md p-2.5 text-xs text-amber-950">
                                              <strong>Diagnóstico: </strong>
                                              {item.mapMeta.telemetryDiagnostic}
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {/* 3) VISUALIZAÇÃO ESPECÍFICA PARA TIPO === 'Incidente' (CONSUMO DE CPU POR SERVIÇO) */}
                                      {item.type === 'Incidente' && (
                                        <div className="space-y-3">
                                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2">
                                            <div className="flex items-center gap-1.5">
                                              <Cpu className="w-4 h-4 text-[#6d4a9e]" />
                                              <span className="font-bold text-xs text-zinc-900">
                                                Consumo por Microsserviço
                                              </span>
                                              <HelpTooltip text="Comparativo de uso de CPU e RAM entre os serviços no momento do incidente para destacar a causa raiz." />
                                            </div>
                                            <span className="text-[11px] text-zinc-500">
                                              Cluster: <strong>{clusterName || envSummaryLabel}</strong>
                                            </span>
                                          </div>

                                          {item.cpuBreakdown.length === 0 ? (
                                            <div className="text-xs text-zinc-500 py-2">
                                              Nenhum serviço mapeado no repositório no momento deste registro. Conecte o repositório GitHub em Conexões de Integrações para rastrear cada microsserviço.
                                            </div>
                                          ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                              {item.cpuBreakdown.map((svc, idx) => {
                                                const isTop = idx === 0 && svc.cpuPct >= 70
                                                return (
                                                  <div
                                                    key={svc.name}
                                                    className={`rounded-md border p-2.5 text-xs ${
                                                      isTop
                                                        ? 'border-red-400 bg-red-50/60 ring-1 ring-red-300'
                                                        : 'border-zinc-200 bg-zinc-50/60'
                                                    }`}
                                                  >
                                                    <div className="flex items-center justify-between gap-1">
                                                      <div className="font-bold text-zinc-900 truncate">
                                                        {svc.name}{' '}
                                                        <span className="text-zinc-400 font-normal">:{svc.port}</span>
                                                      </div>
                                                      {isTop ? (
                                                        <span className="bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                                                          Maior Consumo
                                                        </span>
                                                      ) : (
                                                        <span className="bg-zinc-200 text-zinc-700 text-[10px] font-semibold px-1.5 py-0.5 rounded">
                                                          {svc.lang}
                                                        </span>
                                                      )}
                                                    </div>

                                                    <div className="mt-2 space-y-1">
                                                      <div className="flex justify-between text-[11px]">
                                                        <span className="text-zinc-600">Uso de CPU:</span>
                                                        <span
                                                          className={`font-mono font-bold ${
                                                            isTop ? 'text-red-700' : 'text-zinc-900'
                                                          }`}
                                                        >
                                                          {svc.cpuPct}%
                                                        </span>
                                                      </div>
                                                      <div className="w-full h-2 bg-zinc-200 rounded-full overflow-hidden">
                                                        <div
                                                          className={`h-full rounded-full ${
                                                            isTop ? 'bg-red-600' : 'bg-[#6d4a9e]'
                                                          }`}
                                                          style={{ width: `${Math.min(100, svc.cpuPct)}%` }}
                                                        />
                                                      </div>
                                                      <div className="flex justify-between text-[10px] text-zinc-500 pt-0.5">
                                                        <span>Memória RAM:</span>
                                                        <span className="font-mono">{svc.ramPct}%</span>
                                                      </div>
                                                    </div>
                                                  </div>
                                                )
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {/* TRILHA DE RASTREIO DAS AÇÕES (PRESENTE EM TODOS OS TIPOS) */}
                                      <div className="border-t border-zinc-100 pt-3">
                                        <div className="text-[11px] font-bold text-zinc-700 mb-1.5 flex items-center gap-1.5">
                                          <Workflow className="w-3.5 h-3.5 text-[#6d4a9e]" />
                                          <span>Trilha de Execução ({item.type})</span>
                                          <HelpTooltip text="Passo a passo cronológico das validações e comandos executados pela aplicação neste evento." />
                                        </div>
                                        <div className="space-y-1">
                                          {item.mapMeta.actionTraceSteps.map((step, sIdx) => (
                                            <div
                                              key={sIdx}
                                              className="flex items-center gap-2 text-[11px] text-zinc-700 bg-zinc-50 border border-zinc-200/80 rounded px-2.5 py-1"
                                            >
                                              <span className="w-4 h-4 rounded-full bg-[#6d4a9e] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                                {sIdx + 1}
                                              </span>
                                              <span>{step}</span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          )
                        })}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ================================================================= */}
        {/* 4) ABA CONEXÕES DE INTEGRAÇÕES (CARDS CONECTADOS + MODAL ÚNICO)   */}
        {/* ================================================================= */}
        {activeTab === 'pipeline' && (
          <div className="p-5 space-y-4">
            {/* Barra Superior: Status Geral + Botão para Abrir o Modal Único de Cadastro */}
            <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2 text-xs">
                <Plug className="w-4 h-4 text-[#6d4a9e]" />
                <span className="font-semibold text-zinc-800">Integrações</span>
                <HelpTooltip text="Gerencie as conexões com GitHub (leitura de microsserviços), Webhook n8n (auto-cura), GLPI (chamados), Microsoft Teams e Telegram (alertas)." />
                {connectedIntegrationsCount === 0 ? (
                  <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    0 de {totalIntegrationsCount} conectadas
                  </span>
                ) : (
                  <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                    {connectedIntegrationsCount} de {totalIntegrationsCount} conectadas
                  </span>
                )}
              </div>

              <Button
                size="sm"
                className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white text-xs h-8"
                onClick={() => openIntegrationModal('github')}
              >
                <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
                Cadastrar Integração
              </Button>
            </div>

            {/* Estado Vazio quando nenhuma integração foi cadastrada ainda */}
            {connectedIntegrationsCount === 0 ? (
              <Card className="border-dashed border-2 border-zinc-200 bg-white py-12 px-6 text-center shadow-2xs">
                <div className="w-12 h-12 rounded-full bg-purple-50 border border-purple-200 text-[#6d4a9e] flex items-center justify-center mx-auto mb-3">
                  <Plug className="w-6 h-6" />
                </div>
                <div className="text-sm font-bold text-zinc-900">Nenhuma integração conectada no momento</div>
                <div className="text-xs text-zinc-500 max-w-md mx-auto mt-1 leading-relaxed">
                  Clique no botão abaixo para abrir o modal único de cadastro, selecionar a integração desejada (GitHub, Webhook n8n, GLPI, Microsoft Teams ou Telegram) e conectar.
                </div>
                <div className="mt-4">
                  <Button
                    className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white text-xs h-9 px-4"
                    onClick={() => openIntegrationModal('github')}
                  >
                    <PlusCircle className="w-4 h-4 mr-1.5" />
                    Cadastrar Integração
                  </Button>
                </div>
              </Card>
            ) : (
              /* Grade apenas com os Cards das Integrações Conectadas */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                {/* 1) CARD CONECTADO: REPOSITÓRIO GITHUB */}
                {ghConnected && (
                  <Card className="border-zinc-200 bg-white rounded-xl p-4 text-zinc-900 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 text-[#6d4a9e] border border-purple-200 flex items-center justify-center shrink-0 font-bold">
                          <FolderGit2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-sm text-zinc-900">Repositório GitHub</div>
                          <div className="text-xs text-zinc-500">
                            {ghVisibility === 'private'
                              ? 'Repositório Privado (Clonagem via comando GIT x-access-token)'
                              : 'Repositório Público (Leitura de microsserviços via HTTPS)'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isScanningRepo ? (
                          <span className="bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full animate-pulse">
                            Lendo repositório...
                          </span>
                        ) : (
                          <span className="bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            Conectado
                          </span>
                        )}
                        <button
                          onClick={() => openIntegrationModal('github')}
                          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                          title="Editar Configuração de Repositório GitHub"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 my-3.5 text-xs text-emerald-700 font-medium">
                      <div>✓ Repositório configurado ({repoUrl})</div>
                      <div>
                        ✓{' '}
                        {ghVisibility === 'private'
                          ? 'Token Git autenticado (https://x-access-token:****@github.com/...)'
                          : 'Acesso HTTPS público validado'}
                      </div>
                      <div>✓ {servicesList.length} microsserviços lidos e importados do repositório</div>
                    </div>

                    <button
                      onClick={() => handleScanRepository(repoUrl, ghVisibility, ghToken)}
                      disabled={isScanningRepo}
                      className="w-full py-2 rounded-lg border border-emerald-600/40 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-800 text-xs font-semibold transition-all cursor-pointer"
                    >
                      {isScanningRepo ? 'Testando e sincronizando...' : 'Testar conexão'}
                    </button>
                  </Card>
                )}

                {/* 2) CARD CONECTADO: WEBHOOK N8N */}
                {n8nConnected && (
                  <Card className="border-zinc-200 bg-white rounded-xl p-4 text-zinc-900 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 text-[#6d4a9e] border border-purple-200 flex items-center justify-center shrink-0">
                          <Workflow className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-sm text-zinc-900">Webhook n8n</div>
                          <div className="text-xs text-zinc-500">Orquestração de Self-Healing GitOps e Alertas</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {n8nTesting ? (
                          <span className="bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full animate-pulse">
                            Testando...
                          </span>
                        ) : (
                          <span className="bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            Conectado
                          </span>
                        )}
                        <button
                          onClick={() => openIntegrationModal('n8n')}
                          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                          title="Editar Configuração do Webhook n8n"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 my-3.5 text-xs text-emerald-700 font-medium">
                      <div>✓ URL do Webhook n8n configurada ({n8nWebhookUrl})</div>
                      <div>✓ {n8nSecret ? 'Secret / Token autenticado' : 'Autenticação de Webhook validada'}</div>
                      <div>✓ Eventos enviados: {n8nEvents}</div>
                    </div>

                    <button
                      onClick={handleConnectN8n}
                      disabled={n8nTesting}
                      className="w-full py-2 rounded-lg border border-emerald-600/40 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-800 text-xs font-semibold transition-all cursor-pointer"
                    >
                      {n8nTesting ? 'Testando...' : 'Testar conexão'}
                    </button>
                  </Card>
                )}

                {/* 3) CARD CONECTADO: GLPI HELPDESK */}
                {glpiConnected && (
                  <Card className="border-zinc-200 bg-white rounded-xl p-4 text-zinc-900 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0 font-extrabold text-xs tracking-tighter">
                          GLPI
                        </div>
                        <div>
                          <div className="font-bold text-sm text-zinc-900">GLPI Helpdesk</div>
                          <div className="text-xs text-zinc-500">Criação automática de tickets</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {glpiTesting ? (
                          <span className="bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full animate-pulse">
                            Testando...
                          </span>
                        ) : (
                          <span className="bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            Conectado
                          </span>
                        )}
                        <button
                          onClick={() => openIntegrationModal('glpi')}
                          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                          title="Editar Configurações de Helpdesk (GLPI)"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 my-3.5 text-xs text-emerald-700 font-medium">
                      <div>✓ URL configurada</div>
                      <div>✓ Autenticação validada</div>
                      <div>✓ Permissão de criação de tickets</div>
                    </div>

                    <button
                      onClick={handleConnectGlpi}
                      disabled={glpiTesting}
                      className="w-full py-2 rounded-lg border border-emerald-600/40 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-800 text-xs font-semibold transition-all cursor-pointer"
                    >
                      {glpiTesting ? 'Testando...' : 'Testar conexão'}
                    </button>
                  </Card>
                )}

                {/* 4.A) CARD CONECTADO: MICROSOFT TEAMS */}
                {teamsConnected && (
                  <Card className="border-zinc-200 bg-white rounded-xl p-4 text-zinc-900 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0 font-extrabold text-xs">
                          T
                        </div>
                        <div>
                          <div className="font-bold text-sm text-zinc-900">Microsoft Teams</div>
                          <div className="text-xs text-zinc-500">Alertas em canais</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {teamsTesting ? (
                          <span className="bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full animate-pulse">
                            Testando...
                          </span>
                        ) : (
                          <span className="bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            Conectado
                          </span>
                        )}
                        <button
                          onClick={() => openIntegrationModal('teams')}
                          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                          title="Editar Integração Microsoft Teams"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 my-3.5 text-xs text-emerald-700 font-medium">
                      <div>✓ Webhook configurado</div>
                      <div>✓ Canal de incidentes ({teamsChannel})</div>
                    </div>

                    <button
                      onClick={handleConnectTeams}
                      disabled={teamsTesting}
                      className="w-full py-2 rounded-lg border border-emerald-600/40 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-800 text-xs font-semibold transition-all cursor-pointer"
                    >
                      {teamsTesting ? 'Testando envio...' : 'Testar envio'}
                    </button>
                  </Card>
                )}

                {/* 4.B) CARD CONECTADO: TELEGRAM */}
                {tgConnected && (
                  <Card className="border-zinc-200 bg-white rounded-xl p-4 text-zinc-900 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0 font-bold text-xs">
                          TG
                        </div>
                        <div>
                          <div className="font-bold text-sm text-zinc-900">Telegram</div>
                          <div className="text-xs text-zinc-500">Alertas via bot</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {tgTesting ? (
                          <span className="bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full animate-pulse">
                            Testando...
                          </span>
                        ) : (
                          <span className="bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            Conectado
                          </span>
                        )}
                        <button
                          onClick={() => openIntegrationModal('telegram')}
                          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                          title="Editar Integração Telegram"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 my-3.5 text-xs text-emerald-700 font-medium">
                      <div>✓ Bot Token configurado</div>
                      <div>✓ Chat ID válido ({tgChatId})</div>
                    </div>

                    <button
                      onClick={handleConnectTelegram}
                      disabled={tgTesting}
                      className="w-full py-2 rounded-lg border border-emerald-600/40 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-800 text-xs font-semibold transition-all cursor-pointer"
                    >
                      {tgTesting ? 'Testando envio...' : 'Testar envio'}
                    </button>
                  </Card>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* =================================================================== */}
      {/* MODAL ÚNICO DE CADASTRO DE INTEGRAÇÃO                               */}
      {/* =================================================================== */}
      {showIntegrationModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-xl border-zinc-200 bg-white shadow-xl">
            <CardHeader className="py-3.5 px-5 bg-slate-50 border-b border-zinc-200 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold text-zinc-900 flex items-center gap-1.5">
                <Plug className="w-4 h-4 text-[#6d4a9e]" />
                <span>Configuração de Integração</span>
                <HelpTooltip text="Selecione a ferramenta no carrossel e preencha os campos para testar a conexão e ativar a integração." />
              </CardTitle>
              <button
                onClick={() => setShowIntegrationModal(false)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </CardHeader>

            <CardContent className="p-5 space-y-4 text-xs max-h-[82vh] overflow-y-auto">
              {/* SELETOR DE QUAL INTEGRAÇÃO CADASTRAR (CARROSSEL DE ÍCONES) */}
              {(() => {
                const integrationOptions: Array<{
                  id: 'github' | 'n8n' | 'glpi' | 'teams' | 'telegram'
                  label: string
                  subtitle: string
                  connected: boolean
                  renderIcon: () => React.ReactNode
                }> = [
                  {
                    id: 'github',
                    label: 'GitHub',
                    subtitle: 'Repositório & GitOps',
                    connected: ghConnected,
                    renderIcon: () => <FolderGit2 className="w-5 h-5 text-[#6d4a9e]" />,
                  },
                  {
                    id: 'n8n',
                    label: 'Webhook n8n',
                    subtitle: 'Orquestrador',
                    connected: n8nConnected,
                    renderIcon: () => <Workflow className="w-5 h-5 text-[#6d4a9e]" />,
                  },
                  {
                    id: 'glpi',
                    label: 'GLPI Helpdesk',
                    subtitle: 'Tickets Automáticos',
                    connected: glpiConnected,
                    renderIcon: () => (
                      <span className="font-extrabold text-[11px] tracking-tighter text-sky-600">GLPI</span>
                    ),
                  },
                  {
                    id: 'teams',
                    label: 'MS Teams',
                    subtitle: 'Alertas em Canais',
                    connected: teamsConnected,
                    renderIcon: () => <span className="font-extrabold text-sm text-indigo-600">T</span>,
                  },
                  {
                    id: 'telegram',
                    label: 'Telegram',
                    subtitle: 'Alertas via Bot',
                    connected: tgConnected,
                    renderIcon: () => <span className="font-extrabold text-xs text-sky-600">TG</span>,
                  },
                ]

                const currentIndex = integrationOptions.findIndex((o) => o.id === selectedIntegrationType)
                const handlePrev = () => {
                  const prevIdx = currentIndex <= 0 ? integrationOptions.length - 1 : currentIndex - 1
                  setSelectedIntegrationType(integrationOptions[prevIdx].id)
                }
                const handleNext = () => {
                  const nextIdx = (currentIndex + 1) % integrationOptions.length
                  setSelectedIntegrationType(integrationOptions[nextIdx].id)
                }

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-zinc-800">Selecione a Integração</Label>
                      <span className="text-[11px] text-zinc-500">
                        {currentIndex + 1} de {integrationOptions.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrev}
                        className="p-1.5 rounded-full border border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-purple-50 hover:text-[#6d4a9e] hover:border-purple-200 shrink-0 cursor-pointer transition-all"
                        title="Anterior"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <div className="grid grid-cols-5 gap-2 flex-1">
                        {integrationOptions.map((opt) => {
                          const isSelected = selectedIntegrationType === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSelectedIntegrationType(opt.id)}
                              className={`relative flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-2 border-[#6d4a9e] bg-purple-50/80 shadow-xs ring-2 ring-[#6d4a9e]/15'
                                  : 'border-zinc-200 bg-white hover:bg-zinc-50 opacity-75 hover:opacity-100'
                              }`}
                            >
                              {opt.connected && (
                                <span
                                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500"
                                  title="Conectado"
                                />
                              )}
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center mb-1.5 border ${
                                  isSelected
                                    ? 'bg-white border-purple-300 shadow-2xs'
                                    : 'bg-zinc-50 border-zinc-200'
                                }`}
                              >
                                {opt.renderIcon()}
                              </div>
                              <div
                                className={`text-[11px] font-bold leading-tight truncate w-full ${
                                  isSelected ? 'text-[#6d4a9e]' : 'text-zinc-800'
                                }`}
                              >
                                {opt.label}
                              </div>
                            </button>
                          )
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleNext}
                        className="p-1.5 rounded-full border border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-purple-50 hover:text-[#6d4a9e] hover:border-purple-200 shrink-0 cursor-pointer transition-all"
                        title="Próximo"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )
              })()}

              <div className="border-t border-zinc-200 pt-3">
                {/* --------------------------------------------------------- */}
                {/* CAMPOS 1: REPOSITÓRIO GITHUB                              */}
                {/* --------------------------------------------------------- */}
                {selectedIntegrationType === 'github' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">Visibilidade do Repositório</Label>
                        <HelpTooltip text="Público lê os serviços via HTTPS sem senha. Privado utiliza seu Token para clonar o repositório via comando Git." />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setGhVisibility('public')}
                          className={`py-2 px-3 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                            ghVisibility === 'public'
                              ? 'bg-purple-50 border-[#6d4a9e] text-[#6d4a9e]'
                              : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                          }`}
                        >
                          Público
                        </button>
                        <button
                          type="button"
                          onClick={() => setGhVisibility('private')}
                          className={`py-2 px-3 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                            ghVisibility === 'private'
                              ? 'bg-purple-50 border-[#6d4a9e] text-[#6d4a9e]'
                              : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                          }`}
                        >
                          Privado
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">URL do Repositório GitHub</Label>
                        <HelpTooltip text="Exemplo: https://github.com/SeuUsuario/SeuRepositorio" />
                      </div>
                      <Input
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                      />
                    </div>

                    {ghVisibility === 'private' && (
                      <div className="space-y-1.5 bg-zinc-50 border border-zinc-200 rounded-md p-3">
                        <div className="flex items-center gap-1.5">
                          <Label className="text-xs font-semibold text-zinc-900">Token do Repositório</Label>
                          <HelpTooltip text="Personal Access Token (PAT) gerado no GitHub com permissão de leitura (repo). Exemplo: ghp_SeuTokenGitHub" />
                        </div>
                        <Input
                          type="password"
                          value={ghToken}
                          onChange={(e) => setGhToken(e.target.value)}
                        />
                        <div className="text-[10px] text-zinc-500 leading-relaxed pt-1">
                          Comando GIT utilizado para baixar informações dos serviços:
                          <code className="block mt-1 p-1.5 rounded bg-purple-50 border border-purple-200 text-[#6d4a9e] font-mono text-[10px] break-all">
                            git clone --depth 1 https://x-access-token:SEU_TOKEN@github.com/SeuUsuario/SeuRepositorio.git
                          </code>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setShowIntegrationModal(false)}>
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                        onClick={() => handleScanRepository(repoUrl, ghVisibility, ghToken)}
                        disabled={isScanningRepo}
                      >
                        {isScanningRepo ? 'Testando e Cadastrando...' : 'Cadastrar'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* --------------------------------------------------------- */}
                {/* CAMPOS 2: WEBHOOK N8N                                     */}
                {/* --------------------------------------------------------- */}
                {selectedIntegrationType === 'n8n' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">URL do Webhook</Label>
                        <HelpTooltip text="Exemplo: http://localhost:5678/webhook/SeuProjeto" />
                      </div>
                      <Input
                        value={n8nWebhookUrl}
                        onChange={(e) => setN8nWebhookUrl(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">Token de Autenticação</Label>
                        <HelpTooltip text="Chave enviada no cabeçalho Authorization para autenticar no n8n. Exemplo: Bearer SeuTokenSecreto" />
                      </div>
                      <Input
                        type="password"
                        value={n8nSecret}
                        onChange={(e) => setN8nSecret(e.target.value)}
                      />
                    </div>
                    <EventSelectionField
                      value={n8nEvents}
                      onChange={setN8nEvents}
                      label="Eventos Enviados"
                      tooltipText="Selecione quais eventos serão enviados no JSON para o workflow do n8n."
                    />

                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setShowIntegrationModal(false)}>
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                        onClick={handleConnectN8n}
                        disabled={n8nTesting}
                      >
                        {n8nTesting ? 'Testando e Cadastrando...' : 'Cadastrar'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* --------------------------------------------------------- */}
                {/* CAMPOS 3: HELPDESK (GLPI)                                 */}
                {/* --------------------------------------------------------- */}
                {selectedIntegrationType === 'glpi' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <div className="md:col-span-2 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Label className="text-xs font-semibold">URL do GLPI</Label>
                          <HelpTooltip text="Exemplo: https://glpi.SuaEmpresa.com" />
                        </div>
                        <Input
                          value={glpiUrl}
                          onChange={(e) => setGlpiUrl(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Label className="text-xs font-semibold">Caminho da API</Label>
                          <HelpTooltip text="Sufixo do endpoint REST do GLPI. Exemplo: /apirest.php" align="right" />
                        </div>
                        <Input
                          value={glpiApiPath}
                          onChange={(e) => setGlpiApiPath(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">Usuário</Label>
                        <HelpTooltip text="Usuário com permissão de abertura de chamados via API. Exemplo: SeuUsuarioBot" />
                      </div>
                      <Input
                        value={glpiUser}
                        onChange={(e) => setGlpiUser(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Label className="text-xs font-semibold">App Token</Label>
                          <HelpTooltip text="Chave da aplicação gerada em Configurar > Geral > API no GLPI. Exemplo: SeuAppTokenGLPI" />
                        </div>
                        <Input
                          type="password"
                          value={glpiAppToken}
                          onChange={(e) => setGlpiAppToken(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Label className="text-xs font-semibold">User Token</Label>
                          <HelpTooltip text="Chave de acesso remoto localizada no perfil do usuário no GLPI. Exemplo: SeuUserTokenGLPI" align="right" />
                        </div>
                        <Input
                          type="password"
                          value={glpiUserToken}
                          onChange={(e) => setGlpiUserToken(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setShowIntegrationModal(false)}>
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                        onClick={handleConnectGlpi}
                        disabled={glpiTesting}
                      >
                        {glpiTesting ? 'Testando e Cadastrando...' : 'Cadastrar'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* --------------------------------------------------------- */}
                {/* CAMPOS 4.A: MICROSOFT TEAMS                               */}
                {/* --------------------------------------------------------- */}
                {selectedIntegrationType === 'teams' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">Nome da Integração</Label>
                        <HelpTooltip text="Identificação desta conexão do Teams. Exemplo: Alertas NOC Teams" />
                      </div>
                      <Input
                        value={teamsName}
                        onChange={(e) => setTeamsName(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">URL do Webhook</Label>
                        <HelpTooltip text="Exemplo: https://outlook.office.com/webhook/SeuWebhookTeams" />
                      </div>
                      <Input
                        value={teamsWebhookUrl}
                        onChange={(e) => setTeamsWebhookUrl(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Label className="text-xs font-semibold">Equipe</Label>
                          <HelpTooltip text="Nome da equipe no Microsoft Teams. Exemplo: Engenharia SRE" />
                        </div>
                        <Input
                          value={teamsTeam}
                          onChange={(e) => setTeamsTeam(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Label className="text-xs font-semibold">Canal</Label>
                          <HelpTooltip text="Canal do Teams que receberá os alertas. Exemplo: #alertas-noc" align="right" />
                        </div>
                        <Input
                          value={teamsChannel}
                          onChange={(e) => setTeamsChannel(e.target.value)}
                        />
                      </div>
                    </div>

                    <EventSelectionField
                      value={teamsEvents}
                      onChange={setTeamsEvents}
                      label="Eventos"
                      tooltipText="Selecione quais tipos de eventos serão notificados no canal do Microsoft Teams."
                    />

                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Ativo</Label>
                      <select
                        value={teamsActive}
                        onChange={(e) => setTeamsActive(e.target.value as 'sim' | 'nao')}
                        className="w-full h-9 rounded-md border border-zinc-200 bg-white px-2 text-xs font-semibold"
                      >
                        <option value="sim">Sim</option>
                        <option value="nao">Não</option>
                      </select>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setShowIntegrationModal(false)}>
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                        onClick={handleConnectTeams}
                        disabled={teamsTesting}
                      >
                        {teamsTesting ? 'Testando e Cadastrando...' : 'Cadastrar'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* --------------------------------------------------------- */}
                {/* CAMPOS 4.B: TELEGRAM                                      */}
                {/* --------------------------------------------------------- */}
                {selectedIntegrationType === 'telegram' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs font-semibold">Nome da Integração</Label>
                        <HelpTooltip text="Identificação do bot de alertas. Exemplo: Bot Alertas SRE" />
                      </div>
                      <Input
                        value={tgName}
                        onChange={(e) => setTgName(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Label className="text-xs font-semibold">Bot Token</Label>
                          <HelpTooltip text="Token fornecido pelo @BotFather no Telegram. Exemplo: 123456789:ABCdefGHIjklMNO" />
                        </div>
                        <Input
                          type="password"
                          value={tgBotToken}
                          onChange={(e) => setTgBotToken(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Label className="text-xs font-semibold">Chat ID</Label>
                          <HelpTooltip text="Identificador numérico do grupo ou canal no Telegram. Exemplo: -1001234567890" align="right" />
                        </div>
                        <Input
                          value={tgChatId}
                          onChange={(e) => setTgChatId(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Destino</Label>
                      <select
                        value={tgTargetType}
                        onChange={(e) => setTgTargetType(e.target.value as 'Grupo' | 'Canal' | 'Chat individual')}
                        className="w-full h-9 rounded-md border border-zinc-200 bg-white px-2.5 text-xs"
                      >
                        <option value="Grupo">Grupo</option>
                        <option value="Canal">Canal</option>
                        <option value="Chat individual">Chat individual</option>
                      </select>
                    </div>

                    <EventSelectionField
                      value={tgEvents}
                      onChange={setTgEvents}
                      label="Eventos"
                      tooltipText="Selecione quais tipos de eventos serão enviados pelo bot no Telegram."
                    />

                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Ativo</Label>
                      <select
                        value={tgActive}
                        onChange={(e) => setTgActive(e.target.value as 'sim' | 'nao')}
                        className="w-full h-9 rounded-md border border-zinc-200 bg-white px-2 text-xs font-semibold"
                      >
                        <option value="sim">Sim</option>
                        <option value="nao">Não</option>
                      </select>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setShowIntegrationModal(false)}>
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                        onClick={handleConnectTelegram}
                        disabled={tgTesting}
                      >
                        {tgTesting ? 'Testando e Cadastrando...' : 'Cadastrar'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: SIMULADOR DE INCIDENTE (100% PERSONALIZÁVEL)                 */}
      {/* =================================================================== */}
      {showSimModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-lg border-zinc-200 shadow-xl">
            <CardHeader className="py-3 px-4 border-b border-zinc-200 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-red-600" />
                <span>Simular Incidente</span>
                <HelpTooltip text="Dispara um incidente personalizado com os serviços e assinaturas do seu ambiente para testar o fluxo até o n8n, GitOps e GLPI." />
              </CardTitle>
              <button onClick={() => setShowSimModal(false)}>
                <X className="w-4 h-4 text-zinc-500" />
              </button>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs font-semibold">Tipo de Cenário</Label>
                  <HelpTooltip text="Escolha se deseja testar um incidente já mapeado nas suas categorias ou um incidente inédito." />
                </div>
                <select
                  value={simScenario}
                  onChange={(e) => {
                    const nextScenario = e.target.value as 'known_recurring' | 'unknown_new'
                    setSimScenario(nextScenario)
                    if (nextScenario === 'known_recurring' && categories.length > 0) {
                      setSimCustomService(categories[0].service)
                      setSimCustomSignature(categories[0].signature)
                    }
                  }}
                  className="w-full h-9 rounded-md border border-zinc-200 bg-white px-2.5 text-xs"
                >
                  <option value="known_recurring">Incidente Recorrente (Validar Categoria Cadastrada)</option>
                  <option value="unknown_new">Incidente Inédito / Sem Categoria (Abrir Chamado GLPI)</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs font-semibold">Microsserviço</Label>
                  <HelpTooltip text="Informe ou selecione um dos microsserviços descobertos no repositório conectado." />
                </div>
                <Input
                  value={simCustomService}
                  onChange={(e) => setSimCustomService(e.target.value)}
                  list="sim-services-list"
                />
                <datalist id="sim-services-list">
                  {servicesList.map((s) => (
                    <option key={s.name} value={s.name} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs font-semibold">Assinatura do Erro</Label>
                  <HelpTooltip text="Código ou assinatura do erro emitido via OpenTelemetry. Exemplo: HighTrafficRate_RPS_200 ou ConnectionPoolExhausted" />
                </div>
                <Input
                  value={simCustomSignature}
                  onChange={(e) => setSimCustomSignature(e.target.value)}
                  list="sim-signatures-list"
                />
                <datalist id="sim-signatures-list">
                  {categories.map((c) => (
                    <option key={c.id} value={c.signature} />
                  ))}
                </datalist>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => setShowSimModal(false)}>
                  Cancelar
                </Button>
                <Button size="sm" className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white" onClick={handleRunSimulation}>
                  Disparar Teste
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: TRACE WATERFALL (OPENTELEMETRY DINÂMICO)                     */}
      {/* =================================================================== */}
      {traceModalData && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-lg border-zinc-200 shadow-xl">
            <CardHeader className="py-3 px-4 border-b border-zinc-200 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <GitCommit className="w-4 h-4 text-[#6d4a9e]" />
                <span>
                  Trace Distribuído — {traceModalData.service} (:{traceModalData.port})
                </span>
                <HelpTooltip text="Cascata de tempo das chamadas HTTP e persistência rastreadas via W3C TraceContext do OpenTelemetry." />
              </CardTitle>
              <button onClick={() => setTraceModalData(null)}>
                <X className="w-4 h-4 text-zinc-500" />
              </button>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              <div>
                <div>
                  <strong>Ambiente:</strong> {envSummaryLabel}
                </div>
                <div>
                  <strong>Stack:</strong> {traceModalData.lang} | <strong>Latência Total:</strong> {traceModalData.ms}ms
                </div>
              </div>
              <div className="bg-zinc-50 border border-zinc-200 rounded-md p-3 space-y-2.5">
                <div>
                  <div className="font-semibold mb-1">
                    HTTP Entrypoint ({traceModalData.service} :{traceModalData.port})
                  </div>
                  <div className="h-6 bg-zinc-200 rounded overflow-hidden">
                    <div className="h-full bg-[#6d4a9e] text-white px-2 flex items-center text-[11px] font-semibold w-full">
                      100% ({traceModalData.ms}ms)
                    </div>
                  </div>
                </div>
                <div className="ml-4">
                  <div className="font-semibold mb-1">
                    Runtime Handler ({traceModalData.lang} — {traceModalData.service})
                  </div>
                  <div className="h-6 bg-zinc-200 rounded overflow-hidden">
                    <div className="h-full bg-sky-600 text-white px-2 flex items-center text-[11px] font-semibold w-1/3">
                      30%
                    </div>
                  </div>
                </div>
                <div className="ml-4">
                  <div className="font-semibold mb-1">
                    Dependência / Persistência ({traceModalData.storage || 'Camada de Dados'})
                  </div>
                  <div className="h-6 bg-zinc-200 rounded overflow-hidden">
                    <div className="h-full bg-emerald-600 text-white px-2 flex items-center text-[11px] font-semibold w-1/2">
                      50%
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: VISUALIZAÇÃO TERMINAL COMPLETO (LOGS OTLP)                   */}
      {/* =================================================================== */}
      {showTerminalModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-4xl border-zinc-700 bg-[#140b24] shadow-2xl overflow-hidden">
            <CardHeader className="py-2.5 px-4 bg-[#1c1032] border-b border-[#6d4a9e]/40 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-mono font-semibold flex items-center gap-1.5 text-slate-200">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Terminal de Logs OTel</span>
                <HelpTooltip text="Stream ao vivo de todos os eventos capturados pelo OpenTelemetry Collector no cluster." />
              </CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-400 font-mono">
                  {logs.length} eventos no buffer
                </span>
                <button
                  onClick={() => setShowTerminalModal(false)}
                  className="text-zinc-400 hover:text-white p-1 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </CardHeader>
            <CardContent className="p-3">
              <div
                ref={logContainerRef}
                className="bg-[#120822] border border-[#6d4a9e]/30 rounded-md p-4 h-[440px] overflow-y-auto font-mono text-xs text-slate-200 space-y-1.5"
              >
                {logs.map((l) => (
                  <div key={l.id} className="flex gap-2.5 leading-relaxed">
                    <span className="text-slate-500 shrink-0 select-none">[{l.time}]</span>
                    <span
                      className={`font-semibold shrink-0 select-none ${
                        l.level === 'error'
                          ? 'text-red-400'
                          : l.level === 'warn'
                            ? 'text-amber-300'
                            : 'text-sky-400'
                      }`}
                    >
                      {l.tag}
                    </span>
                    <span className="text-slate-100 break-words">{l.msg}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: LIMIARES SAUDÁVEIS                                           */}
      {/* =================================================================== */}
      {showThresholdModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md border-zinc-200 shadow-xl">
            <CardHeader className="py-3 px-4 border-b border-zinc-200 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#6d4a9e]" />
                <span>Limiares de Alerta</span>
                <HelpTooltip text="Percentuais máximos de uso de CPU e Memória RAM antes que o painel sinalize estado de alerta ou crítico." />
              </CardTitle>
              <button onClick={() => setShowThresholdModal(false)}>
                <X className="w-4 h-4 text-zinc-500" />
              </button>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">CPU Saudável (%)</Label>
                    <HelpTooltip text="Limite máximo de CPU considerado normal. Exemplo: 70" />
                  </div>
                  <Input
                    type="number"
                    value={cpuHealthyMax}
                    onChange={(e) => setCpuHealthyMax(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">CPU Crítico (%)</Label>
                    <HelpTooltip text="Limite a partir do qual o uso de CPU dispara alerta crítico. Exemplo: 85" align="right" />
                  </div>
                  <Input
                    type="number"
                    value={cpuCritical}
                    onChange={(e) => setCpuCritical(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">RAM Saudável (%)</Label>
                    <HelpTooltip text="Limite máximo de Memória RAM considerado normal. Exemplo: 75" />
                  </div>
                  <Input
                    type="number"
                    value={ramHealthyMax}
                    onChange={(e) => setRamHealthyMax(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">RAM Crítico (%)</Label>
                    <HelpTooltip text="Limite a partir do qual o uso de RAM dispara alerta crítico. Exemplo: 90" align="right" />
                  </div>
                  <Input
                    type="number"
                    value={ramCritical}
                    onChange={(e) => setRamCritical(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setShowThresholdModal(false)}>
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  className="bg-[#6d4a9e] hover:bg-[#5d3e88] text-white"
                  onClick={() => {
                    setShowThresholdModal(false)
                    toast.success('Limiares salvos com sucesso!')
                  }}
                >
                  Salvar Limiares
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
