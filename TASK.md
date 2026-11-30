# ToggleMaster Observability --- Plano de Projeto e Backlog de Tasks

**Documento:** `TASK.md`\
**Produto:** ToggleMaster Observability & Active Response\
**Modelo de instalação:** Local / Rede Local (Homelab & Estudos)\
**Público inicial:** Pessoal / Acadêmico (FIAP Tech Challenge)\
**Arquitetura inicial:** React + FastAPI + PostgreSQL + Docker Compose\
**Status:** Planejamento com Observabilidade Total, Resposta Ativa via GitHub Actions e Notificação Omnichannel

------------------------------------------------------------------------

## 1. Visão do produto

O ToggleMaster Observability é uma aplicação de observabilidade e resposta ativa voltada para ambientes de microsserviços. O sistema reúne dados de ferramentas existentes (Prometheus, Loki, OpenTelemetry, Datadog), monitora a saúde do ecossistema, correlaciona incidentes e executa ações de remediação.

### 1.1 Proposta Central de Valor
> *"Precisamos de Observabilidade Total e Resposta Ativa. Se um serviço ficar lento, precisamos ver o Trace; se der erro, precisamos dos Logs centralizados; se um limite for atingido, o time deve ser acordado pelo Helpdesk interno; e o próprio sistema deve tentar se curar (Self-Healing via GitHub Actions)."*

### 1.2 Os 3 Pilares da Resposta Ativa
1. **Self-Healing Automatizado via GitHub Actions:** Problemas operacionais previsíveis acionam workflows do GitHub Actions via API (`repository_dispatch` / `workflow_dispatch`).
2. **Geração de Tickets no Helpdesk para Ação Humana:** Problemas que apresentam risco de corrupção ou que exigem julgamento humano (banco de dados, storage, credenciais) bloqueiam o auto-healing e abrem chamado formal no Helpdesk interno.
3. **Notificação Universal (Teams e Telegram):** **100% dos incidentes** — sejam curados automaticamente ou demandando intervenção humana — disparam notificações ricas em tempo real nos canais do Microsoft Teams e do Telegram.

------------------------------------------------------------------------

## 2. Matriz de Decisão: Self-Healing vs. Ação Humana

| Incidente Operacional | Sintoma / Gatilho | Resolução Adotada | Workflow GitHub Actions / Ação | Notificação Obrigatória |
| :--- | :--- | :--- | :--- | :--- |
| **Sobrecarga de Tráfego no Gateway** | Vazão > limiar (ex: > 200 req/s) e fila crescente | **Self-Healing Automático** | `scale-service.yml` (escala réplicas de 1 para 3) | Microsoft Teams + Telegram |
| **Pod Travado / Memory Leak** | Healthcheck timeout (30s) ou RAM > 90% contínua | **Self-Healing Automático** | `restart-workload.yml` (rollout restart suave) | Microsoft Teams + Telegram |
| **Pool de Conexões Esgotado** | Erros de pool timeout no PostgreSQL | **Self-Healing Automático** | `recycle-pool.yml` (recicla conexões ociosas) | Microsoft Teams + Telegram |
| **Falha de CrashLoopBackOff pós-deploy** | Pod falhando consecutivamente após nova release | **Self-Healing Automático** | `rollback-release.yml` (rollback para imagem anterior) | Microsoft Teams + Telegram |
| **Falha de Schema / Migração DDL** | Erro de DDL / incompatibilidade de tabela no banco | **Ação Humana Obrigatória** | **Gera Ticket Helpdesk P1** (Auto-healing bloqueado) | Microsoft Teams + Telegram (P1) |
| **Esgotamento de Storage / PVC** | Espaço em disco no cluster > 95% | **Ação Humana Obrigatória** | **Gera Ticket Helpdesk P1** (Exige resize manual de PVC) | Microsoft Teams + Telegram (P1) |
| **Chave de API Externa Expirada** | HTTP 401/403 persistente em gateway externo | **Ação Humana Obrigatória** | **Gera Ticket Helpdesk P2** (Exige rotação de segredo) | Microsoft Teams + Telegram (P2) |
| **Bug de Lógica / 500 persistente** | Exceções de código não resolvidas por restart | **Ação Humana Obrigatória** | **Gera Ticket Helpdesk P2** (Encaminha para squad dev) | Microsoft Teams + Telegram (P2) |

------------------------------------------------------------------------

## 3. Arquitetura e Fluxo de Execução

```
[ Monitoramento em Tempo Real ]
      │ (Prometheus / Loki / Traces)
      ▼
[ Threshold Engine (ToggleMaster) ]
      │
      ├── Limiar violado (Histerese de 3 checagens)
      ▼
[ Matriz de Decisão de Incidentes ]
      │
      ├── Caso 1: Problema Elegível para Auto-Cura
      │     ├── 1. Dispara POST /repos/{org}/{repo}/dispatches (GitHub Actions)
      │     ├── 2. Workflow executa scale / restart / recycle no cluster
      │     └── 3. Envia Notificação: [RESOLVIDO VIA GITHUB ACTIONS] ➔ Teams & Telegram
      │
      └── Caso 2: Problema Crítico de Ação Humana
            ├── 1. Bloqueia Auto-Healing por segurança (anti-corrupção)
            ├── 2. Dispara POST na API do Helpdesk Interno ➔ Gera Ticket #TK-XXXX
            └── 3. Envia Notificação: [AÇÃO HUMANA REQUERIDA - TICKET ABERTO] ➔ Teams & Telegram
```

------------------------------------------------------------------------

## 4. Backlog de Tarefas

### TASK-001 a TASK-007 --- Fundação & Ambiente Local
- [x] Repositório, FastAPI, PostgreSQL e Docker Compose.
- [x] Autenticação básica (Argon2id/Bcrypt) com JWT e perfis `admin` e `leitor`.
- [x] Criptografia simétrica de segredos de conexão (`Fernet`).

### TASK-008 a TASK-012 --- Observabilidade Total (M1)
- [x] Adaptador Prometheus para métricas de cluster e microsserviços.
- [x] Adaptador Loki para logs centralizados e live tail stream.
- [x] Dashboard com saúde do ecossistema, taxa de requisições de microsserviços e terminal de logs escuro.
- [x] Modo TV / Tela Cheia com recolhimento da barra superior e exibição do card de alertas operacionais.

### TASK-013 --- Motor de Limiares e Alertas Inteligentes
- [x] Configuração dinâmica de limiares (Vazão do Gateway, Latência P95, CPU, RAM e Erros).
- [x] Correlação cruzada de sinais (Métricas + Logs do Loki).

### TASK-014 --- Resposta Ativa & Self-Healing via GitHub Actions
- [x] Integração com API REST do GitHub Actions (`repository_dispatch`).
- [x] Catálogo explícito de problemas que o Self-Healing resolve vs. problemas que exigem humano.
- [x] Disparo dos workflows de remediação (`scale-service.yml`, `restart-workload.yml`, `recycle-pool.yml`).
- [x] Bloqueio de auto-healing para falhas de schema/disco, gerando ticket formal de Helpdesk.

### TASK-015 --- Notificação Omnichannel (Teams & Telegram)
- [x] Adaptador de Webhook para Microsoft Teams (cards ricos com status, run ID e métrica violada).
- [x] Adaptador para Telegram Bot API (mensagens instantâneas para canal de operações).
- [x] Garantia de que 100% dos eventos (auto-curados ou humanos) notificam ambas as plataformas.

------------------------------------------------------------------------

## 5. Roteiro de Demonstração (FIAP Tech Challenge)

1. **Acessar o Dashboard:** Visualizar a saúde do cluster K8s, a taxa de requisições dos 5 microsserviços e os logs roxos escuros em tempo real.
2. **Ativar o Modo TV:** Demonstrar a barra superior recolhida e o Card de Alerta dinâmico no topo.
3. **Simular Problema Automatizável:**
   * Clicar em *"Simular Sobrecarga"* na aba de Self-Healing.
   * Visualizar o gatilho, a chamada ao GitHub Actions (`scale-service.yml`), a notificação no Teams/Telegram e a normalização do serviço.
4. **Simular Problema de Ação Humana:**
   * Clicar em *"Simular Falha de Migração"*.
   * Comprovar que o auto-healing é vetado por risco aos dados, demonstrar o Ticket gerado no Helpdesk e o alarme P1 enviado ao Teams/Telegram.
