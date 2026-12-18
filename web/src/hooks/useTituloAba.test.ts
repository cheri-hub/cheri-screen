import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTituloAba } from './useTituloAba'

function ocultar(oculto: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculto })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('useTituloAba', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.title = 'Cheri Screen — tela ao vivo'
    ocultar(false)
  })
  afterEach(() => {
    vi.useRealTimers()
    ocultar(false)
  })

  it('põe o nome da sala no título e restaura ao sair', () => {
    const { unmount } = renderHook(() => useTituloAba('festa-de-sexta', null))
    expect(document.title).toBe('Cheri Screen · festa-de-sexta')
    unmount()
    expect(document.title).toBe('Cheri Screen — tela ao vivo')
  })

  it('com aba visível não pisca mesmo havendo pedido', () => {
    renderHook(() => useTituloAba('festa-de-sexta', 'Pedro'))
    act(() => vi.advanceTimersByTime(3000))
    expect(document.title).toBe('Cheri Screen · festa-de-sexta')
  })

  it('com aba oculta alterna com "🔔 Pedro pediu a vez"', () => {
    renderHook(() => useTituloAba('festa-de-sexta', 'Pedro'))
    act(() => ocultar(true))
    act(() => vi.advanceTimersByTime(1000))
    expect(document.title).toBe('🔔 Pedro pediu a vez')
    act(() => vi.advanceTimersByTime(1000))
    expect(document.title).toBe('Cheri Screen · festa-de-sexta')
  })

  it('para de piscar quando o pedido some', () => {
    const { rerender } = renderHook(({ p }) => useTituloAba('festa-de-sexta', p), {
      initialProps: { p: 'Pedro' as string | null },
    })
    act(() => ocultar(true))
    act(() => vi.advanceTimersByTime(1000))
    rerender({ p: null })
    act(() => vi.advanceTimersByTime(3000))
    expect(document.title).toBe('Cheri Screen · festa-de-sexta')
  })
})
