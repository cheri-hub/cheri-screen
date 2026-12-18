# Pacote C — experiência na sala

## Intenção
Tirar os atritos de quem usa a sala: o dono não vê a própria tela, não há controle de
áudio, o HUD mostra dono que já saiu, pedidos de vez passam despercebidos.

## Objetivos
1. Player anexa também o vídeo **local** (sempre mudo; áudio local nunca toca) com a
   etiqueta "você está no ar".
2. Controle de som (mudo + volume, lembrado em localStorage `cheri-share:som`) e aviso
   "Toque para ativar o som" quando o navegador bloqueia o autoplay
   (`room.canPlaybackAudio`, `RoomEvent.AudioPlaybackStatusChanged`, `room.startAudio()`).
3. Dono fantasma: se `sharer` não está nos participantes, HUD/moldura mostram "A vez tá
   livre"; se for meu pedido pendente, reenvia na hora (`aoExpirar`).
4. `PedidoDeVez` com contagem regressiva; título da aba pisca "🔔 Fulano pediu a vez"
   com a aba oculta; modais `role="dialog"` + `aria-modal`; avisos com `aria-live`.
5. "Copiar link" com feedback ("Copiado!" 2 s / "Não deu pra copiar"); estado `erro` com
   **Tentar de novo** (`recarregar`); título da aba "Cheri Screen · nome-da-sala".

## Não-objetivos
Chat, mensagem específica de sala cheia, lista de "no ar" na roster, mudanças no servidor.

## Abordagem
Só front, componentes pequenos: `ControleSom` (dentro do Player), `useTituloAba`,
`BotaoCopiar`, helper puro `donoAusente`. Descartado: tocar o áudio local (eco) e
reconciliar o dono fantasma no servidor (precisaria de webhook do LiveKit; fica no pacote D).

## Decisões (minhas, ajustáveis)
Volume inicial 100%, mudo desligado; título pisca a cada 1 s; "Copiado!" some em 2 s.
