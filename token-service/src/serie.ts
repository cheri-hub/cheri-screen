const filas = new Map<string, Promise<unknown>>();

/** Para testes: quantas chaves ainda têm fila. */
export const tamanhoFilas = () => filas.size;

/** Executa `fn` em série por chave, mesmo que a anterior tenha falhado. */
export function emSerie<T>(chave: string, fn: () => Promise<T>): Promise<T> {
  const anterior = filas.get(chave) ?? Promise.resolve();
  const proximo = anterior.then(fn, fn);
  const cauda = proximo.catch(() => undefined);
  filas.set(chave, cauda);
  // Quando esta é a última da chave, a entrada some: sem isso o Map cresce
  // com uma chave por sala criada, para sempre.
  void cauda.then(() => {
    if (filas.get(chave) === cauda) filas.delete(chave);
  });
  return proximo;
}
