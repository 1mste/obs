# ToggleMaster MVP — Protótipo Demonstrador

Este diretório contém a demonstração visual e interativa completa do **ToggleMaster MVP** descrita em `MVP.md`.

## 📁 Estrutura de Arquivos

```text
proto-mvp/
├── index.html          # Interface visual completa (1:1 com design system, Dashboard, Modo TV, Traces, n8n, Self-Healing)
├── server.py           # Servidor local leve em Python (sem dependências externas)
├── README.md           # Guia de execução
└── data/
    ├── users.csv           # Usuários para autenticação
    ├── integrations.csv    # Conectores (Prometheus, Loki, OTel, Datadog, n8n, GLPI, GitHub Actions, Teams, Telegram)
    ├── incidents.csv       # Histórico de incidentes (Self-Healing vs GLPI)
    └── notifications.csv   # Histórico de disparos no Teams e Telegram
```

---

## 🚀 Como Executar

Você pode executar de duas formas:

### Opção 1: Direto no Navegador (Sem servidor)
1. Dê um duplo clique no arquivo [`index.html`](index.html).
2. O protótipo carrega instantaneamente com fallback local (`localStorage`), simulando telemetria em tempo real, modo TV e disparos de incidentes.

### Opção 2: Com o Servidor Python Local (Porta 8080)
1. Abra um terminal nesta pasta e execute:
   ```powershell
   python server.py
   ```
2. Abra no navegador: [http://localhost:8080](http://localhost:8080)

---

## 🎯 O que esta Demonstração Comprova

1. **Dashboard & Modo TV**:
   - Centralização da saúde do cluster (CPU, Memória, Vazão RPS, Pods).
   - Tabela de microsserviços e visualizador de **Trace Distribuído (OpenTelemetry / Datadog)** em cascata.
   - Terminal de **Logs em tempo real** (fundo roxo escuro `#1c1032`, sem título no cabeçalho).
   - Botão **Modo TV (NOC)** que recolhe a barra superior e sidebar, exibindo banner dedicado com relógio e ticker de incidentes.

2. **Orquestração Inteligente (n8n)**:
   - Demonstração do nó de decisão central do n8n que recebe o alerta.
   - Omnichannel Feed simultâneo: **Microsoft Teams** e **Telegram** recebem 100% dos eventos.

3. **Matriz de Decisão: Self-Healing vs GLPI**:
   - Botão **"Simular Incidente"**: permite disparar picos de tráfego, memory leaks ou falhas de disco/SQL.
   - Problemas transitórios são resolvidos por **GitHub Actions** (`scale-service.yml`, `restart-workload.yml`).
   - Problemas graves geram automaticamente tickets com ID no **GLPI**.
