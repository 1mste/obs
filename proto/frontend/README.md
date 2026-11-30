# Frontend — vouchers_app

SPA em React (Vite) + TypeScript + shadcn/ui. Componentes em `src/components/ui/` foram gerados
via CLI oficial do shadcn (`npx shadcn@latest add <componente>`) — não edite-os à mão nem
instale outra biblioteca de componentes.

## Setup

```bash
npm install
npm run dev     # http://localhost:5173
```

O dev server faz proxy de `/api` para o backend (`VITE_API_PROXY_TARGET`, default
`http://localhost:8000`) — ver `vite.config.ts`.

## Scripts

| Comando           | Ação                      |
| ----------------- | ------------------------- |
| `npm run dev`     | dev server (Vite)         |
| `npm run build`   | typecheck (`tsc -b`) + build |
| `npm run lint`    | oxlint                    |
| `npm run preview` | serve o build localmente  |

## Estrutura

```
src/
├── main.tsx / App.tsx / routes.tsx   # rotas: /, /voucher/cadastrar, /voucher/consultar, /admin, /admin/dashboard
├── api/          # clientes HTTP por recurso (auth, employees, visitors, vouchers, admin)
├── components/
│   ├── ui/       # shadcn/ui (gerados pelo CLI)
│   └── admin/    # painéis CRUD do dashboard (Employee, Visitor, Voucher, Claim, Log)
├── pages/
│   ├── Home.tsx
│   ├── voucher/Cadastrar.tsx   # duas etapas: confirmação de credencial + cadastro em lote
│   ├── voucher/Consultar.tsx   # público — slots com blur + botão "Usar"
│   └── admin/{Login,Dashboard}.tsx
├── hooks/  types/  lib/  config.ts
```

`config.ts` lê `VITE_MAX_VISITORS_PER_REGISTRATION` e `VITE_MAX_DAYS_N2` (defaults 10 e 5)
para limitar a UI do formulário; o backend continua sendo a autoridade final.
