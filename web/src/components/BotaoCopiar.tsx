import { useEffect, useRef, useState } from 'react'

type Estado = 'normal' | 'copiado' | 'falhou'

const ROTULOS: Record<Estado, string> = {
  normal: 'Copiar link da sala',
  copiado: 'Copiado!',
  falhou: 'Não deu pra copiar',
}

/** Copia o link da página e diz o que aconteceu por 2 s. */
export function BotaoCopiar() {
  const [estado, setEstado] = useState<Estado>('normal')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copiar() {
    let proximo: Estado = 'copiado'
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      proximo = 'falhou'
    }
    setEstado(proximo)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setEstado('normal'), 2000)
  }

  return (
    <button
      type="button"
      onClick={() => void copiar()}
      className="btn-fantasma shrink-0 px-3 py-2 text-xs"
    >
      {ROTULOS[estado]}
    </button>
  )
}
