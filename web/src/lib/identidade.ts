import { gerarApelido } from './apelidoAleatorio'

const CHAVE_ID = 'cheri-share:identidade'
const CHAVE_APELIDO = 'cheri-share:apelido'
export const APELIDO_MAX = 24

export function obterIdentidade(): string {
  const existente = localStorage.getItem(CHAVE_ID)
  if (existente) return existente
  const nova = crypto.randomUUID()
  localStorage.setItem(CHAVE_ID, nova)
  return nova
}

/** Nunca nulo: na primeira visita gera um apelido engraçado e o guarda. */
export function obterApelido(): string {
  const existente = localStorage.getItem(CHAVE_APELIDO)
  if (existente) return existente
  const novo = gerarApelido()
  localStorage.setItem(CHAVE_APELIDO, novo)
  return novo
}

/** Guarda o apelido (aparado, ≤ 24) e devolve o valor vigente; vazio é ignorado. */
export function salvarApelido(apelido: string): string {
  const limpo = apelido.trim().slice(0, APELIDO_MAX).trim()
  if (!limpo) return obterApelido()
  localStorage.setItem(CHAVE_APELIDO, limpo)
  return limpo
}
