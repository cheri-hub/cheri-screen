import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SalaExpirada } from './SalaExpirada'

// Função simples (não vi.fn): o spy do vitest deixa uma cópia da promise
// rejeitada sem tratamento e reprova o teste, mesmo com o componente capturando.
const api = vi.hoisted(() => ({
  chamadas: [] as string[],
  impl: (async () => 'x') as (nome: string) => Promise<string>,
}))
vi.mock('../lib/api', () => ({
  criarSala: (nome: string) => {
    api.chamadas.push(nome)
    return api.impl(nome)
  },
}))

function montar(aoCriada = vi.fn()) {
  render(
    <MemoryRouter>
      <SalaExpirada nome="festa-de-sexta" aoCriada={aoCriada} />
    </MemoryRouter>,
  )
  return aoCriada
}

describe('SalaExpirada', () => {
  beforeEach(() => {
    api.chamadas.length = 0
  })

  it('mantém o título e o link para a home', () => {
    montar()
    expect(screen.getByRole('heading').textContent).toBe('Essa sala não existe mais')
    const link = screen.getByRole('link', { name: 'Criar uma nova' }) as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('/')
  })

  it('oferece criar a sala com o mesmo nome e avisa quando criou', async () => {
    api.impl = async () => 'festa-de-sexta'
    const aoCriada = montar()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Criar a sala "festa-de-sexta"' }))
    })

    expect(api.chamadas).toEqual(['festa-de-sexta'])
    expect(aoCriada).toHaveBeenCalled()
  })

  it('mostra erro e reabilita o botão quando a criação falha', async () => {
    api.impl = async () => {
      throw new Error('falha')
    }
    const aoCriada = montar()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Criar a sala/ }))
    })

    expect(screen.getByText('Não deu pra criar agora. Tenta de novo.')).not.toBeNull()
    expect((screen.getByRole('button', { name: /Criar a sala/ }) as HTMLButtonElement).disabled).toBe(false)
    expect(aoCriada).not.toHaveBeenCalled()
  })
})
