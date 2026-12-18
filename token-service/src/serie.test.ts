import { describe, expect, it } from 'vitest';
import { emSerie, tamanhoFilas } from './serie.js';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('emSerie', () => {
  it('roda em ordem na mesma chave, mesmo se a anterior falhar', async () => {
    const ordem: number[] = [];
    const a = emSerie('k1', async () => {
      await espera(20);
      ordem.push(1);
      throw new Error('falha');
    });
    const b = emSerie('k1', async () => {
      ordem.push(2);
      return 'ok';
    });
    await expect(a).rejects.toThrow('falha');
    await expect(b).resolves.toBe('ok');
    expect(ordem).toEqual([1, 2]);
  });

  it('remove a fila da chave quando tudo termina', async () => {
    await emSerie('k2', async () => 1);
    await emSerie('k2', async () => 2);
    await espera(0);
    expect(tamanhoFilas()).toBe(0);
  });

  it('não remove a fila enquanto há tarefa pendente na chave', async () => {
    const a = emSerie('k3', () => espera(20));
    const b = emSerie('k3', () => espera(20));
    await a;
    await espera(0);
    expect(tamanhoFilas()).toBeGreaterThan(0);
    await b;
    await espera(0);
    expect(tamanhoFilas()).toBe(0);
  });
});
