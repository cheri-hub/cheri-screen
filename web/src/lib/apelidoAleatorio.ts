const SUBSTANTIVOS = [
  'Foguete', 'Chinelo', 'Pastel', 'Capivara', 'Pudim', 'Tucano', 'Cometa', 'Pipoca',
  'Jabuti', 'Biscoito', 'Quindim', 'Cuscuz', 'Fusca', 'Abacaxi', 'Tapioca', 'Saci',
  'Dragão', 'Pinguim', 'Cacto', 'Lhama', 'Trovão', 'Sorvete', 'Gambiarra', 'Polvo',
  'Mamão', 'Tatu', 'Robô', 'Boto', 'Arara', 'Bolinho',
]

/** Apelido de primeira visita: "Player Foguete". Sempre ≤ 24 caracteres. */
export function gerarApelido(aleatorio: () => number = Math.random): string {
  const i = Math.min(SUBSTANTIVOS.length - 1, Math.floor(aleatorio() * SUBSTANTIVOS.length))
  return `Player ${SUBSTANTIVOS[i]}`
}
