# Documentação Técnica: Fluxo de Dados, Origem das Métricas, Integrações e Exemplos de Payloads

Este documento detalha **de onde o Dashboard ToggleMaster recebe cada informação exibida na tela** (Cluster EKS, Prometheus, OpenTelemetry Collector e GitHub) e **o que ele envia para cada integração configurada** (GitHub Privado/Público, Webhook n8n, GLPI Helpdesk, Microsoft Teams e Telegram), incluindo exemplos reais de **Requests HTTP** e **Payloads JSON**.

---

## 1. Visão Geral da Arquitetura de Dados

```mermaid
flowchart LR
    subgraph EKS["Cluster AWS EKS / Kubernetes"]
        MS["Microsserviços\n(Go 1.25 & Python 3.11)"]
        OTEL["OTel Collector\n(namespace: observability\nPortas 4317 / 4318)"]
        PROM["Prometheus & Metrics Server\n(Métricas de Nós e Pods)"]
        MS -->|OTLP HTTP/gRPC| OTEL
        MS -->|Scrape /metrics| PROM
    end

    subgraph GH["GitHub (Código & GitOps)"]
        REPO["Repositório Público (HTTPS)\nou Privado (Git x-access-token)"]
        GHA["GitHub Actions\n(Self-Healing Workflows)"]
    end

    subgraph DASH["ToggleMaster Dashboard (Porta 3000)"]
        API["Middleware K8s / Backend API\n(/api/cluster/* & /api/repository/*)"]
        UI["Interface React\n(Home, Categorias, Análises, Integrações)"]
        API --> UI
    end

    subgraph EXT["Integrações Externas & Orquestração"]
        N8N["Webhook n8n\n(Orquestrador)"]
        GLPI["GLPI Helpdesk\n(/apirest.php)"]
        TEAMS["Microsoft Teams\n(Incoming Webhook)"]
        TG["Telegram Bot API\n(sendMessage)"]
        DD["Datadog for Education\n(Plug & Play via OTel)"]
    end

    OTEL -->|kubectl logs / OTLP| API
    PROM -->|kubectl top / PromQL| API
    REPO -->|Descoberta de Serviços| API
    OTEL -.->|DD_API_KEY Exporter| DD

    UI -->|POST Pacote de Decisão| N8N
    N8N -->|Dispara Auto-Cura| GHA
    N8N -->|Abre Chamado| GLPI
    N8N -->|Alerta Canal| TEAMS
    N8N -->|Alerta Grupo/Canal| TG
```

---

## 2. De Onde Vêm as Informações Exibidas no Dashboard (Entradas)

Abaixo está o mapeamento exato de cada card do Dashboard e a respectiva fonte de coleta (via `kubectl`/Kubernetes API ou **Prometheus**).

### 2.1. Card: Saúde do Cluster, CPU do Cluster e Memória RAM do Cluster (Carrossel Home)

| Dado Exibido no Card | Fonte no Kubernetes (`kubectl`) | Fonte Equivalente no Prometheus (PromQL) | Endpoint Interno do Dashboard |
| :--- | :--- | :--- | :--- |
| **Nome do Cluster EKS** | `kubectl config current-context` | Label `cluster` do job Prometheus | `GET /api/cluster/info` |
| **Saúde do Cluster (`X / Y Pods`)** | `kubectl get pods -A -o json` (filtra `status.phase == "Running"`) | `count(kube_pod_status_phase{phase="Running"}) / count(kube_pod_info)` | `GET /api/cluster/pods` |
| **CPU do Cluster (`%`)** | `kubectl top nodes --no-headers` (via **Metrics Server**) | `100 - (avg(rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)` | `GET /api/cluster/metrics` |
| **Memória RAM do Cluster (`%`)** | `kubectl top nodes --no-headers` (via **Metrics Server**) | `(1 - (sum(node_memory_MemAvailable_bytes) / sum(node_memory_MemTotal_bytes))) * 100` | `GET /api/cluster/metrics` |

#### Exemplo de Request e Response (`GET /api/cluster/metrics`):
```http
GET http://localhost:3000/api/cluster/metrics HTTP/1.1
Accept: application/json
```

**Response JSON recebido pelo Dashboard:**
```json
{
  "available": true,
  "cpuUsage": 34,
  "ramUsage": 58,
  "nodeCount": 2
}
```

---

### 2.2. Mapeamento de Consumo de CPU por Serviço (Ícone de Mapa no menu "Análises")

Quando você clica no **ícone de Mapa** no canto esquerdo de uma linha no menu **"Análises"**, o painel exibe o consumo individual de CPU e Memória RAM de cada microsserviço para rastrear qual aplicação está consumindo mais recursos.

- **De onde vem no Kubernetes (Metrics Server):**
  ```bash
  kubectl top pods -A --containers
  ```
- **De onde vem no Prometheus (PromQL por Microsserviço):**
  - **CPU (% por serviço):**
    ```promql
    sum by (app) (rate(container_cpu_usage_seconds_total{container!=""}[2m])) 
    / sum by (app) (kube_pod_container_resource_limits{resource="cpu"}) * 100
    ```
  - **Memória RAM (% por serviço):**
    ```promql
    sum by (app) (container_memory_working_set_bytes{container!=""}) 
    / sum by (app) (kube_pod_container_resource_limits{resource="memory"}) * 100
    ```
  - **Latência p95 (`ms` exibida no card de Microsserviços):**
    ```promql
    histogram_quantile(0.95, sum(rate(http_server_duration_milliseconds_bucket[5m])) by (le, service_name))
    ```

#### Exemplo do Objeto de Rastreio (`cpuBreakdown`) usado pelo Mapa de Análises:
```json
[
  {
    "name": "evaluation-service",
    "port": 8004,
    "lang": "Go 1.25",
    "cpuPct": 89,
    "ramPct": 78,
    "isHighConsumer": true
  },
  {
    "name": "targeting-service",
    "port": 8003,
    "lang": "Python 3.11",
    "cpuPct": 26,
    "ramPct": 44,
    "isHighConsumer": false
  },
  {
    "name": "flag-service",
    "port": 8002,
    "lang": "Python 3.11",
    "cpuPct": 21,
    "ramPct": 39,
    "isHighConsumer": false
  }
]
```

---

### 2.3. Card: LOGs OTLP (OpenTelemetry Collector no EKS)

Os microsserviços enviam telemetria no padrão **W3C Trace Context / OTLP** para o serviço `otel-collector` instalado no namespace `observability` (porta `4318` HTTP ou `4317` gRPC).

- **Variáveis de ambiente configuradas nos microsserviços Kubernetes:**
  ```env
  OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector.observability.svc.cluster.local:4318
  OTEL_SERVICE_NAME=evaluation-service
  OTEL_TRACES_EXPORTER=otlp
  OTEL_METRICS_EXPORTER=otlp
  OTEL_LOGS_EXPORTER=otlp
  ```

#### Exemplo de Payload OTLP que o Microsserviço envia ao `otel-collector` (`POST /v1/logs`):
```http
POST http://otel-collector.observability.svc.cluster.local:4318/v1/logs HTTP/1.1
Content-Type: application/json
```
```json
{
  "resourceLogs": [
    {
      "resource": {
        "attributes": [
          { "key": "service.name", "value": { "stringValue": "evaluation-service" } },
          { "key": "service.version", "value": { "stringValue": "1.0.0" } },
          { "key": "k8s.namespace.name", "value": { "stringValue": "default" } }
        ]
      },
      "scopeLogs": [
        {
          "logRecords": [
            {
              "timeUnixNano": "1764072000000000000",
              "severityText": "ERROR",
              "body": {
                "stringValue": "RedisConnectionPoolExhausted: timeout waiting for connection from pool (max=50)"
              },
              "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
              "spanId": "00f067aa0ba902b7"
            }
          ]
        }
      ]
    }
  ]
}
```

---

## 3. O Que o Dashboard Envia e Recebe nas 4 Conexões de Integrações

No menu **"Conexões de Integrações"**, cada cadastro realiza chamadas específicas para validar, ler ou despachar eventos.

---

### 3.1. Integração 1: Configuração de Repositório (GitHub Público vs. Privado)

O Dashboard nunca assume nomes fixos de microsserviços; ele descobre a lista lendo a estrutura do repositório configurado (`Dockerfile`, `go.mod`, `requirements.txt`, `docker-compose.yml` e pasta `gitops/`).

#### A) Modo Público (Acesso HTTPS)
- Consulta a API HTTPS do GitHub:
  - `GET https://api.github.com/repos/{usuario}/{repositorio}/contents`
  - `GET https://raw.githubusercontent.com/{usuario}/{repositorio}/main/docker-compose.yml`

#### B) Modo Privado (Token + Comando GIT)
- Quando selecionado **Privado**, o Dashboard envia o token ao backend, que executa o comando `git` autenticando via `x-access-token`:
  ```bash
  git clone --depth 1 https://x-access-token:SEU_TOKEN@github.com/usuario/repositorio.git /tmp/togglemaster-git-cache/repo
  ```

#### Exemplo de Request enviado pelo Frontend ao Backend (`POST /api/repository/scan`):
```http
POST http://localhost:3000/api/repository/scan HTTP/1.1
Content-Type: application/json
```
```json
{
  "repoPath": "https://github.com/1mste/tech-challenge",
  "repoUrl": "https://github.com/1mste/tech-challenge",
  "visibility": "private",
  "token": "ghp_ExemploDePersonalAccessTokenDoGitHub123456"
}
```

#### Exemplo de Response JSON retornado com os Microsserviços Descobertos:
```json
{
  "success": true,
  "source": "Git CLI Privado (https://x-access-token:****@github.com/1mste/tech-challenge.git)",
  "gitCommandInfo": "https://x-access-token:****@github.com/1mste/tech-challenge.git",
  "count": 5,
  "services": [
    {
      "name": "auth-service",
      "port": 8001,
      "lang": "Go 1.25",
      "storage": "PostgreSQL (auth_db)",
      "gitopsPath": "gitops/auth-service/auth-deployment.yaml"
    },
    {
      "name": "flag-service",
      "port": 8002,
      "lang": "Python 3.11",
      "storage": "PostgreSQL (flags_db)",
      "gitopsPath": "gitops/flag-service/flag-deployment.yaml"
    },
    {
      "name": "targeting-service",
      "port": 8003,
      "lang": "Python 3.11",
      "storage": "PostgreSQL (targeting_db)",
      "gitopsPath": "gitops/targeting-service/targeting-deployment.yaml"
    },
    {
      "name": "evaluation-service",
      "port": 8004,
      "lang": "Go 1.25",
      "storage": "Redis :6379 + AWS SQS",
      "gitopsPath": "gitops/evaluation-service/evaluation-hpa.yaml"
    },
    {
      "name": "analytics-service",
      "port": 8005,
      "lang": "Python 3.11",
      "storage": "AWS SQS + DynamoDB",
      "gitopsPath": "gitops/analytics-service/analytics-keda-auth.yaml"
    }
  ]
}
```

---

### 3.2. Integração 2: Configuração do Webhook (n8n Orquestrador)

Sempre que um incidente é detectado (por exemplo, aumento de CPU ou erro crítico reportado via OTel/Prometheus), o Dashboard analisa se existe uma **Categoria de Incidente** correspondente e envia um `POST` para a **URL do Webhook n8n** configurada.

#### Exemplo de Request HTTP enviado ao Webhook do n8n:
```http
POST http://localhost:5678/webhook/togglemaster-alerts HTTP/1.1
Content-Type: application/json
Authorization: Bearer SEU_SECRET_TOKEN_N8N
X-ToggleMaster-Event: incident.detected
```

#### Exemplo de Payload JSON enviado ao n8n:
```json
{
  "event_id": "mov-1764072100452",
  "timestamp": "2026-11-25T09:00:00-03:00",
  "movement_type": "Incidente",
  "cluster": {
    "name": "togglemaster-dev-eks",
    "region": "us-east-1",
    "environment": "cloud",
    "metrics": {
      "cluster_cpu_pct": 84,
      "cluster_ram_pct": 68,
      "running_pods": 5,
      "total_pods": 5
    }
  },
  "incident": {
    "culprit_service": "evaluation-service",
    "service_port": 8004,
    "signature": "HighTrafficRate_RPS_200",
    "description": "Aumento de uso de CPU do (togglemaster-dev-eks) — Pico detectado em evaluation-service [HighTrafficRate_RPS_200]",
    "cpu_breakdown_map": [
      { "name": "evaluation-service", "port": 8004, "cpuPct": 89, "ramPct": 78, "isHighConsumer": true },
      { "name": "targeting-service", "port": 8003, "cpuPct": 26, "ramPct": 44, "isHighConsumer": false },
      { "name": "flag-service", "port": 8002, "cpuPct": 21, "ramPct": 39, "isHighConsumer": false },
      { "name": "auth-service", "port": 8001, "cpuPct": 17, "ramPct": 35, "isHighConsumer": false },
      { "name": "analytics-service", "port": 8005, "cpuPct": 14, "ramPct": 32, "isHighConsumer": false }
    ]
  },
  "decision": {
    "is_known_category": true,
    "category_matched": "Regra de Estabilidade [evaluation-service] (Porta :8004)",
    "recurrence_rule": ">= 2x em dias seguidos (Ontem e Hoje)",
    "self_healing": {
      "enabled": true,
      "workflow": "scale-service.yml",
      "gitops_manifest": "gitops/evaluation-service/evaluation-hpa.yaml",
      "repository": "https://github.com/1mste/tech-challenge"
    },
    "glpi_ticket": {
      "create_ticket": true,
      "priority": "High"
    },
    "messaging_targets": {
      "teams": {
        "enabled": true,
        "integration_name": "NOC Teams ToggleMaster",
        "channel": "#noc-togglemaster"
      },
      "telegram": {
        "enabled": true,
        "integration_name": "Bot Telegram Alertas SRE",
        "chat_id": "-1001234567890"
      }
    }
  }
}
```

#### Como o n8n aciona o Self-Healing no GitHub Actions a partir desse Payload:
O nó HTTP Request do n8n faz uma chamada para a API do GitHub disparando o workflow de auto-cura:
```http
POST https://api.github.com/repos/1mste/tech-challenge/actions/workflows/scale-service.yml/dispatches HTTP/1.1
Accept: application/vnd.github+json
Authorization: Bearer ghp_SEU_TOKEN_GITHUB
```
```json
{
  "ref": "main",
  "inputs": {
    "service": "evaluation-service",
    "manifest_path": "gitops/evaluation-service/evaluation-hpa.yaml",
    "min_replicas": "4",
    "max_replicas": "10",
    "reason": "Auto-Cura acionada via ToggleMaster + n8n devido a HighTrafficRate_RPS_200 (CPU 89%)"
  }
}
```

---

### 3.3. Integração 3: Configurações de Helpdesk (GLPI)

Quando o incidente é **inédito (sem categoria cadastrada)** ou quando a categoria possui `Abrir Chamado no GLPI = SIM`, a integração utiliza os dados cadastrados no card do GLPI (**URL**, **API `/apirest.php`**, **Usuário `togglemaster-bot`**, **App Token** e **User Token**).

#### Passo 1: Iniciar Sessão no GLPI (`GET /apirest.php/initSession`)
```http
GET https://glpi.empresa.com/apirest.php/initSession HTTP/1.1
Content-Type: application/json
App-Token: SEU_GLPI_APP_TOKEN
Authorization: user_token SEU_GLPI_USER_TOKEN
```
**Response do GLPI:**
```json
{
  "session_token": "83af7e620c14b9a81234567890abcdef"
}
```

#### Passo 2: Criar o Chamado (`POST /apirest.php/Ticket`)
```http
POST https://glpi.empresa.com/apirest.php/Ticket HTTP/1.1
Content-Type: application/json
App-Token: SEU_GLPI_APP_TOKEN
Session-Token: 83af7e620c14b9a81234567890abcdef
```
```json
{
  "input": {
    "name": "[ToggleMaster EKS] Incidente de CPU / Anomalia em evaluation-service (:8004)",
    "content": "<h3>Incidente Detectado via OpenTelemetry</h3><p><b>Cluster:</b> togglemaster-dev-eks (us-east-1)</p><p><b>Serviço com Maior Consumo:</b> evaluation-service (CPU: 89% | RAM: 78%)</p><p><b>Assinatura Técnica:</b> RedisConnectionPoolExhausted</p><p><b>Usuário de Integração:</b> togglemaster-bot</p>",
    "type": 1,
    "urgency": 4,
    "impact": 4,
    "priority": 4,
    "status": 1
  }
}
```

---

### 3.4. Integração 4.A: Mensageria — Microsoft Teams

Utiliza a **URL do Webhook** cadastrada no sub-card do **Microsoft Teams** para enviar um cartão formatado ao canal configurado (ex: `#noc-togglemaster` da equipe `Engenharia SRE / NOC`).

#### Exemplo de Request e Payload enviado ao Webhook do Microsoft Teams:
```http
POST https://outlook.office.com/webhook/xxxx-xxxx/IncomingWebhook/yyyy-yyyy/zzzz HTTP/1.1
Content-Type: application/json
```
```json
{
  "@type": "MessageCard",
  "@context": "http://schema.org/extensions",
  "themeColor": "6D4A9E",
  "summary": "Alerta ToggleMaster: Incidente em evaluation-service",
  "sections": [
    {
      "activityTitle": "🚨 **[NOC ToggleMaster]** Alerta de Consumo de CPU / Incidente",
      "activitySubtitle": "Equipe: Engenharia SRE / NOC | Canal: #noc-togglemaster",
      "facts": [
        { "name": "Data e Hora:", "value": "25/11/2026 09:00h" },
        { "name": "Tipo:", "value": "Incidente" },
        { "name": "Cluster:", "value": "togglemaster-dev-eks (us-east-1)" },
        { "name": "Serviço Ofensor:", "value": "evaluation-service (:8004) — CPU em 89%" },
        { "name": "Assinatura OTel:", "value": "HighTrafficRate_RPS_200" },
        { "name": "Ação Automática:", "value": "Enviado ao Webhook n8n • Self-Healing scale-service.yml acionado" }
      ],
      "markdown": true
    }
  ]
}
```

---

### 3.5. Integração 4.B: Mensageria — Telegram

Utiliza o **Bot Token** e o **Chat ID** (Grupo, Canal ou Chat individual) cadastrados no sub-card do **Telegram**.

#### Exemplo de Request e Payload enviado à API do Telegram:
```http
POST https://api.telegram.org/bot123456789:ABCdefGHIjklMNOpqrsTUVwxyz/sendMessage HTTP/1.1
Content-Type: application/json
```
```json
{
  "chat_id": "-1001234567890",
  "parse_mode": "Markdown",
  "text": "🚨 *ToggleMaster Observability — Alerta de Incidente*\n\n*Data/Hora:* `25/11/2026 09:00h`\n*Tipo:* `Incidente`\n*Destino:* `Grupo` (`-1001234567890`)\n*Cluster:* `togglemaster-dev-eks`\n*Descrição:* Aumento de uso de CPU do cluster — Pico no `evaluation-service (:8004)` com *89% de CPU*\n*Ação Automática:* Enviado ao Webhook n8n + Ticket GLPI"
}
```

---

## 4. Resumo do Histórico de Movimentos (Menu "Análises")

Cada movimento que ocorre no sistema gera um registro padronizado no menu **"Análises"**, contendo:

1. **Ícone de Mapa (Canto Esquerdo da Linha):** Expande a fotografia exata do consumo de CPU e Memória RAM de todos os microsserviços do cluster naquele instante, destacando com a badge **`Maior Consumo`** a aplicação responsável pelo pico.
2. **Data e Hora:** Carimbo de tempo do evento (`DD/MM/AAAA HH:mmh`).
3. **Tipo:**
   - `"Incidente"`: Eventos de anomalia de CPU, latência ou erro detectados via OpenTelemetry/Prometheus e despachados ao n8n.
   - `"Cadastro"`: Eventos de configuração ou alteração de dados das integrações (GitHub, n8n, GLPI, Teams, Telegram) e regras de categorias.
4. **Descrição:** Detalhamento claro do movimento (ex: `Aumento de uso de CPU do (togglemaster-dev-eks)` ou `Alterado dados da Integração (GLPI Helpdesk)`).
5. **Ação Automática & Ação Manual:**
   - **Ação Automática:** Registra o despacho automático feito pela plataforma (ex: `Enviado ao (Webhook n8n) - Abertura de Ticket (GLPI Helpdesk / Microsoft Teams / Telegram)` ou `Informativo.`).
   - **Ação Manual:** Permite ao analista/SRE registrar diretamente na linha a intervenção humana executada (ex: `"Foi reiniciar o serviço que estava com alto consumo."`).
