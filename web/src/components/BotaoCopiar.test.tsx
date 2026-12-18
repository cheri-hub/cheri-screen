import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BotaoCopiar } from './BotaoCopiar'

function clipboard(writeText: unknown) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined })
}

describe('BotaoCopiar', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('copia o link da página, mostra "Copiado!" e volta ao normal em 2 s', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    clipboard(writeText)
    render(<BotaoCopiar />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar link da sala' }))
    })

    expect(writeText).toHaveBeenCalledWith(window.location.href)
    expect(screen.queryByRole('button', { name: 'Copiado!' })).not.toBeNull()
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.queryByRole('button', { name: 'Copiar link da sala' })).not.toBeNull()
  })

  it('avisa quando o navegador recusa', async () => {
    clipboard(vi.fn().mockRejectedValue(new Error('negado')))
    render(<BotaoCopiar />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button'))
    })
    expect(screen.queryByRole('button', { name: 'Não deu pra copiar' })).not.toBeNull()
  })

  it('sem API de clipboard também avisa, sem quebrar', async () => {
    clipboard(undefined)
    render(<BotaoCopiar />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button'))
    })
    expect(screen.queryByRole('button', { name: 'Não deu pra copiar' })).not.toBeNull()
  })
})
