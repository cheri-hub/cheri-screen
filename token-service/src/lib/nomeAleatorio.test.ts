import { describe, expect, it } from 'vitest';
import { gerarNomeSala } from './nomeAleatorio.js';
import { TAMANHO_MAX, slugify } from './slugify.js';

describe('gerarNomeSala', () => {
  it('gera palavra-palavra-NNNN dentro do limite', () => {
    const nome = gerarNomeSala();
    expect(nome).toMatch(/^[a-z]+-[a-z]+-\d{4}$/);
    expect(nome.length).toBeLessThanOrEqual(TAMANHO_MAX);
  });

  it('cobre os extremos do sorteio com nomes válidos', () => {
    const minimo = gerarNomeSala(() => 0);
    const maximo = gerarNomeSala(() => 0.999999);
    expect(minimo).toMatch(/-1000$/);
    expect(maximo).toMatch(/-9999$/);
    for (const n of [minimo, maximo]) {
      expect(n).toMatch(/^[a-z]+-[a-z]+-\d{4}$/);
      expect(n.length).toBeLessThanOrEqual(TAMANHO_MAX);
    }
  });

  it('já sai no formato de slug (slugify não altera)', () => {
    const nome = gerarNomeSala();
    expect(slugify(nome)).toBe(nome);
  });
});
