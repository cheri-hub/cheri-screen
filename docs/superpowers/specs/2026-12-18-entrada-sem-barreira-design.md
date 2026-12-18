# Entrada sem barreira: nomes opcionais e apelido editável

## Intenção
Entrar numa sala deve ser um passo só. Nada de tela de "Entrar", nada de
bloqueio por apelido. Os dois nomes (da sala e da pessoa) são opcionais e,
quando vazios, gerados com graça.

## Objetivos
- Home: um campo "nome da sala (opcional)" + botão **Abrir sala**.
  - Vazio → nome aleatório `palavra-palavra-NNNN` (ex.: `sofa-turbo-4821`).
  - Nome já existente → entra na sala existente (o `POST /rooms` já é cria-ou-devolve).
  - Dica sob o campo (informativa, não é etapa): "já existe · N na sala" / "vai criar".
- Apelido gerado na primeira visita ("Player Foguete"), salvo no navegador.
  Sem modal bloqueante. Editável clicando no próprio nome na lista da sala (✎)
  e na Home. A troca vale na hora para todos.
- Sala inexistente (404): página oferece **Criar a sala "nome"** (um clique);
  não cria sozinha ao abrir o link.
- Cabeçalho da sala mostra o nome inteiro (some `codigoSala`).
- HUD e lista mostram o nome *atual* do participante, não o snapshot gravado em
  `sharer.nome`/`pending.nome`.

## Não-objetivos
Senha de sala, JWT nas rotas da vez, rate limit (pacote B, separado).
Prévia de quem compartilha, controle de áudio etc. (pacote C).

## Anti-objetivos
Qualquer passo extra antes de ver a sala; criar salas por erro de digitação.

## Abordagem
Uma só via sensata: reaproveitar o cria-ou-devolve do servidor (sem rota de
"entrar"), geradores no cliente (apelido) e no servidor (nome de sala vazio),
`setName` do LiveKit para renomear ao vivo. Alternativas descartadas: tela de
"entrar" separada (barreira, vetada) e auto-criar sala no 404 (cria sala fantasma).

## Decisões
- Servidor: `POST /rooms` com `nome` vazio/ausente gera o id aleatório.
  `GET /rooms/:id` → `{ existe, participantes }` para a dica da Home.
  Token passa a conceder `canUpdateOwnMetadata`.
- Cliente: `useSala` escuta `ParticipantNameChanged`; lista de participantes
  vira `{identity, nome, eu}`; HUD resolve o nome por `identity`.
- **Minhas decisões (ajustáveis):** mínimo do nome digitado sobe de 3 para 5
  (nomes aleatórios têm ~16M de combinações; digitados curtos são adivinháveis);
  listas de palavras em português, curtas e inofensivas; apelido máx. 24 chars.
