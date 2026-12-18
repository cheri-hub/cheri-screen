#!/usr/bin/env bash
# Deploy do Cheri Screen para a VPS (o repositório lá não tem remote git).
#
#   DEPLOY_HOST=usuario@minha-vps DEPLOY_DIR=/opt/cheri-share ./scripts/deploy.sh
#
# Roda da raiz do repo (Linux, macOS, WSL ou Git Bash). Não apaga nada na VPS: só
# sobrescreve os arquivos enviados. O `.env` da VPS nunca é tocado.
set -euo pipefail

: "${DEPLOY_HOST:?defina DEPLOY_HOST (ex.: usuario@minha-vps)}"
: "${DEPLOY_DIR:?defina DEPLOY_DIR (ex.: /opt/cheri-share)}"

cd "$(dirname "$0")/.."

echo "▸ Enviando código para $DEPLOY_HOST:$DEPLOY_DIR"
tar czf - \
  --exclude=node_modules --exclude=dist --exclude=.env \
  web token-service livekit nginx docker-compose.yml \
  | ssh "$DEPLOY_HOST" "mkdir -p '$DEPLOY_DIR' && cd '$DEPLOY_DIR' && tar xzf -"

echo "▸ Construindo o front e subindo os containers"
ssh "$DEPLOY_HOST" "set -euo pipefail
  cd '$DEPLOY_DIR/web' && npm ci && npm run build
  cd '$DEPLOY_DIR' && docker compose up -d --build
  sudo nginx -t && sudo systemctl reload nginx
  docker compose ps"

echo "✓ Deploy concluído. Confira o site e, na VPS: docker compose logs -f token-service"
