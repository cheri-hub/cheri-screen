// Node ≥ 25 expõe um `localStorage` global (Web Storage) que, sem
// --localstorage-file, vem quebrado e esconde o do jsdom. Garante um Storage
// em memória nos testes, igual em qualquer versão do Node.
function criarStorage(): Storage {
  const dados = new Map<string, string>()
  return {
    get length() {
      return dados.size
    },
    clear: () => dados.clear(),
    getItem: (k) => dados.get(k) ?? null,
    key: (i) => [...dados.keys()][i] ?? null,
    removeItem: (k) => void dados.delete(k),
    setItem: (k, v) => void dados.set(k, String(v)),
  }
}

for (const nome of ['localStorage', 'sessionStorage'] as const) {
  if (typeof globalThis[nome]?.clear !== 'function') {
    Object.defineProperty(globalThis, nome, {
      value: criarStorage(),
      configurable: true,
      writable: true,
    })
  }
}
