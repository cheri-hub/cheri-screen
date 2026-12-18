const CHAVE = 'cheri-share:som'

export type Som = { mudo: boolean; volume: number }

const PADRAO: Som = { mudo: false, volume: 1 }

export function lerSom(): Som {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Partial<Som> | null
    const volume = typeof bruto?.volume === 'number' ? Math.min(1, Math.max(0, bruto.volume)) : 1
    return { mudo: bruto?.mudo === true, volume }
  } catch {
    return PADRAO
  }
}

export function salvarSom(som: Som): void {
  localStorage.setItem(CHAVE, JSON.stringify(som))
}
