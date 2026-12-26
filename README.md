# STE Escalas — Plataforma 5x2 (Projeto Sebrae)

Aplicação web multi-página em **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript 7** e **SQLite nativo (`node:sqlite` do Node 24)** para simulação de cobertura, comparação de jornadas (44h / 42h / 40h), montagem interativa de escalas 5x2 e gestão de equipes.

## Requisitos

- **Node.js 24.x** (necessário para `node:sqlite`)
- **npm 11.x**

## Como rodar localmente

```bash
npm install
cp .env.example .env.local # opcional
npm run db:seed
npm run dev
```

Acesse `http://localhost:3000`.

### Build de produção

```bash
npm run build
npm run start
```

### Conta de demonstração local

O banco SQLite (`data/ste.db`) é criado e populado automaticamente de forma idempotente na primeira execução:

- **E-mail:** `demo@steescalas.com.br`
- **Senha:** `SteDemo!2026`
- **Perfil:** Administrador local (`Mercado Modelo STE`), com 2 equipes, 5 colaboradores, 2 simulações, 2 escalas 5x2 e 2 leads de exemplo.

A conta e os dados demo são criados automaticamente apenas fora de produção. Em produção (`NODE_ENV=production`), a conta demo/admin e o botão rápido em `/login` ficam desabilitados por padrão — defina `STE_SEED_DEMO_USER=true` somente em implantações de demonstração descartáveis.

## Scripts disponíveis

- `npm run dev` — servidor de desenvolvimento Next.js
- `npm run build` — build de produção
- `npm run start` — servidor de produção
- `npm run typecheck` — verificação TypeScript (`tsc --noEmit`)
- `npm run db:seed` — inicializa o arquivo SQLite local
- `npm run test:unit` — testes unitários (`lib/simulator.ts`, `lib/schedule.ts`, `lib/taxation.ts` e `lib/seed.ts`)
- `npm run test:api` — testes de integração ponta a ponta da API REST em banco temporário
- `npm run test` — executa toda a suíte unitária e de integração

## Páginas da aplicação

| Rota | Função |
| --- | --- |
| `/` | Home executiva STE com visão geral das ferramentas e CTAs |
| `/simulador` | Simulador 44h / 42h / 40h com motor tributário 2026, mini-relatório por imposto/provisão, Hora Extra 50% vs contratação e exportação CSV |
| `/tributacao` | Comparador dos 4 regimes tributários (Simples I/II/III/V, Anexo IV, Lucro Presumido/Real e MEI), tabelas INSS/IRRF 2026 e regras CLT 5x2 |
| `/escalas` | Montador interativo 5x2 com sugestão automática, alertas de cobertura/folgas e exportação CSV/JSON |
| `/modelos` | Catálogo filtrável por segmento com carregamento direto no simulador ou escalas |
| `/planos` | Básico (`R$ 69,90/mês`) vs Pro (`R$ 149,90/mês`), toggle Mensal/Anual (-20%) e formulário de teste grátis |
| `/como-funciona` | Guia em 4 etapas e transparência das fórmulas didáticas |
| `/duvidas` | FAQ pesquisável e filtrável por categoria |
| `/login` / `/cadastro` | Autenticação com sessões em cookie `HttpOnly` |
| `/painel` | Área autenticada com visão geral, simulações, equipes/colaboradores, escalas e leads (admin) |

## Endpoints da API (`app/api/`)

- `GET /api/health` — saúde da aplicação e do SQLite
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST /api/simulations`, `GET/PATCH/DELETE /api/simulations/[id]`
- `GET/POST /api/teams`, `GET/PATCH/DELETE /api/teams/[id]`
- `GET/POST /api/employees`, `PATCH/DELETE /api/employees/[id]`
- `GET/POST /api/schedules`, `GET/PATCH/DELETE /api/schedules/[id]`
- `POST /api/schedules/generate` — gerador automático 5x2
- `GET /api/schedules/[id]/export?format=csv|json` — exportação protegida contra formula injection
- `GET /api/templates?segment=...&q=...` — catálogo de modelos por segmento
- `GET/POST /api/leads` — `POST` público, `GET` restrito a administradores

## Segurança e limitações didáticas

- Senhas com `crypto.scryptSync` + salt aleatório de 16 bytes e verificação em tempo constante (`timingSafeEqual`).
- Sessões opacas aleatórias armazenadas apenas como hash SHA-256 em `sessions`, enviadas via cookie `HttpOnly`, `SameSite=Lax`, `Path=/` (e `Secure` quando `STE_COOKIE_SECURE=true`).
- Isolamento estrito por `user_id` em todas as consultas privadas (prevenção de IDOR).
- Exportação CSV protege células iniciadas com `=`, `+`, `-`, `@`, `\t`, `\r`.
- Os divisores salariais (`220 / 210 / 200`) e o percentual de encargos são referências didáticas; a plataforma não substitui análise contábil ou jurídica.

## Notas para deploy no Heroku / produção

O disco local de dynos do Heroku é efêmero, então `data/ste.db` será reiniciado a cada deploy ou restart. Para produção persistente, recomenda-se migrar a camada `lib/db.ts` + `lib/repositories.ts` para **PostgreSQL** (`DATABASE_URL`) e configurar `STE_COOKIE_SECURE=true` atrás de HTTPS.
