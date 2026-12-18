import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { Sala } from './Sala'

const estadoMock = vi.hoisted(() => ({
  estado: 'conectando' as string,
  recarregar: vi.fn(),
}))
vi.mock('../hooks/useSala', () => ({
  useSala: () => ({
    room: null,
    estado: estadoMock.estado,
    participantes: [],
    reconectando: false,
    recarregar: estadoMock.recarregar,
  }),
}))

function montar() {
  render(
    <MemoryRouter initialEntries={['/sala/festa-de-sexta']}>
      <Routes>
        <Route path="/sala/:id" element={<Sala />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Sala (página)', () => {
  it('o cabeçalho mostra o nome inteiro da sala', () => {
    estadoMock.estado = 'conectando'
    montar()
    expect(screen.getByText('festa-de-sexta')).not.toBeNull()
  })

  it('sala expirada oferece criar com o mesmo nome', () => {
    estadoMock.estado = 'expirada'
    montar()
    expect(
      screen.getByRole('button', { name: 'Criar a sala "festa-de-sexta"' }),
    ).not.toBeNull()
  })

  it('estado de erro oferece Tentar de novo, que reconecta', () => {
    estadoMock.estado = 'erro'
    estadoMock.recarregar.mockReset()
    montar()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(estadoMock.recarregar).toHaveBeenCalledTimes(1)
  })
})
