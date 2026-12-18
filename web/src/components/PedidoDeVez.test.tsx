import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PedidoDeVez } from './PedidoDeVez'

const montar = (aoResponder = vi.fn(), expiraEm = Date.now() + 30_000) =>
  render(<PedidoDeVez nome="Pedro" expiraEm={expiraEm} aoResponder={aoResponder} />)

describe('PedidoDeVez', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('mostra quem pede e o texto de aviso', () => {
    montar()
    expect(screen.queryByText('Pedro')).not.toBeNull()
    expect(screen.queryByText(/quer compartilhar a tela\./)).not.toBeNull()
    expect(screen.queryByText(/Se você não responder em 30 segundos/)).not.toBeNull()
  })

  it('é um diálogo modal acessível', () => {
    montar()
    const d = screen.getByRole('dialog')
    expect(d.getAttribute('aria-modal')).toBe('true')
  })

  it('mostra a contagem regressiva e a atualiza a cada segundo', () => {
    montar()
    expect(screen.queryByText('restam 30s')).not.toBeNull()
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryByText('restam 29s')).not.toBeNull()
  })

  it('não passa de zero', () => {
    montar(vi.fn(), Date.now() + 1000)
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.queryByText('restam 0s')).not.toBeNull()
  })

  it('"Ceder" chama aoResponder(true)', () => {
    const aoResponder = vi.fn()
    montar(aoResponder)
    fireEvent.click(screen.getByText('Ceder'))
    expect(aoResponder).toHaveBeenCalledWith(true)
  })

  it('"Recusar" chama aoResponder(false)', () => {
    const aoResponder = vi.fn()
    montar(aoResponder)
    fireEvent.click(screen.getByText('Recusar'))
    expect(aoResponder).toHaveBeenCalledWith(false)
  })
})
