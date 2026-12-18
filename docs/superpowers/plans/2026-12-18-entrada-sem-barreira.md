# Entrada sem barreira — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entrar numa sala em um passo só: nome da sala e apelido opcionais (gerados), apelido editável ao vivo, sala inexistente oferece criação com um clique.

**Architecture:** O servidor passa a gerar o id quando o nome vem vazio e expõe `GET /rooms/:id` para a dica da Home. O cliente gera o apelido na primeira visita, conecta uma vez só por sala (renomear usa `localParticipant.setName`, sem reconectar) e resolve nomes por `identity` a partir dos participantes do LiveKit.

**Tech Stack:** Fastify 5 + livekit-server-sdk (token-service), React 18 + livekit-client 2 + Vitest/Testing Library (web), Playwright (e2e).

**Spec:** `docs/superpowers/specs/2026-12-18-entrada-sem-barreira-design.md`

## Global Constraints

- Textos de UI em português, tom do site (informal, "cheri"); código em português como no resto do repo.
- Nome digitado: mínimo 5, máximo 40 caracteres de slug (`TAMANHO_MIN = 5`, `TAMANHO_MAX = 40`), igual no front e no servidor.
- Nome aleatório de sala: `palavra-palavra-NNNN` (4 dígitos, `1000–9999`), só `[a-z0-9-]`, ≤ 40 caracteres.
- Apelido: máx. 24 caracteres; gerado como `Player <Substantivo>`.
- Cria-ou-devolve do `POST /rooms` não muda; não existe rota "entrar".
- Testes: `npm test` em `token-service/` e `web/`; `npm run lint` e `npm run build` em `web/` devem passar ao final.

## Review Focus

- Nome só com símbolos (`"##"`) → 400 `nome-invalido`, não nome aleatório (só vazio/ausente/espaços gera).
- Dois apelidos iguais na sala → ambos listados, só o próprio leva "(você)".
- Apelido editado vazio ou só espaços → mantém o anterior.
- Renomear durante a conexão não reconecta nem derruba a transmissão.
- `GET /rooms/:id` de sala inexistente → `{ existe: false, participantes: 0 }`, nunca 404 (a Home consulta a cada digitação).
- Criar sala a partir da página de sala expirada com id antigo curto (<5) → mostra erro, não trava.

---

### Task 1: Servidor — nome aleatório e mínimo 5

**Files:**
- Create: `token-service/src/lib/nomeAleatorio.ts`, `token-service/src/lib/nomeAleatorio.test.ts`
- Modify: `token-service/src/lib/slugify.ts`, `token-service/src/lib/slugify.test.ts`, `token-service/src/routes/salas.ts`, `token-service/src/routes/salas.test.ts`

**Interfaces:**
- Produces: `gerarNomeSala(aleatorio?: () => number): string` (default `Math.random`); `TAMANHO_MIN = 5`.

- [ ] **Step 1: Testes que falham**
  - `nomeAleatorio.test.ts`: `gerarNomeSala()` casa `/^[a-z]+-[a-z]+-\d{4}$/`, tem ≤ 40 chars, e com `() => 0` e `() => 0.999999` devolve strings válidas (limites de índice e de dígitos `1000`/`9999`); `slugify(gerarNomeSala())` é igual ao próprio nome.
  - `slugify.test.ts`: `slugify('abcd').length < TAMANHO_MIN` e `slugify('abcde').length >= TAMANHO_MIN`.
  - `salas.test.ts`: `POST /rooms` com `{}` e com `{ nome: '   ' }` → 200, `id` casa `/^[a-z]+-[a-z]+-\d{4}$/` e `createRoom` recebe `name: id`; `{ nome: '##' }` continua 400 `nome-invalido`; `{ nome: 'abcd' }` → 400.
- [ ] **Step 2: Rodar `npm test` em `token-service` — esperado: FAIL.**
- [ ] **Step 3: Implementar** `gerarNomeSala` com duas listas de ~30 palavras em minúsculas sem acento (adjetivos/objetos engraçados: `sofa`, `turbo`, `pipoca`, `chinelo`…) em `nomeAleatorio.ts`; `TAMANHO_MIN = 5` em `slugify.ts`; em `salas.ts`, `bruto.trim() === ''` → `id = gerarNomeSala()`, senão `slugify` e a validação de mínimo como hoje.
- [ ] **Step 4: `npm test` — esperado: PASS (todos).**
- [ ] **Step 5: Commit** `feat(token-service): nome de sala aleatório e mínimo de 5`.

### Task 2: Servidor — consulta de sala e renomear no token

**Files:**
- Modify: `token-service/src/routes/salas.ts`, `token-service/src/routes/salas.test.ts`

**Interfaces:**
- Produces: `GET /rooms/:id` → `{ existe: boolean; participantes: number }` (200 sempre). Token com `canUpdateOwnMetadata: true`.

- [ ] **Step 1: Testes que falham** (mocks existentes: `mockRoom.listRooms`; acrescentar `listParticipants: vi.fn()` ao `mockRoom`)
  - sala existe com 3 participantes → `{ existe: true, participantes: 3 }`; `listRooms` vazio → `{ existe: false, participantes: 0 }` e `listParticipants` não é chamado.
  - token decodificado: `grant.video.canUpdateOwnMetadata === true`.
- [ ] **Step 2: `npm test` — esperado: FAIL.**
- [ ] **Step 3: Implementar** a rota usando `salaExiste`-style `listRooms([id])` + `api.room.listParticipants(id)` (`.length`); adicionar `canUpdateOwnMetadata: true` ao `addGrant`.
- [ ] **Step 4: `npm test` — esperado: PASS.**
- [ ] **Step 5: Commit** `feat(token-service): GET /rooms/:id e permissão de renomear`.

### Task 3: Front — apelido gerado e cliente da API

**Files:**
- Create: `web/src/lib/apelidoAleatorio.ts`, `web/src/lib/apelidoAleatorio.test.ts`
- Modify: `web/src/lib/identidade.ts`, `web/src/lib/identidade.test.ts`, `web/src/lib/slugify.ts`, `web/src/lib/slugify.test.ts`, `web/src/lib/api.ts`, `web/src/lib/api.test.ts`

**Interfaces:**
- Produces:
  - `gerarApelido(aleatorio?: () => number): string` → `"Player Foguete"` (≤ 24 chars).
  - `obterApelido(): string` (nunca nulo: lê `cheri-share:apelido` ou gera e salva); `salvarApelido(apelido: string): void` (faz `trim`, ignora vazio, corta em 24).
  - `statusSala(id: string): Promise<{ existe: boolean; participantes: number }>` (GET `/api/rooms/${id}`).
  - `criarSala(nome: string): Promise<string>` aceita `''`.
  - `TAMANHO_MIN = 5` no front.

- [ ] **Step 1: Testes que falham** — `gerarApelido` casa `/^Player \S+$/` e ≤ 24 em todo o espaço de índices; `obterApelido()` com storage vazio devolve apelido gerado e o devolve igual na 2ª chamada; `salvarApelido('  ')` não sobrescreve; `salvarApelido('x'.repeat(40))` guarda 24; slugify min 4/5 como na Task 1; `statusSala` faz GET em `/api/rooms/festa` e devolve o JSON (mockando `fetch` como `api.test.ts` já faz).
- [ ] **Step 2: `npm test` em `web` — esperado: FAIL.**
- [ ] **Step 3: Implementar** (`api.ts` ganha helper `get<T>` análogo a `post`).
- [ ] **Step 4: `npm test` — esperado: PASS.**
- [ ] **Step 5: Commit** `feat(web): apelido gerado, statusSala e mínimo 5`.

### Task 4: Front — Home em um passo só

**Files:**
- Modify: `web/src/pages/Home.tsx`, `web/src/pages/Home.test.tsx`

**Interfaces:**
- Consumes: `criarSala`, `statusSala`, `obterApelido`, `salvarApelido`, `slugify`, `TAMANHO_MIN` (Task 3).

- [ ] **Step 1: Testes que falham** (mock de `../lib/api` com `criarSala` e `statusSala`)
  - botão chama-se **Abrir sala** e está habilitado com o campo vazio; clicar chama `criarSala('')` e navega para `/sala/<id devolvido>`.
  - `'ab'` → botão desabilitado com a dica "pelo menos 5 letras ou números"; `'Festa de Sexta'` habilita.
  - com `'Festa de Sexta'`, após ~300 ms (fake timers) chama `statusSala('festa-de-sexta')`; `{existe:true, participantes:3}` mostra `já existe · 3 na sala`, `{existe:false}` mostra `vai criar`. Falha em `statusSala` não mostra erro nem bloqueia.
  - erro de criação mostra `Não deu pra abrir a sala`.
  - o apelido atual aparece num campo editável; mudar e sair do campo (`blur`) chama `salvarApelido`.
- [ ] **Step 2: `npm test` — esperado: FAIL.**
- [ ] **Step 3: Implementar** — rótulo "nome da sala (opcional)", placeholder "Deixa em branco e a gente inventa um"; consulta com debounce de 300 ms ignorando respostas obsoletas; campo de apelido discreto ("você aparece como …") abaixo do botão; texto do rodapé da Home segue igual.
- [ ] **Step 4: `npm test` — esperado: PASS.**
- [ ] **Step 5: Commit** `feat(web): Home sem barreira — nome opcional e apelido editável`.

### Task 5: Front — participantes com nome vivo e renomear

**Files:**
- Modify: `web/src/hooks/useSala.ts`, `web/src/hooks/useSala.test.ts`, `web/src/components/Participantes.tsx`, `web/src/components/Participantes.test.tsx`, `web/src/pages/Sala.tsx`, `web/src/pages/Sala.test.tsx`
- Delete: `web/src/components/ModalApelido.tsx`

**Interfaces:**
- Produces:
  - `type Participante = { identity: string; nome: string; eu: boolean }` exportado de `useSala.ts`.
  - `useSala(salaId: string, apelidoInicial: string)` retorna `{ room, estado, participantes: Participante[], reconectando, recarregar: () => void }`. Conecta uma vez por `salaId` (efeito depende de `salaId` e de um contador interno incrementado por `recarregar`; **não** depende do apelido). Atualiza a lista em `Connected`, `ParticipantConnected`, `ParticipantDisconnected` e `ParticipantNameChanged`.
  - `<Participantes participantes: Participante[] aoRenomear: (nome: string) => void />`.
  - `SalaConectada` recebe `participantes: Participante[]`, `apelido: string`, `aoRenomear`.

- [ ] **Step 1: Testes que falham**
  - `useSala`: emitir `ParticipantNameChanged` reflete o novo nome na lista; trocar o 2º argumento (apelido) entre renders **não** chama `connect` de novo; `recarregar()` reconecta após `expirada`/`erro`.
  - `Participantes`: dois participantes com o mesmo nome → 2 `<li>`; só o `eu` mostra "(você)" e o botão `Editar apelido`; clicar, digitar "Ana Nova" e Enter chama `aoRenomear('Ana Nova')`; Escape cancela; vazio/só espaços não chama.
  - `Sala.test`: HUD mostra o nome atual do dono resolvido por `identity` em `participantes` (metadata antiga com `nome: 'Pedro'` e participante renomeado para `Pedrão` → HUD "Pedrão no comando"); sem match usa o snapshot. Ajustar `montar` ao novo formato de `participantes`.
- [ ] **Step 2: `npm test` — esperado: FAIL.**
- [ ] **Step 3: Implementar**
  - `useSala`: nome do remoto = `p.name || p.identity`; o local é marcado `eu: true`. Guardar `apelidoInicial` em ref para o `pedirToken`.
  - `Sala`: remover o gate do modal; `apelido` em estado inicializado por `obterApelido()`; `aoRenomear(nome)` → `salvarApelido(nome)`, `setApelido(salvo)` e `room.localParticipant.setName(salvo)` (só com `room` conectado); passar `apelido` atual ao `useTakeover`. Resolver o nome do dono/pedinte do HUD, do `AguardandoResposta` e de `PedidoDeVez` por `identity` (helper local `nomeDe(identity, fallback)`).
  - Excluir `ModalApelido.tsx`.
- [ ] **Step 4: `npm test` — esperado: PASS.**
- [ ] **Step 5: Commit** `feat(web): renomear ao vivo e nomes resolvidos por identity`.

### Task 6: Front — cabeçalho com o nome e sala inexistente que cria

**Files:**
- Modify: `web/src/pages/Sala.tsx`, `web/src/pages/Sala.test.tsx`, `web/src/pages/SalaExpirada.tsx`, `web/src/pages/SalaExpirada.test.tsx`

**Interfaces:**
- Produces: `<SalaExpirada nome: string aoCriada: () => void />`.
- Consumes: `criarSala` (Task 3), `recarregar` (Task 5).

- [ ] **Step 1: Testes que falham**
  - `SalaExpirada`: título "Essa sala não existe mais" permanece; botão `Criar a sala "festa-de-sexta"` chama `criarSala('festa-de-sexta')` e então `aoCriada`; falha de `criarSala` mostra "Não deu pra criar agora. Tenta de novo." e reabilita o botão; o link "Criar uma nova" para `/` continua.
  - `Sala`: cabeçalho mostra o id inteiro (`room ▸ festa-de-sexta`), sem código de 4 letras.
- [ ] **Step 2: `npm test` — esperado: FAIL.**
- [ ] **Step 3: Implementar** — remover `codigoSala`; `Sala` renderiza `<SalaExpirada nome={id} aoCriada={recarregar} />`.
- [ ] **Step 4: `npm test`, `npm run lint`, `npm run build` — esperado: tudo passa.**
- [ ] **Step 5: Commit** `feat(web): nome da sala no cabeçalho e criação a partir do 404`.

### Task 7: E2E e docs

**Files:**
- Modify: `web/e2e/takeover.spec.ts`, `README.md`

- [ ] **Step 1:** em `entrarNaSala`, remover o preenchimento/clique do modal (agora a sala abre direto; o apelido de cada contexto é definido pré-carregando `localStorage['cheri-share:apelido']` com `page.addInitScript`); trocar o clique `Criar sala` por `Abrir sala`.
- [ ] **Step 2:** README: passo 1–3 de "Fluxo completo" (campo opcional, **Abrir sala**, apelido gerado e editável) e a linha "sem conta · o nome da sala é o link" intacta; mencionar mínimo 5 em "Como funciona".
- [ ] **Step 3: Verificação** — `npm test` nos dois pacotes, `npm run lint` e `npm run build` em `web`; `npm run e2e` só se a pilha completa estiver no ar (senão registrar que não rodou).
- [ ] **Step 4: Commit** `test/docs: e2e e README para a entrada sem barreira`.
