import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Home } from './Home'

const criarSalaMock = vi.fn()
const statusSalaMock = vi.fn()
vi.mock('../lib/api', () => ({
  criarSala: (...args: unknown[]) => criarSalaMock(...args),
  statusSala: (...args: unknown[]) => statusSalaMock(...args),
}))

const navegarMock = vi.fn()
vi.mock('react-router-dom', async () => {
  const real = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...real, useNavigate: () => navegarMock }
})

function montar() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  )
}

const campoSala = () => screen.getByPlaceholderText(/deixa em branco/i)
const botao = () => screen.getByRole('button', { name: /abrir sala/i }) as HTMLButtonElement

async function digitar(valor: string) {
  fireEvent.change(campoSala(), { target: { value: valor } })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(350)
  })
}

describe('Home', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    criarSalaMock.mockReset()
    statusSalaMock.mockReset()
    statusSalaMock.mockResolvedValue({ existe: false, participantes: 0 })
    navegarMock.mockReset()
  })
  afterEach(() => vi.useRealTimers())

  it('deixa abrir a sala com o campo vazio e navega pro id devolvido', async () => {
    criarSalaMock.mockResolvedValue('sofa-turbo-4821')
    montar()
    expect(botao().disabled).toBe(false)

    await act(async () => {
      fireEvent.click(botao())
    })

    expect(criarSalaMock).toHaveBeenCalledWith('')
    expect(navegarMock).toHaveBeenCalledWith('/sala/sofa-turbo-4821')
  })

  it('bloqueia nome digitado curto demais (menos de 5) e libera com 5+', async () => {
    montar()
    await digitar('abcd')
    expect(botao().disabled).toBe(true)
    expect(screen.getByText(/pelo menos 5 letras ou números/i)).not.toBeNull()

    await digitar('Festa de Sexta')
    expect(botao().disabled).toBe(false)
  })

  it('mostra a prévia do slug que vai virar o link', async () => {
    montar()
    await digitar('São João!!')
    expect(screen.getByText(/sao-joao/)).not.toBeNull()
  })

  it('cria com o nome digitado', async () => {
    criarSalaMock.mockResolvedValue('festa-de-sexta')
    montar()
    await digitar('Festa de Sexta')
    await act(async () => {
      fireEvent.click(botao())
    })
    expect(criarSalaMock).toHaveBeenCalledWith('Festa de Sexta')
    expect(navegarMock).toHaveBeenCalledWith('/sala/festa-de-sexta')
  })

  it('consulta a sala depois do debounce e avisa quando já existe', async () => {
    statusSalaMock.mockResolvedValue({ existe: true, participantes: 3 })
    montar()
    fireEvent.change(campoSala(), { target: { value: 'Festa de Sexta' } })
    expect(statusSalaMock).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350)
    })
    expect(statusSalaMock).toHaveBeenCalledWith('festa-de-sexta')
    expect(screen.getByText(/já existe · 3 na sala/)).not.toBeNull()
  })

  it('avisa que vai criar quando a sala não existe', async () => {
    montar()
    await digitar('Festa de Sexta')
    expect(screen.getByText(/vai criar/)).not.toBeNull()
  })

  it('falha na consulta não mostra erro nem bloqueia', async () => {
    statusSalaMock.mockRejectedValue(new Error('falha'))
    montar()
    await digitar('Festa de Sexta')
    expect(botao().disabled).toBe(false)
    expect(screen.queryByText(/Não deu pra abrir a sala/)).toBeNull()
  })

  it('mostra erro quando a criação falha', async () => {
    criarSalaMock.mockRejectedValue(new Error('falha'))
    montar()
    await act(async () => {
      fireEvent.click(botao())
    })
    expect(screen.getByText(/Não deu pra abrir a sala/)).not.toBeNull()
  })

  it('mostra o apelido atual e salva a edição ao sair do campo', () => {
    localStorage.setItem('cheri-share:apelido', 'Player Pudim')
    montar()
    const campo = screen.getByLabelText(/seu apelido/i) as HTMLInputElement
    expect(campo.value).toBe('Player Pudim')

    fireEvent.change(campo, { target: { value: 'Ana' } })
    fireEvent.blur(campo)

    expect(localStorage.getItem('cheri-share:apelido')).toBe('Ana')
  })
})
