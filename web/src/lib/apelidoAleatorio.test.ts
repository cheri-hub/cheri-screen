import { describe, expect, it } from 'vitest'
import { gerarApelido } from './apelidoAleatorio'

describe('gerarApelido', () => {
  it('começa com "Player " e cabe em 24 caracteres', () => {
    for (const r of [0, 0.25, 0.5, 0.999999]) {
      const a = gerarApelido(() => r)
      expect(a).toMatch(/^Player \S+$/)
      expect(a.length).toBeLessThanOrEqual(24)
    }
  })

  it('varia conforme o sorteio', () => {
    expect(gerarApelido(() => 0)).not.toBe(gerarApelido(() => 0.999999))
  })
})
