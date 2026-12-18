import { AccessToken } from 'livekit-server-sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const aplicarMock = vi.hoisted(() => vi.fn());
vi.mock('../floor/aplicar.js', () => ({ aplicar: aplicarMock }));
vi.mock('../livekit.js', () => ({
  api: { room: { listRooms: vi.fn(), listParticipants: vi.fn() } },
}));

const { criarApp } = await import('../app.js');

const SALA = 'sala-de-teste';

async function bearer(sala = SALA, identity = 'pedro-id', nome = 'Pedro') {
  const at = new AccessToken('test-key', 'test-secret', { identity, name: nome, ttl: '1h' });
  at.addGrant({ roomJoin: true, room: sala });
  return { authorization: `Bearer ${await at.toJwt()}` };
}

const ROTAS = ['request', 'answer', 'release'] as const;

describe('rotas da vez — autenticação', () => {
  beforeEach(() => aplicarMock.mockReset());

  it.each(ROTAS)('POST /floor/%s sem Authorization → 401', async (rota) => {
    const app = criarApp();
    const r = await app.inject({
      method: 'POST', url: `/rooms/${SALA}/floor/${rota}`, payload: { aceita: true },
    });
    expect(r.statusCode).toBe(401);
    expect(r.json()).toEqual({ erro: 'nao-autenticado' });
    expect(aplicarMock).not.toHaveBeenCalled();
  });

  it.each(ROTAS)('POST /floor/%s com token de outra sala → 403', async (rota) => {
    const app = criarApp();
    const r = await app.inject({
      method: 'POST', url: `/rooms/${SALA}/floor/${rota}`,
      headers: await bearer('outra-sala'), payload: { aceita: true },
    });
    expect(r.statusCode).toBe(403);
    expect(r.json()).toEqual({ erro: 'sala-errada' });
    expect(aplicarMock).not.toHaveBeenCalled();
  });

  it('usa identity e nome do token e ignora os do corpo', async () => {
    aplicarMock.mockResolvedValue({ resultado: 'aguardando', dono: 'x' });
    const app = criarApp();
    const r = await app.inject({
      method: 'POST', url: `/rooms/${SALA}/floor/request`,
      headers: await bearer(), payload: { identity: 'dono-id', nome: 'Falso' },
    });
    expect(r.statusCode).toBe(200);
    expect(aplicarMock).toHaveBeenCalledWith(SALA, {
      tipo: 'pedir', identity: 'pedro-id', nome: 'Pedro',
    });
  });

  it('answer e release também usam a identity do token', async () => {
    aplicarMock.mockResolvedValue({ resultado: 'recusado' });
    const app = criarApp();
    const headers = await bearer();
    await app.inject({ method: 'POST', url: `/rooms/${SALA}/floor/answer`, headers, payload: { identity: 'dono-id', aceita: false } });
    await app.inject({ method: 'POST', url: `/rooms/${SALA}/floor/release`, headers, payload: { identity: 'dono-id' } });
    expect(aplicarMock).toHaveBeenNthCalledWith(1, SALA, { tipo: 'responder', identity: 'pedro-id', aceita: false });
    expect(aplicarMock).toHaveBeenNthCalledWith(2, SALA, { tipo: 'liberar', identity: 'pedro-id' });
  });

  it('answer sem aceita booleano → 400 dados-incompletos', async () => {
    const app = criarApp();
    const r = await app.inject({
      method: 'POST', url: `/rooms/${SALA}/floor/answer`, headers: await bearer(), payload: {},
    });
    expect(r.statusCode).toBe(400);
    expect(r.json()).toEqual({ erro: 'dados-incompletos' });
  });

  it('sala inexistente (aplicar devolve null) → 404', async () => {
    aplicarMock.mockResolvedValue(null);
    const app = criarApp();
    const r = await app.inject({
      method: 'POST', url: `/rooms/${SALA}/floor/request`, headers: await bearer(), payload: {},
    });
    expect(r.statusCode).toBe(404);
  });
});
