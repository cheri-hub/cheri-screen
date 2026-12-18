# Experiência na sala (pacote C) — Plan

> Executar com superpowers:executing-plans (TDD, um commit por tarefa).
**Spec:** `docs/superpowers/specs/2026-12-18-experiencia-na-sala-design.md`
**Verificação por tarefa:** `npx vitest run`, `npm run lint`, `npx tsc -b` em `web/`.

- **T1 Player: preview local + controle de som.** `Player.tsx` (+ `ControleSom.tsx`, `lib/som.ts`): testes — publicação local de tela anexa o vídeo e mostra "você está no ar" e não mostra controle de som; `LocalTrackUnpublished` desanexa; mudo/volume aplicam no `<video>` e persistem; `canPlaybackAudio=false` mostra "Toque para ativar o som" e o clique chama `room.startAudio()`; `AudioPlaybackStatusChanged(true)` esconde o aviso.
- **T2 Dono fantasma.** `lib/vez.ts` `donoAusente(sharer, participantes): boolean` (false se lista vazia); `Sala.tsx`: HUD e `data-turno` tratam como livre; meu pedido com dono ausente chama `aoExpirar`. Testes: helper (lista vazia, presente, ausente) e HUD "A vez tá livre".
- **T3 Pedido percebido + a11y.** `PedidoDeVez` recebe `expiraEm` e mostra "restam Ns"; `hooks/useTituloAba.ts` `(sala: string, pedido: string | null)` pisca título com `document.hidden`; `role="dialog"`/`aria-modal`/`aria-live` em PedidoDeVez, AguardandoResposta, avisos. Testes com fake timers.
- **T4 Acabamentos.** `components/BotaoCopiar.tsx` (feedback), botão **Tentar de novo** no estado `erro` em `Sala.tsx`, título base. Testes.
- **T5 Docs + revisão final.** README (o que mudou), suites e build verdes, merge.
