# Pacote B — segurança do token-service

## Intenção
Hoje qualquer participante pode roubar a vez de outro: as rotas `/rooms/:id/floor/*`
confiam em `identity`/`nome` do corpo, e a identidade de todo participante é visível
na sala. Fechar isso e limitar abuso, sem criar barreira para quem usa.

## Objetivos
- Rotas da vez autenticadas pelo token da sala (`Authorization: Bearer`): identidade e
  nome vêm do JWT verificado (assinatura + `video.room === :id`), nunca do corpo.
  Sem/ inválido → 401; token de outra sala → 403.
- Validação de entrada: `apelido` string 1–24 (aparada); `identity` `^[A-Za-z0-9_-]{1,64}$`;
  `bodyLimit` 4 KB.
- Rate limit por IP (`@fastify/rate-limit`, `trustProxy`): `POST /rooms` 10/min, `/token`
  30/min, `GET /rooms/:id` 60/min, `/floor/*` 120/min → 429.
- Nginx de exemplo: gzip, cache de assets, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy: display-capture=(self)`.
- `serie.ts` remove a fila de salas quando esvazia.

## Não-objetivos
Senha de sala, CSP, TURN, CI, autenticação do `GET /rooms/:id` (aceito: revela existência
e contagem; mitigado por nomes aleatórios, mínimo 5 e rate limit).

## Abordagem
Uma via sensata: reaproveitar o JWT que o servidor já emite e o `TokenVerifier` do SDK
instalado; cliente guarda o token por sala em `lib/api.ts` e anexa nas chamadas da vez.
Descartado: sessão/cookie próprio (estado novo no servidor) e assinar corpo por HMAC.

## Decisões
- Cliente: `pedirVez(sala)`, `responderVez(sala, aceita)`, `liberarVez(sala)`; hooks deixam de passar identity/nome.
- Nome no estado da vez passa a ser o do token (apelido da conexão inicial); o front já resolve por identity.
- Deploy coordenado: front antigo contra servidor novo recebe 401 nas rotas da vez.
- Minhas decisões: limites numéricos acima; 4 KB de body.
