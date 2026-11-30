# ToggleMaster Observability --- Versão MVP (Fundação & Resposta Ativa)

**Documento:** `MVP.md`\
**Produto:** ToggleMaster Observability (Edição MVP Integrada)\
**Modelo de implantação:** Rede Local / Laboratório Docker Compose\
**Público-alvo:** Estudo & Demonstração Técnica (FIAP Tech Challenge)\
**Stack Central:** React + FastAPI + PostgreSQL + n8n + GLPI + GitHub Actions\
**Fontes de Telemetria:** Prometheus, Loki, OpenTelemetry e Datadog\
**Status:** Especificação de MVP escalável para a arquitetura completa

------------------------------------------------------------------------

## 1. Visão do Produto MVP

O **ToggleMaster MVP** é a versão inicial, funcional e modular da plataforma de observabilidade e resposta ativa. Seu objetivo é comprovar o ciclo completo de monitoramento e remediação em ambiente de laboratório com o menor atrito operacional possível, mantendo a arquitetura pronta para escalar para a versão corporativa final.

### 1.1 A Tese Central Comprovada pelo MVP
> *"Se um serviço ficar lento, consultamos o **Trace (OpenTelemetry / Datadog)**; se der erro, consultamos os **Logs centralizados (Loki)**; se um limite for violado, o **n8n** orquestra o alarme; se o problema exigir ação humana, abre-se um ticket no **GLPI**; se for um problema operacional padronizado, o sistema aciona o **GitHub Actions (Self-Healing)**; e em **100% dos casos**, o time é notificado no **Microsoft Teams e Telegram** via n8n."*

### 1.2 O Papel Estratégico de Cada Ferramenta no MVP
- **Prometheus:** Coleta e disponibilização de métricas da infraestrutura e dos microsserviços.
- **Loki:** Agregação e indexação leve de logs em tempo real sem custo de armazenamento duplicado.
- **OpenTelemetry (OTel Collector):** Rastreamento distribuído (*tracing*) para identificar nós com lentidão e gargalos.
- **Datadog:** Integração com métricas de APM e monitores de nuvem sob demanda.
- **n8n (Orquestrador de Webhooks):** O "cérebro" das integrações, que recebe os alertas do ToggleMaster, roteia notificações para Teams/Telegram e chama a API do GLPI.
- **GLPI (ITSM / Helpdesk):** Abertura automática de tickets para incidentes que dependem de ação humana.
- **GitHub Actions (Self-Healing):** Execução de workflows de repositório (*runbooks*) para auto-recuperação do ambiente.

------------------------------------------------------------------------

## 2. Diagrama da Arquitetura do MVP

```
   ┌────────────────────────────────────────────────────────────────────────┐
   │                     FONTES DE TELEMETRIA                             │
   │  [ Prometheus ]     [ Loki ]       [ OpenTelemetry ]    [ Datadog ]   │
   │    (Métricas)        (Logs)            (Traces)          (APM/Cloud)  │
   └────────┬───────────────┬───────────────────┬──────────────────┬───────┘
            │               │                   │                  │
            └───────────────┼───────────────────┼──────────────────┘
                            ▼                   ▼
   ┌────────────────────────────────────────────────────────────────────────┐
   │                   TOGGLEMASTER BACKEND & DASHBOARD                    │
   │   - Dashboard em Tempo Real + Modo TV para NOC                         │
   │   - Centralização da Saúde do Ecossistema e Microsserviços            │
   │   - Threshold Engine (Detecção de Violação de Limiares)               │
   │   - Matriz de Decisão: Problema Automatizável vs. Ação Humana         │
   └────────┬───────────────────────────────────────────────────────────────┘
            │
            ├──────── [ Caso 1: Problema com Auto-Cura ]
            │              │
            │              ▼ Dispara Workflow Dispatch (API)
            │         ┌─────────────────────────────────────────────────────┐
            │         │         GITHUB ACTIONS (SELF-HEALING)               │
            │         │   - scale-service.yml (escala pods)                 │
            │         │   - restart-workload.yml (rollout restart)          │
            │         │   - recycle-pool.yml (limpa conexões presas)        │
            │         └────────┬────────────────────────────────────────────┘
            │                  │
            │                  ▼ Emite evento de cura concluída
            ▼                  │
   ┌───────────────────────────┴────────────────────────────────────────────┐
   │                           n8n (WEBHOOK ENGINE)                         │
   │   1. Recebe payload estruturado do evento ou alerta                   │
   │   2. Se exigir humano ➔ Dispara POST na API do GLPI (Abre Ticket)      │
   │   3. Formata e envia mensagens ricas para os canais de comunicação:    │
   └────────┬───────────────────────────────────────────┬───────────────────┘
            │                                           │
            ▼ Webhook MessageCard                       ▼ Bot API
   ┌───────────────────┐                       ┌───────────────────┐
   │  Microsoft Teams  │                       │   Telegram Bot    │
   │ (Canal Incidentes)│                       │   (@AlertaNocBot) │
   └───────────────────┘                       └───────────────────┘
```

------------------------------------------------------------------------

## 3. Matriz de Decisão do MVP: Self-Healing vs. Ticket no GLPI

| Incidente Detectado | Gatilho Técnico | Resolução Adotada | Ação do GitHub Actions | Ação do GLPI (via n8n) | Notificação (Teams + Telegram) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Sobrecarga de Tráfego no Gateway** | Vazão > 200 req/s em 3 checagens | **Self-Healing** | `scale-service.yml` (escala pods de 1 para 3) | Não gera ticket (auto-recuperado) | Envia aviso: *"Resolvido por Self-Healing"* |
| **Pod Travado / Memory Leak** | RAM > 90% contínua ou health timeout | **Self-Healing** | `restart-workload.yml` (rollout restart suave) | Não gera ticket (auto-recuperado) | Envia aviso: *"Pod reiniciado com sucesso"* |
| **Conexões Presas no Banco** | Timeout no pool de conexões | **Self-Healing** | `recycle-pool.yml` (recicla sockets ociosos) | Não gera ticket (auto-recuperado) | Envia aviso: *"Pool de conexões reciclado"* |
| **Falha de Schema / Migração SQL** | Erro de DDL / tabela inexistente | **Ação Humana** | **Bloqueado** (risco aos dados) | **Gera Ticket P1 no GLPI** com log anexado | Envia alerta: *"Ação Humana Obrigatória - Ticket #TK"* |
| **Storage / Volume PVC Cheio** | Espaço em disco > 95% | **Ação Humana** | **Bloqueado** (exige resize manual) | **Gera Ticket P1 no GLPI** para infraestrutura | Envia alerta: *"Ação Humana Obrigatória - Ticket #TK"* |
| **Credencial Externa Expirada** | HTTP 401/403 persistente no gateway | **Ação Humana** | **Bloqueado** (exige novo segredo) | **Gera Ticket P2 no GLPI** para squad | Envia alerta: *"Ação Humana Obrigatória - Ticket #TK"* |

------------------------------------------------------------------------

## 4. Estrutura do Repositório do MVP

``` text
togglemaster-mvp/
├── docker-compose.yml           # Sobe toda a stack com um comando
├── .env.example                 # Configurações de portas, chaves e URLs
├── README.md
├── MVP.md
│
├── frontend/                    # Interface moderna em React (estilo shadcn/ui)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx    # Saúde do ecossistema, métricas, microsserviços e logs
│   │   │   ├── SelfHealing.tsx  # Catálogo de problemas, simulador e feed de notificações
│   │   │   ├── Logs.tsx         # Logs Explorer integrado ao Loki
│   │   │   └── Settings.tsx     # Conexões e limiares de alerta
│   │   └── components/
│   └── Dockerfile
│
├── backend/                     # API FastAPI simples e modular
│   ├── app/
│   │   ├── api/
│   │   │   ├── metrics.py       # Consulta a Prometheus e Datadog
│   │   │   ├── logs.py          # Consulta LogQL ao Loki
│   │   │   ├── traces.py        # Consulta de spans do OpenTelemetry
│   │   │   ├── alerts.py        # Disparo de webhooks para o n8n
│   │   │   └── healing.py       # Disparo da API do GitHub Actions
│   │   ├── core/
│   │   │   └── thresholds.py    # Motor de avaliação de limiares
│   │   └── main.py
│   └── Dockerfile
│
├── n8n/                         # Workflows pré-configurados do n8n
│   ├── workflows/
│   │   ├── webhook-dispatcher.json # Roteamento de alertas (Teams / Telegram / GLPI)
│   │   └── glpi-ticket-creator.json # Criação de chamado via API REST do GLPI
│   └── backup/
│
├── glpi/                        # Configuração e volume do Helpdesk GLPI
│   └── docker-compose.glpi.yml
│
└── github-workflows/            # Exemplos de workflows para o repositório
    ├── scale-service.yml
    ├── restart-workload.yml
    └── recycle-pool.yml
```

------------------------------------------------------------------------

## 5. Como os Componentes se Comunicam no MVP

### 5.1 Seleção de Ambiente no Login (On-Premises vs. Cloud AWS / Azure)
Para garantir que a observabilidade seja responsiva tanto em nuvem quanto em infraestrutura local (monitorando os **5 microsserviços no Kubernetes**, com **GitOps** e **CI/CD**), a tela de login possui um seletor de ambiente:
- **On-Premises (Kubernetes Local / Bare Metal):** Conecta diretamente ao Cluster K8s local e ao Endpoint do **OpenTelemetry Collector** (`http://otel-collector.local:4318`).
- **Cloud Provider:**
  - **AWS (Ativo):** Solicita os dados essenciais para que o Dashboard converse com a infraestrutura AWS e receba os fluxos do OpenTelemetry:
    - `AWS Region` (ex: `sa-east-1`, `us-east-1`)
    - `EKS Cluster Name` (onde rodam os 5 microsserviços)
    - `AWS Access Key ID` / `IAM Role ARN` e `AWS Secret Access Key`
    - `Endpoint AWS OpenTelemetry Collector (OTLP / ADOT)`
    - `Repositório GitOps (ArgoCD / GitHub Actions CI-CD)`
  - **Microsoft Azure (Inativo / Evolução Futura):** Exibido na interface com selo *"Em Breve"* para demonstrar a extensibilidade Multi-Cloud da plataforma.

### 5.2 O Papel Centralizador do OpenTelemetry & Desacoplamento do Datadog for Education (Zero Vendor Lock-in)
- **Código dos 5 Microsserviços 100% Agnóstico:** Os microsserviços (`auth-service`, `flag-service`, `targeting-service`, `evaluation-service` e `analytics-service`) conhecem **apenas OpenTelemetry** (protocolo OTLP e propagação W3C `traceparent`). **Não existe nenhuma chamada, biblioteca ou SDK proprietário do Datadog (`ddtrace`) dentro da lógica de negócio.**
- **Datadog for Education como Exporter Plug & Play (`otel-collector-config.yaml`):** O **OpenTelemetry Collector** recebe toda a telemetria e distribui para a stack **100% Open-Source** (Prometheus, Loki, Grafana Tempo e nosso Dashboard). Para cumprir o requisito do Tech Challenge, o Collector ativa o exporter `datadog` apontando para a conta **Datadog for Education** (`DD_API_KEY` + `DD_SITE`).
- **Remoção Simples (1 Clique / 1 Linha):** Quando desejar operar de forma 100% Open-Source sem Datadog, basta desativar o exporter `datadog` na configuração do OTel Collector (ou no botão *Toggle* do Dashboard), sem tocar em uma única linha de código dos 5 microsserviços.

### 5.3 Motor de Categorias de Incidentes, Correlação Histórica (Ontem vs. Hoje) & n8n
A tela de regras do Dashboard **não é para criar um incidente avulso**, mas sim para **cadastrar Categorias de Incidentes (Base de Conhecimento e Tratativas Automáticas)**:
1. **Análise Histórica (Ontem vs. Hoje):** Sempre que o OpenTelemetry entrega uma anomalia ao Dashboard, o motor verifica se o incidente que aconteceu hoje é o mesmo que aconteceu ontem/anteriormente e se existe uma **Categoria de Incidente** cadastrada para aquela assinatura técnica.
2. **Quando o Incidente é NOVO (Sem Histórico / Sem Categoria Cadastrada):**
   - Por segurança operacional, **todo incidente inédito abre obrigatoriamente um chamado no GLPI** (`create_ticket: true`) e notifica no Teams/Telegram.
   - O Dashboard exibe imediatamente um **Alerta de Aprendizado para o Técnico**: *"Incidente Inédito detectado! Clique para Cadastrar uma Categoria e Tratativa Automática"*.
3. **Quando o Técnico Cadastra a Categoria de Incidente:**
   - O técnico define o **Nome da Categoria**, a **Assinatura Técnica (Métrica/Log)**, o **Microsserviço Alvo**, o **Requisito de Recorrência** (ex: *Ocorreu Ontem e Repetiu Hoje >= 2x*), o **Comando de Self-Healing (`scale-service.yml`, `restart-workload.yml`, `recycle-pool.yml`)** e a tag **`create_ticket` (`true/false`)**.
4. **Quando o Incidente se Repete e Enquadra na Categoria:**
   - O Dashboard envia o payload de decisão para o **n8n**, que é quem guarda as credenciais e **conecta no GitOps / GitHub Actions** para acionar o Self-Healing, abre (ou não) o chamado no GLPI conforme a categoria e notifica 100% no **Teams e Telegram**.

------------------------------------------------------------------------

## 6. Backlog de Implementação do MVP (Passo a Passo)

### Sprint 1: Fundação do Ambiente & Observabilidade Básica
- [ ] Criar o `docker-compose.yml` contendo:
  - `togglemaster-frontend` (Porta 3000)
  - `togglemaster-backend` (Porta 8000)
  - `prometheus` (Porta 9090)
  - `loki` (Porta 3100)
  - `otel-collector` (Portas 4317/4318)
  - `db-postgres` (Porta 5432 interna)
- [ ] Validar scraping do Prometheus nas métricas de CPU e memória dos containers locais.
- [ ] Conectar o Loki para coletar logs dos microsserviços de exemplo.
- [ ] Implementar visualização dos 4 cards de recursos do cluster e tabela de microsserviços no frontend.

### Sprint 2: Rastreamento (OpenTelemetry & Datadog)
- [ ] Instrumentar uma aplicação de exemplo com OpenTelemetry SDK enviando spans para o `otel-collector`.
- [ ] Criar endpoint no backend do ToggleMaster para consultar traces de requisições lentas.
- [ ] Adicionar adaptador simples para leitura da API do Datadog (`DD-API-KEY` e `DD-APPLICATION-KEY`).
- [ ] Exibir botão "Ver Trace" quando a latência de um microsserviço passar do limiar.

### Sprint 3: Hub de Notificações com n8n (Teams & Telegram)
- [ ] Subir container do `n8n` no Docker Compose (Porta 5678).
- [ ] Criar workflow de Webhook no n8n recebendo o payload padronizado do ToggleMaster.
- [ ] Configurar nó do Microsoft Teams (Incoming Webhook) com MessageCard estilizado.
- [ ] Configurar nó do Telegram Bot (sendMessage API) com formatação em Markdown.
- [ ] Testar disparo de notificação a partir de teste no ToggleMaster.

### Sprint 4: Helpdesk com GLPI (Ação Humana Obrigatória)
- [ ] Provisionar o GLPI via container ou conectar em instância de laboratório existente.
- [ ] Habilitar a API REST do GLPI (gerar `app_token` e `user_token`).
- [ ] Criar nó no workflow do n8n que monta o payload do ticket:
  - Título do chamado com severidade (`[P1] Falha de Schema - PostgreSQL`).
  - Descrição técnica contendo métrica violada e log de erro do Loki anexado.
- [ ] Garantir que o número do chamado retornado pelo GLPI seja incluído nas notificações do Teams e Telegram.

### Sprint 5: Self-Healing via GitHub Actions
- [ ] Configurar no ToggleMaster o Personal Access Token (PAT) do GitHub com permissão em `repo` / `actions`.
- [ ] Criar os arquivos de workflow no repositório de infraestrutura:
  - `.github/workflows/scale-service.yml`
  - `.github/workflows/restart-workload.yml`
  - `.github/workflows/recycle-pool.yml`
- [ ] Implementar a chamada HTTP `POST /repos/{owner}/{repo}/dispatches` via backend.
- [ ] Criar a tela de catálogo de problemas com simulador interativo no frontend.

### Sprint 6: Modo TV & Homologação da Demonstração
- [ ] Validar o botão **Modo TV (Tela Cheia)** com a barra superior recolhida e o Card de Alertas no topo.
- [ ] Roteiro de testes ponta a ponta para a apresentação:
  1. Sobrecarga simulada ➔ GitHub Actions cura ➔ Notifica Teams/Telegram.
  2. Falha de banco simulada ➔ Bloqueia auto-healing ➔ Cria Ticket no GLPI ➔ Notifica Teams/Telegram.

------------------------------------------------------------------------

## 7. Como Este MVP Escala para a Versão Final

Este MVP foi desenhado para **evoluir sem retrabalho** para a versão corporativa descrita no `TASK.md`:

1. **Do Docker Compose para Kubernetes (Helm):** O `docker-compose.yml` do MVP possui serviços desacoplados que mapeiam diretamente para Deployments e StatefulSets no K8s.
2. **Do n8n Local para Event-Driven Enterprise:** O n8n no MVP valida a lógica de roteamento de eventos; no futuro, pode coexistir ou alimentar tópicos Kafka / RabbitMQ se o volume de eventos exigir.
3. **Do GLPI para ServiceNow / Jira Service Management:** Como o n8n atua como intermediário, para trocar o GLPI por Jira ou ServiceNow na versão final, basta substituir o nó final do workflow no n8n, sem alterar uma única linha de código do ToggleMaster!
4. **Segurança de Acesso:** A autenticação e o RBAC simplificados do MVP já usam tokens JWT e hashing com Bcrypt/Argon2id, permitindo plugar MFA (TOTP) e mTLS quando for para produção aberta.

------------------------------------------------------------------------

## 8. Arquivo de Variáveis de Ambiente do MVP (`.env.example`)

``` dotenv
# ToggleMaster Core
APP_ENV=development
API_PORT=8000
FRONTEND_PORT=3000
DATABASE_URL=postgresql://togglemaster:togglemaster123@db:5432/togglemaster_mvp
JWT_SECRET_KEY=mvp-secret-key-change-in-production

# Fontes de Observabilidade
PROMETHEUS_URL=http://prometheus:9090
LOKI_URL=http://loki:3100
OTEL_COLLECTOR_URL=http://otel-collector:4318
DATADOG_API_KEY=
DATADOG_APP_KEY=
DATADOG_SITE=datadoghq.com

# Orquestração de Alertas (n8n)
N8N_WEBHOOK_URL=http://n8n:5678/webhook/togglemaster-alerts

# Helpdesk (GLPI)
GLPI_API_URL=http://glpi/apirest.php
GLPI_APP_TOKEN=
GLPI_USER_TOKEN=

# Self-Healing (GitHub Actions)
GITHUB_REPO_OWNER=seu-usuario-ou-org
GITHUB_REPO_NAME=infra-selfhealing
GITHUB_PAT_TOKEN=ghp_seuTokenComPermissaoDeWorkflow
```

------------------------------------------------------------------------

**Conclusão da Arquitetura MVP:**
Com esta especificação, o projeto resolve 100% da proposta do Tech Challenge com clareza conceitual máxima, separação nítida de papéis (coleta, decisão, orquestração, helpdesk, auto-cura e comunicação) e implementação viável para o prazo acadêmico.
