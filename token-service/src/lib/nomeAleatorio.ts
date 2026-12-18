const ADJETIVOS = [
  'sofa', 'turbo', 'pipoca', 'chinelo', 'bolinho', 'foguete', 'xicara', 'neon',
  'cafune', 'pastel', 'jabuti', 'biscoito', 'tapioca', 'mamao', 'sereno', 'faceiro',
  'zureta', 'mocho', 'cheiroso', 'lunar', 'gelado', 'dengoso', 'esperto', 'felpudo',
  'maluco', 'sonolento', 'valente', 'serelepe', 'fofo', 'elétrico',
].map((p) => p.normalize('NFD').replace(/[̀-ͯ]/g, ''));

const SUBSTANTIVOS = [
  'capivara', 'cometa', 'pudim', 'tucano', 'dragao', 'sorvete', 'pinguim', 'cacto',
  'robo', 'lhama', 'gambiarra', 'trovao', 'ouriço', 'jacare', 'bule', 'cometa',
  'ioio', 'pamonha', 'saci', 'tatu', 'gato', 'balao', 'fusca', 'abacaxi',
  'drone', 'quindim', 'boto', 'cuscuz', 'polvo', 'arara',
].map((p) => p.normalize('NFD').replace(/[̀-ͯ]/g, ''));

const sortear = <T,>(lista: readonly T[], r: number): T =>
  lista[Math.min(lista.length - 1, Math.floor(r * lista.length))]!;

/** Nome de sala `palavra-palavra-NNNN`: ~16 milhões de combinações, não se adivinha. */
export function gerarNomeSala(aleatorio: () => number = Math.random): string {
  const adjetivo = sortear(ADJETIVOS, aleatorio());
  const substantivo = sortear(SUBSTANTIVOS, aleatorio());
  const numero = 1000 + Math.floor(aleatorio() * 9000);
  return `${adjetivo}-${substantivo}-${numero}`;
}
