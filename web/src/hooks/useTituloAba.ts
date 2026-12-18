import { useEffect } from 'react'

/**
 * Título da aba: "Cheri Screen · sala". Com a aba oculta e um pedido de vez
 * pendente, alterna a cada 1 s com "🔔 Fulano pediu a vez" pra chamar atenção.
 */
export function useTituloAba(sala: string, quemPede: string | null): void {
  useEffect(() => {
    const original = document.title
    const base = `Cheri Screen · ${sala}`
    document.title = base

    let timer: ReturnType<typeof setInterval> | undefined
    const parar = () => {
      if (timer) clearInterval(timer)
      timer = undefined
      document.title = base
    }
    const atualizar = () => {
      parar()
      if (!quemPede || !document.hidden) return
      let alerta = false
      timer = setInterval(() => {
        alerta = !alerta
        document.title = alerta ? `🔔 ${quemPede} pediu a vez` : base
      }, 1000)
    }

    atualizar()
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      document.removeEventListener('visibilitychange', atualizar)
      if (timer) clearInterval(timer)
      document.title = original
    }
  }, [sala, quemPede])
}
