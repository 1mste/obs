# Instruções e Regras de Negócio para Agentes de IA (ToggleMaster Observability & Self-Healing)

> **ATENÇÃO, AGENTE DE IA:** Leia este documento integralmente antes de modificar qualquer arquivo do projeto. Todas as regras abaixo são requisitos estritos de negócio e experiência do usuário definidos para a plataforma **ToggleMaster**.

---

## 1. Visão Geral da Aplicação
O **ToggleMaster Observability & Self-Healing** é uma plataforma agnóstica de observabilidade, correlação de eventos e auto-cura (Self-Healing GitOps) baseada em **OpenTelemetry (OTLP)**, **Kubernetes (`kubectl`)**, **n8n (Orquestrador)**, **GLPI Helpdesk (Tickets)** e **Microsoft Teams / Telegram (Alertas Omnichannel)**.

### Estrutura Principal de Arquivos
- `proto/frontend/src/App.tsx`: Aplicação principal React + TypeScript + Tailwind + shadcn/ui (porta `3000`).
- `proto/frontend/k8sPlugin.ts`: Middleware Vite/Node.js que executa os endpoints `/api/cluster/info`, `/api/cluster/pods`, `/api/cluster/metrics`, `/api/cluster/logs`, `/api/repository/scan` e `/api/integrations/test`.
- `proto/server.py`: Servidor Python espelho dos endpoints de API.
- `DOCUMENTACAO_FLUXO_DADOS_E_PAYLOADS.md`: Especificação técnica dos comandos `kubectl`, endpoints e payloads JSON enviados ao n8n, GLPI, Teams e Telegram.

---

## 2. Regra Crítica #1: Zero Dados Fixos e Agnóstica para Qualquer Ambiente
1. **Nenhum Campo Pré-Preenchido Automaticamente:**
   - Todos os campos de conexão de ambiente, login, URLs de repositório, tokens, clusters, regiões, canais e formulários devem iniciar **vazios (`useState('')`)**.
   - Nunca defina URLs de repositórios fixas (como `https://github.com/1mste/tech-challenge`), nomes de clusters fixos ou canais fixos como valor inicial ou fallback oculto.
2. **Conexão de Ambiente 100% Personalizável:**
   - O usuário pode conectar a qualquer ambiente **Local / On-Premises** (informando livremente `Contexto Local` e `Endpoint OTel`) ou **Nuvem / Cloud** (informando livremente `Provedor Cloud` — AWS, Azure, GCP, etc. —, `Região`, `Cluster / Contexto Kubernetes`, `Credencial / Role / Access Key`, `Secret Key / Token`, `Endpoint OTel no Cluster` e `Repositório GitOps`).
   - O **Exportador Externo** (ex.: Datadog, Grafana Cloud, New Relic) inicia **Desativado (`false`)** por padrão e, quando ativado, permite digitar livremente o `Domínio / Endpoint` e a `Chave da API`.
3. **Sem Auto-Conexão antes da Configuração:**
   - O frontend **não** deve consultar o `kubectl` antes de o usuário preencher os dados do ambiente e clicar em **"Conectar ao Ambiente"**.
   - As chamadas `/api/cluster/*` devem sempre receber o parâmetro `?cluster=<cluster_configurado>&repoConnected=<true|false>`.

---

## 3. Regra Crítica #2: Descoberta de Microsserviços e Auto-Cura Somente Após Conectar ao Repositório
1. **Lista de Microsserviços Inicia Vazia (`[]`):**
   - Enquanto o usuário não conectar a integração **Repositório GitHub** na sessão atual (`ghConnected === false`), a aplicação **não conhece nenhum microsserviço** (`servicesList = []` e `cachedDiscoveredServices = []`).
   - Em **Categorias de Incidente**, os campos `<select>` de **Microsserviço** e **Ação de Auto-Cura** devem permanecer desabilitados até que o repositório seja conectado e escaneado.
2. **Geração Dinâmica pela Linguagem e Configuração do Repositório:**
   - Somente **após** escanear o repositório (`/api/repository/scan`), a aplicação analisa os arquivos reais de cada microsserviço (`Dockerfile`, `go.mod`, `requirements.txt`, `pyproject.toml`, `package.json`, `pom.xml`, `Cargo.toml`, `docker-compose.yml` e pasta `gitops/`) para identificar:
     - **Nome e Porta** do serviço
     - **Linguagem / Runtime** (`Go`, `Python`, `Node.js`, `Java`, `Rust`, `.NET`, etc.)
     - **Banco / Camada de Dados (`storage`)** (`PostgreSQL`, `Redis`, `AWS SQS`, `DynamoDB`, etc.)
     - **Caminho dos Manifestos GitOps (`gitopsPath`)**
   - Com base nessa leitura, o seletor **Ação de Auto-Cura** gera dinamicamente as opções compatíveis com a linguagem e infraestrutura de cada serviço descoberto (ex.: `scale-service.yml`, `restart-workload.yml`, `recycle-db-pool.yml` para bancos SQL, `flush-redis-pool.yml` para Redis, `scale-sqs-workers.yml` para filas SQS, `tune-go-runtime.yml` para Go, `reload-python-workers.yml` para Python).

---

## 4. Regras de Conexões de Integrações (Modal Único e Carrossel)
1. **Modal Único (`Configuração de Integração`):**
   - Na aba **Conexões de Integrações**, não exiba vários formulários abertos ao mesmo tempo.
   - Utilize o modal único **`Configuração de Integração`** com um **carrossel de ícones** (`GitHub`, `Webhook n8n`, `GLPI Helpdesk`, `MS Teams`, `Telegram`).
   - O carrossel deve ter **apenas um par de setas** (esquerda/direita) e **não** deve exibir subtítulos/descrições abaixo do nome de cada integração.
2. **Regras Específicas do GitHub no Modal:**
   - **Visibilidade do Repositório:** opções nomeadas exatamente **`Público`** e **`Privado`**.
   - **URL do Repositório GitHub:** inicia vazia, com ícone **`?`** exibindo `Exemplo: https://github.com/SeuUsuario/SeuRepositorio`.
   - **Token do Repositório:** exibido quando `Privado` está selecionado, acompanhado do bloco informativo:
     ```text
     Comando GIT utilizado para baixar informações dos serviços:
     git clone --depth 1 https://x-access-token:SEU_TOKEN@github.com/SeuUsuario/SeuRepositorio.git
     ```
3. **Campo de Seleção de Eventos (`EventSelectionField`):**
   - Nas integrações **Webhook n8n**, **MS Teams** e **Telegram**, o campo de eventos enviados deve ser um **campo de seleção** com as 4 opções:
     - `Incidente Inédito`
     - `Self-Healing GitOps`
     - `Abertura de Ticket GLPI`
     - `Alertas Omnichannel`
4. **Comportamento do Status `Conectado` e Cards Conectados:**
   - O badge **`Conectado`** só pode aparecer **depois** que toda a leitura do repositório e o cruzamento com o cluster terminarem (`await fetchClusterData(true)`). Enquanto estiver em andamento, deve exibir estado de carregamento (`"Lendo repositório..."` / `"Testando..."`).
   - Após cadastrado, o modal fecha e a página exibe o **Card Conectado** (fundo branco `bg-white border-zinc-200`, ícone de lápis no canto superior direito para editar, checklist verde `✓` e botão `Testar conexão` / `Testar envio`).

---

## 5. Regras de Negócio: Incidentes, Auto-Cura (n8n) e Chamados (GLPI)
1. **Alertas Omnichannel (100%):**
   - Todo incidente detectado envia notificação para os canais configurados de **Microsoft Teams** e **Telegram**.
2. **Incidente Inédito (Sem Categoria Cadastrada):**
   - Quando chega uma assinatura de erro não mapeada na base de categorias:
     - Abre **obrigatoriamente** um chamado no **GLPI Helpdesk**.
     - Exibe um banner de alerta no **Dashboard** permitindo clicar em **"Cadastrar Tratativa Automática"** para abrir a aba **Categorias de Incidente** com o serviço e a assinatura preenchidos.
3. **Incidente Recorrente (Enquadrado em Categoria Cadastrada):**
   - Quando o erro corresponde a uma Categoria cadastrada:
     - O motor envia o pacote JSON ao **Webhook n8n** para acionar a **Ação de Auto-Cura (GitOps)** definida na categoria.
     - Só abre chamado no GLPI se a categoria tiver **`Abrir Chamado no GLPI = Sim`** (`createTicket = true`). Caso contrário, resolve via Auto-Cura + Alerta no Teams/Telegram sem gerar ticket desnecessário.

---

## 6. Regras da Aba "Análises" (Tipos, Status e Rastreio no Mapa)
1. **Classificação por `Tipo`:**
   - **`Incidente`**: anomalias de aplicação/recursos (ex.: pico de CPU em um microsserviço). *Importante: Auto-cura e abertura de chamado são a **ação automática** tomada diante de um incidente, e não um tipo de log separado.*
   - **`Cadastro`**: inclusão, alteração ou exclusão de integrações e categorias de incidente.
   - **`Telemetria`**: avisos de saúde da infraestrutura de observabilidade. **Regra crítica:** se o **Metrics Server** ou o **OpenTelemetry Collector** parar de responder, isso **NÃO** deve ser considerado `Incidente` de aplicação, e sim classificado como tipo **`Telemetria`** com **`Status: Erro de Telemetria`**.
   - **`Teste`**: acionamento manual dos botões `Testar conexão` / `Testar envio` nas integrações.
2. **Coluna `Status` e `Ação Manual`:**
   - Toda linha exibe o `Status` atual do evento e permite ao operador registrar ou editar uma **Ação manual** (`+ Informar ação manual`).
3. **Rastreio Contextual ao Clicar no Ícone `Mapa`:**
   - Cada linha possui um botão com ícone de **`Mapa`** à esquerda. Ao clicar, abre um painel expandido adaptado ao **`Tipo`** da linha (pois nem todo evento está ligado a um microsserviço):
     - **`Cadastro` / `Teste`**: mostra o **usuário** que cadastrou/testou, o **status da integração**, o endpoint vinculado, os parâmetros configurados e a **Trilha de Execução**.
     - **`Telemetria`**: mostra o **componente de coleta** afetado (Metrics Server / OTel Collector), origem, endpoint OTLP, diagnóstico de telemetria e a **Trilha de Execução**.
     - **`Incidente`**: mostra o **Consumo por Microsserviço** (comparativo de CPU e RAM destacando o serviço ofensor) e a **Trilha de Execução**.

---

## 7. Padrão Visual e Regras de UX (Títulos e Tooltips `?`)
1. **Tema Visual:**
   - Tema claro (`bg-[#f3f4fb]`, cards `bg-white border-zinc-200`, cor de destaque roxa `#6d4a9e`).
2. **Títulos Objetivos + `?` (`HelpTooltip`):**
   - Todos os títulos de páginas, cards, seções e campos devem ser curtos e objetivos.
   - Explicações detalhadas ou exemplos de preenchimento devem ficar dentro do componente **`HelpTooltip` (`?`)** ao lado do título/rótulo.
3. **Regra de Exemplos em Campos:**
   - **Se o campo tiver `?` (`HelpTooltip`)**: **NÃO** coloque `placeholder` dentro do `<Input />` e **NÃO** coloque texto de exemplo abaixo do campo (o exemplo fica exclusivamente no pop-up do `?`).
   - **Se o campo NÃO tiver `?`**: não use `placeholder` fixo dentro do input; utilize apenas o componente `<FieldExample text="Ex: ..." />` em fonte pequena abaixo do campo quando necessário.
