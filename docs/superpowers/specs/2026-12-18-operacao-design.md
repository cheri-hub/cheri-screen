# Pacote D — operação

## Intenção
Deixar o projeto reproduzível e fácil de subir: CI, deploy por script, imagem enxuta
com healthcheck, docs sem desencontros, front que carrega mais rápido.

## Objetivos
1. `.github/workflows/ci.yml` (push e PR): token-service `npm ci` + build + test; web
   `npm ci` + lint + build + test; Node 22. Sem e2e (exige pilha no ar).
2. `scripts/deploy.sh` (`DEPLOY_HOST`, `DEPLOY_DIR`): tar|ssh de `web token-service livekit
   nginx docker-compose.yml`, build do front na VPS, `docker compose up -d --build`,
   `nginx -t && reload`. `set -euo pipefail`; nunca apaga nada na VPS.
3. Dockerfile do token-service em dois estágios (deps de produção) + `HEALTHCHECK` em `/health`.
4. Docs: README 3010→3000; default de `USAGE_METRIC` em `config.ts` igual ao `.env.example`;
   deploy do README aponta pro script (o tar antigo não enviava token-service nem livekit/).
5. `React.lazy` nas rotas `/` e `/sala/:id`, com fallback; medir o bundle antes/depois.
6. TURN só documentado (README + bloco comentado em `livekit/livekit.yaml`), não ligado.

## Não-objetivos
Ligar TURN, usuário não-root (volume `dados` existente é do root), webhook do LiveKit,
compartilhar `slugify`, e2e na CI.

## Decisões (minhas)
Node 22 na CI (igual à imagem); script em bash (roda em Git Bash/WSL/Linux).
