import { describe, expect, it } from 'vitest'
import { donoAusente } from './vez'

const lista = [{ identity: 'a' }, { identity: 'b' }]

describe('donoAusente', () => {
  it('sem dono → falso', () => expect(donoAusente(null, lista)).toBe(false))
  it('dono presente → falso', () => expect(donoAusente({ identity: 'a' }, lista)).toBe(false))
  it('dono fora da lista → verdadeiro', () => expect(donoAusente({ identity: 'z' }, lista)).toBe(true))
  it('lista ainda vazia (carregando) → falso', () => expect(donoAusente({ identity: 'z' }, [])).toBe(false))
})
