import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { Rotas } from './App'

vi.mock('./pages/Home', () => ({ Home: () => <p>pagina-home</p> }))
vi.mock('./pages/Sala', () => ({ Sala: () => <p>pagina-sala</p> }))

describe('Rotas', () => {
  // Primeiro: o React.lazy guarda o módulo depois da 1ª carga e some o fallback.
  it('mostra o fallback de carregamento enquanto a página não chega', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Rotas />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('status', { name: /carregando/i })).not.toBeNull()
  })

  it('carrega a Home em /', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Rotas />
      </MemoryRouter>,
    )
    expect(await screen.findByText('pagina-home')).not.toBeNull()
  })

  it('carrega a Sala em /sala/:id', async () => {
    render(
      <MemoryRouter initialEntries={['/sala/festa-de-sexta']}>
        <Rotas />
      </MemoryRouter>,
    )
    expect(await screen.findByText('pagina-sala')).not.toBeNull()
  })

})
