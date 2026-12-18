# Segurança (pacote B) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Rotas da vez autenticadas por JWT, entrada validada, rate limit por IP, nginx endurecido.

**Architecture:** `autenticar(req, salaId)` verifica o Bearer com `TokenVerifier` e devolve `{identity, nome}`; as três rotas da vez usam isso. Rate limit via plugin por rota. Cliente guarda o token por sala.

**Tech Stack:** Fastify 5, livekit-server-sdk 2.18 (`TokenVerifier`), `@fastify/rate-limit`, Vitest, React.

**Spec:** `docs/superpowers/specs/2026-12-18-seguranca-design.md`

## Global Constraints
- Erros do servidor: `{ erro: 'nao-autenticado' }` (401), `{ erro: 'sala-errada' }` (403), `{ erro: 'dados-incompletos' }` (400), 429 do plugin.
- Apelido 1–24; identity `^[A-Za-z0-9_-]{1,64}$`; bodyLimit 4096.
- Limites/min/IP: `POST /rooms` 10, `/token` 30, `GET /rooms/:id` 60, `/floor/*` 120.
- Testes: `npm test` em `token-service/` e `web/`; `npm run lint` e `build` em `web/`.

## Review Focus
- Token expirado, assinado com outra chave e `alg:none` → 401.
- Corpo com `identity` de outra pessoa é ignorado (usa o do token).
- 11º `POST /rooms` do mesmo IP no minuto → 429; outro IP não é afetado.
- Apelido só com espaços ou com 25+ chars → 400 no `/token`.

### Task 1: Autenticação nas rotas da vez (servidor)
**Files:** Create `token-service/src/lib/autenticacao.ts`, `autenticacao.test.ts`; Modify `routes/vez.ts`, `routes/vez.test.ts`.
**Interfaces:** Produces `autenticar(authorization: string | undefined, salaId: string): Promise<{ ok: true; identity: string; nome: string } | { ok: false; status: 401 | 403; erro: 'nao-autenticado' | 'sala-errada' }>`.
- [ ] **Step 1: testes (falham)** — `autenticacao.test.ts` com tokens gerados por `AccessToken('test-key','test-secret')`: válido da sala → ok com `sub`/`name`; sem header, sem prefixo `Bearer`, lixo, assinado com outra chave, expirado (`ttl: -10`) → 401; token de outra sala → 403. `vez.test.ts`: as três rotas sem Authorization → 401; token de outra sala → 403; com token válido e corpo `{identity:'outro'}` o evento chega a `aplicar` com a identity do token (mock de `../floor/aplicar.js`); corpos incompletos antigos viram: `/answer` sem `aceita` → 400 (com token válido).
- [ ] **Step 2: `npx vitest run` — esperado FAIL.**
- [ ] **Step 3: implementar** `autenticar` (TokenVerifier(config.apiKey, config.apiSecret).verify; `sub` vira identity, `name ?? identity` vira nome, `video?.room === salaId`); em `vez.ts` autenticar antes de tudo e montar o evento com identity/nome do token; `answer` continua exigindo `aceita` booleano.
- [ ] **Step 4: `npx vitest run` — esperado PASS.**
- [ ] **Step 5: commit** `feat(token-service): rotas da vez autenticadas pelo JWT`.

### Task 2: Validação de entrada e rate limit (servidor)
**Files:** Modify `package.json` (dep `@fastify/rate-limit`), `app.ts`, `routes/salas.ts`, `routes/vez.ts`, `routes/salas.test.ts`; Create `app.limites.test.ts`.
- [ ] **Step 1: testes (falham)** — `/token`: apelido `'   '` → 400, 25 chars → 400, identity com espaço/`/` ou 65 chars → 400; apelido aparado vai pro token (`name`). Limites: 11º `POST /rooms` → 429 e nada além; `GET /rooms/x` 61º → 429; `/token` 31º → 429; `/floor/request` 121º → 429 (token válido); IP diferente (`remoteAddress` via inject) não é afetado; corpo > 4 KB → 413.
- [ ] **Step 2: `npx vitest run` — esperado FAIL.**
- [ ] **Step 3: implementar** — `npm i @fastify/rate-limit`; `Fastify({ logger: true, trustProxy: true, bodyLimit: 4096 })`; registrar o plugin com `global: false` e passar `config: { rateLimit: { max, timeWindow: '1 minute' } }` em cada rota conforme Global Constraints; validação em `/token`.
- [ ] **Step 4: `npx vitest run` e `npx tsc --noEmit` — esperado PASS.**
- [ ] **Step 5: commit** `feat(token-service): validação de entrada e rate limit`.

### Task 3: Limpeza do `serie.ts`
**Files:** Modify `token-service/src/serie.ts`; Create `serie.test.ts`.
**Interfaces:** Produces `tamanhoFilas(): number` (para teste).
- [ ] **Step 1: testes (falham)** — tarefas da mesma chave rodam em ordem mesmo se a anterior falha; depois de todas terminarem `tamanhoFilas()` volta a 0; chave com tarefa nova enfileirada durante a anterior não é removida cedo.
- [ ] **Step 2: FAIL. Step 3:** remover a chave quando a cauda registrada é a própria. **Step 4: PASS. Step 5: commit** `fix(token-service): serie.ts não vaza filas`.

### Task 4: Cliente envia o token nas rotas da vez
**Files:** Modify `web/src/lib/api.ts`, `api.test.ts`, `hooks/useVez.ts`, `useVez.test.ts`, `hooks/useTakeover.ts`, `useTakeover.test.ts`, `pages/Sala.test.tsx` se quebrar.
**Interfaces:** Produces `pedirVez(sala)`, `responderVez(sala, aceita)`, `liberarVez(sala)`; `pedirToken` guarda `{token}` por sala (`tokenDaSala(sala)` exportado só para teste); `useVez().pedir(): Promise<Decisao>` sem parâmetro.
- [ ] **Step 1: testes (falham)** — `pedirToken('s','id','Ana')` guarda o token; `pedirVez('s')` faz POST `/api/rooms/s/floor/request` com headers `content-type` e `authorization: Bearer <token>` e corpo `{}`; `responderVez('s', true)` corpo `{ aceita: true }`; sem token guardado não envia `authorization`; hooks chamam as funções sem identity/nome (ajustar asserts existentes).
- [ ] **Step 2: FAIL. Step 3:** implementar (Map módulo-nível; `post` aceita headers extras). **Step 4:** `npx vitest run`, `npm run lint`, `npm run build` — PASS. **Step 5: commit** `feat(web): rotas da vez enviam o token da sala`.

### Task 5: Nginx e docs
**Files:** Modify `nginx/cheri-share.conf.example`, `README.md`.
- [ ] **Step 1:** nginx: `gzip on` (types js/css/svg/json), `location /assets/` com `expires 1y; add_header Cache-Control "public, immutable"` , headers `X-Content-Type-Options nosniff`, `Referrer-Policy strict-origin-when-cross-origin`, `Permissions-Policy "display-capture=(self)"`; `proxy_set_header X-Forwarded-For` já presente (necessário ao rate limit). README: seção de segurança (auth da vez, limites, deploy coordenado front+servidor, rodar `npm ci` no token-service).
- [ ] **Step 2:** suites verdes nos dois pacotes. **Step 3: commit** `docs/nginx: endurece o exemplo e documenta a segurança`.
