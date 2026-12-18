/**
 * O estado da vez só é limpo pelo servidor no próximo evento: se o dono saiu da
 * sala, a metadata ainda aponta pra ele. `true` quando há dono e ele não está
 * entre os participantes. Lista vazia = ainda carregando, não conclui nada.
 */
export function donoAusente(
  sharer: { identity: string } | null,
  participantes: readonly { identity: string }[],
): boolean {
  if (!sharer || participantes.length === 0) return false
  return !participantes.some((p) => p.identity === sharer.identity)
}
