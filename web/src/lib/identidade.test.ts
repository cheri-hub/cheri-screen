import { beforeEach, describe, expect, it } from 'vitest'
import { obterApelido, obterIdentidade, salvarApelido } from './identidade'

describe('obterIdentidade', () => {
  beforeEach(() => localStorage.clear())

  it('gera um UUID na primeira chamada e o reaproveita depois', () => {
    const primeira = obterIdentidade()
    expect(primeira).toMatch(/^[0-9a-f-]{36}$/)
    expect(obterIdentidade()).toBe(primeira)
  })
})

describe('apelido', () => {
  beforeEach(() => localStorage.clear())

  it('gera e guarda um apelido na primeira visita, e o mantém depois', () => {
    const primeiro = obterApelido()
    expect(primeiro).toMatch(/^Player /)
    expect(obterApelido()).toBe(primeiro)
  })

  it('salvarApelido troca o apelido', () => {
    salvarApelido('Ana')
    expect(obterApelido()).toBe('Ana')
  })

  it('salvarApelido ignora vazio e só espaços', () => {
    salvarApelido('Ana')
    salvarApelido('   ')
    expect(obterApelido()).toBe('Ana')
  })

  it('salvarApelido corta em 24 caracteres e devolve o valor guardado', () => {
    expect(salvarApelido('x'.repeat(40))).toBe('x'.repeat(24))
    expect(obterApelido()).toBe('x'.repeat(24))
  })
})
