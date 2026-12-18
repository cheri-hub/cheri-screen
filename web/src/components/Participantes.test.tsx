import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Participantes } from './Participantes'

const lista = [
  { identity: 'a', nome: 'Ana', eu: true },
  { identity: 'b', nome: 'Ana', eu: false },
  { identity: 'c', nome: 'Bruno', eu: false },
]

describe('Participantes', () => {
  it('renderiza um <li> por participante, mesmo com nomes repetidos', () => {
    const { container } = render(
      <Participantes participantes={lista} aoRenomear={() => {}} />,
    )
    expect(container.querySelectorAll('li')).toHaveLength(3)
  })

  it('só o próprio leva "(você)" e o botão de editar', () => {
    render(<Participantes participantes={lista} aoRenomear={() => {}} />)
    expect(screen.getAllByText('(você)')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: /editar apelido/i })).toHaveLength(1)
  })

  it('editar e confirmar com Enter chama aoRenomear', () => {
    const aoRenomear = vi.fn()
    render(<Participantes participantes={lista} aoRenomear={aoRenomear} />)
    fireEvent.click(screen.getByRole('button', { name: /editar apelido/i }))
    const campo = screen.getByRole('textbox') as HTMLInputElement
    fireEvent.change(campo, { target: { value: 'Ana Nova' } })
    fireEvent.keyDown(campo, { key: 'Enter' })
    expect(aoRenomear).toHaveBeenCalledWith('Ana Nova')
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('Escape cancela sem renomear', () => {
    const aoRenomear = vi.fn()
    render(<Participantes participantes={lista} aoRenomear={aoRenomear} />)
    fireEvent.click(screen.getByRole('button', { name: /editar apelido/i }))
    const campo = screen.getByRole('textbox')
    fireEvent.change(campo, { target: { value: 'Outro' } })
    fireEvent.keyDown(campo, { key: 'Escape' })
    expect(aoRenomear).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('vazio ou só espaços não renomeia', () => {
    const aoRenomear = vi.fn()
    render(<Participantes participantes={lista} aoRenomear={aoRenomear} />)
    fireEvent.click(screen.getByRole('button', { name: /editar apelido/i }))
    const campo = screen.getByRole('textbox')
    fireEvent.change(campo, { target: { value: '   ' } })
    fireEvent.keyDown(campo, { key: 'Enter' })
    expect(aoRenomear).not.toHaveBeenCalled()
  })

  it('renderiza uma lista vazia sem participantes', () => {
    const { container } = render(
      <Participantes participantes={[]} aoRenomear={() => {}} />,
    )
    expect(container.querySelectorAll('li')).toHaveLength(0)
  })
})
