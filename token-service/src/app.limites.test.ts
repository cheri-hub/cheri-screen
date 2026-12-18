import type { InjectOptions } from 'fastify';
import { AccessToken } from 'livekit-server-sdk';
import { describe, expect, it, vi } from 'vitest';

const mockRoom = vi.hoisted(() => ({
  createRoom: vi.fn(),
  listRooms: vi.fn(),
  listParticipants: vi.fn(),
}));
vi.mock('./livekit.js', () => ({ api: { room: mockRoom } }));
vi.mock('./floor/aplicar.js', () => ({
  aplicar: vi.fn().mockResolvedValue({ resultado: 'recusado' }),
}));

const { criarApp } = await import('./app.js');

async function chamar(app: ReturnType<typeof criarApp>, n: number, opts: InjectOptions) {
  const codigos: number[] = [];
  for (let i = 0; i < n; i++) codigos.push((await app.inject(opts)).statusCode);
  return codigos;
}

describe('rate limit por IP', () => {
  it('POST /rooms: 10 passam, o 11º é 429; outro IP não é afetado', async () => {
    mockRoom.createRoom.mockResolvedValue({});
    const app = criarApp();
    const base: InjectOptions = { method: 'POST', url: '/rooms', payload: { nome: 'festa-de-sexta' } };

    const codigos = await chamar(app, 11, { ...base, remoteAddress: '10.0.0.1' });
    expect(codigos.slice(0, 10).every((c) => c === 200)).toBe(true);
    expect(codigos[10]).toBe(429);

    expect((await app.inject({ ...base, remoteAddress: '10.0.0.2' })).statusCode).toBe(200);
  });

  it('GET /rooms/:id: o 61º é 429', async () => {
    mockRoom.listRooms.mockResolvedValue([]);
    const app = criarApp();
    const codigos = await chamar(app, 61, { method: 'GET', url: '/rooms/festa-de-sexta' });
    expect(codigos.slice(0, 60).every((c) => c === 200)).toBe(true);
    expect(codigos[60]).toBe(429);
  });

  it('/token: o 31º é 429', async () => {
    mockRoom.listRooms.mockResolvedValue([{ name: 'sala-1' }]);
    const app = criarApp();
    const codigos = await chamar(app, 31, {
      method: 'POST', url: '/rooms/sala-1/token', payload: { identity: 'i1', apelido: 'Ana' },
    });
    expect(codigos.slice(0, 30).every((c) => c === 200)).toBe(true);
    expect(codigos[30]).toBe(429);
  });

  it('/floor/request: o 121º é 429', async () => {
    const at = new AccessToken('test-key', 'test-secret', { identity: 'a', name: 'A', ttl: '1h' });
    at.addGrant({ roomJoin: true, room: 'sala-1' });
    const headers = { authorization: `Bearer ${await at.toJwt()}` };
    const app = criarApp();
    const codigos = await chamar(app, 121, {
      method: 'POST', url: '/rooms/sala-1/floor/request', headers, payload: {},
    });
    expect(codigos.slice(0, 120).every((c) => c === 200)).toBe(true);
    expect(codigos[120]).toBe(429);
  });

  it('corpo acima de 4 KB → 413', async () => {
    const app = criarApp();
    const r = await app.inject({
      method: 'POST', url: '/rooms', payload: { nome: 'x'.repeat(5000) },
    });
    expect(r.statusCode).toBe(413);
  });
});
