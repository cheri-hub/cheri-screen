import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRoom = {
  createRoom: vi.fn(),
  listRooms: vi.fn(),
  listParticipants: vi.fn(),
};
vi.mock('../livekit.js', () => ({ api: { room: mockRoom } }));

const { criarApp } = await import('../app.js');

describe('rotas de sala', () => {
  beforeEach(() => {
    mockRoom.createRoom.mockReset();
    mockRoom.listRooms.mockReset();
    mockRoom.listParticipants.mockReset();
  });

  it('cria a sala com empty_timeout de 300s e devolve o nome em slug como id', async () => {
    mockRoom.createRoom.mockResolvedValue({});
    const app = criarApp();

    const r = await app.inject({
      method: 'POST',
      url: '/rooms',
      payload: { nome: 'Festa de Sexta!' },
    });

    expect(r.statusCode).toBe(200);
    const { id } = r.json();
    expect(id).toBe('festa-de-sexta');
    expect(mockRoom.createRoom).toHaveBeenCalledWith(
      expect.objectContaining({ name: id, emptyTimeout: 300, maxParticipants: 10 }),
    );
  });

  it('responde 400 quando o nome vira um slug curto demais', async () => {
    const app = criarApp();

    const r = await app.inject({
      method: 'POST',
      url: '/rooms',
      payload: { nome: '##' },
    });

    expect(r.statusCode).toBe(400);
    expect(r.json()).toEqual({ erro: 'nome-invalido' });
    expect(mockRoom.createRoom).not.toHaveBeenCalled();
  });

  it('entra na sala existente em vez de falhar quando o nome já está em uso', async () => {
    mockRoom.createRoom.mockRejectedValue(new Error('já existe'));
    mockRoom.listRooms.mockResolvedValue([{ name: 'festa' }]);
    const app = criarApp();

    const r = await app.inject({
      method: 'POST',
      url: '/rooms',
      payload: { nome: 'Festa' },
    });

    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ id: 'festa' });
  });

  it.each([{}, { nome: '   ' }])(
    'gera um nome aleatório quando o nome vem vazio (%o)',
    async (payload) => {
      mockRoom.createRoom.mockResolvedValue({});
      const app = criarApp();

      const r = await app.inject({ method: 'POST', url: '/rooms', payload });

      expect(r.statusCode).toBe(200);
      const { id } = r.json();
      expect(id).toMatch(/^[a-z]+-[a-z]+-\d{4}$/);
      expect(mockRoom.createRoom).toHaveBeenCalledWith(
        expect.objectContaining({ name: id }),
      );
    },
  );

  it('responde 400 para nome de 4 caracteres (mínimo é 5)', async () => {
    const app = criarApp();
    const r = await app.inject({ method: 'POST', url: '/rooms', payload: { nome: 'abcd' } });
    expect(r.statusCode).toBe(400);
  });

  it('GET /rooms/:id informa que a sala existe e quantos estão nela', async () => {
    mockRoom.listRooms.mockResolvedValue([{ name: 'festa-de-sexta' }]);
    mockRoom.listParticipants.mockResolvedValue([{}, {}, {}]);
    const app = criarApp();

    const r = await app.inject({ method: 'GET', url: '/rooms/festa-de-sexta' });

    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ existe: true, participantes: 3 });
  });

  it('GET /rooms/:id de sala inexistente responde 200 com existe=false', async () => {
    mockRoom.listRooms.mockResolvedValue([]);
    const app = criarApp();

    const r = await app.inject({ method: 'GET', url: '/rooms/nao-tem-nao' });

    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ existe: false, participantes: 0 });
    expect(mockRoom.listParticipants).not.toHaveBeenCalled();
  });

  it('o token permite ao participante renomear a si mesmo', async () => {
    mockRoom.listRooms.mockResolvedValue([{ name: 'sala-1' }]);
    const app = criarApp();
    const r = await app.inject({
      method: 'POST',
      url: '/rooms/sala-1/token',
      payload: { identity: 'i1', apelido: 'Ana' },
    });
    const { token } = r.json();
    const grant = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    expect(grant.video.canUpdateOwnMetadata).toBe(true);
  });

  it.each([
    ['apelido só com espaços', { identity: 'i1', apelido: '   ' }],
    ['apelido com 25 caracteres', { identity: 'i1', apelido: 'a'.repeat(25) }],
    ['identity com espaço', { identity: 'i 1', apelido: 'Ana' }],
    ['identity com barra', { identity: 'a/b', apelido: 'Ana' }],
    ['identity com 65 caracteres', { identity: 'a'.repeat(65), apelido: 'Ana' }],
    ['apelido não-string', { identity: 'i1', apelido: 123 }],
  ])('/token rejeita %s com 400', async (_n, payload) => {
    mockRoom.listRooms.mockResolvedValue([{ name: 'sala-1' }]);
    const app = criarApp();
    const r = await app.inject({ method: 'POST', url: '/rooms/sala-1/token', payload });
    expect(r.statusCode).toBe(400);
    expect(r.json()).toEqual({ erro: 'dados-incompletos' });
  });

  it('/token apara o apelido antes de gravar no token', async () => {
    mockRoom.listRooms.mockResolvedValue([{ name: 'sala-1' }]);
    const app = criarApp();
    const r = await app.inject({
      method: 'POST', url: '/rooms/sala-1/token', payload: { identity: 'i1', apelido: '  Ana  ' },
    });
    const claims = JSON.parse(Buffer.from(r.json().token.split('.')[1], 'base64').toString());
    expect(claims.name).toBe('Ana');
  });

  it('responde 400 quando falta identity ou apelido no corpo', async () => {
    const app = criarApp();

    const r = await app.inject({
      method: 'POST',
      url: '/rooms/00000000-0000-4000-8000-000000000000/token',
      payload: { identity: 'i1' },
    });

    expect(r.statusCode).toBe(400);
    expect(r.json()).toEqual({ erro: 'dados-incompletos' });
  });

  it('responde 404 quando a sala não existe', async () => {
    mockRoom.listRooms.mockResolvedValue([]);
    const app = criarApp();

    const r = await app.inject({
      method: 'POST',
      url: '/rooms/00000000-0000-4000-8000-000000000000/token',
      payload: { identity: 'i1', apelido: 'Ana' },
    });

    expect(r.statusCode).toBe(404);
    expect(r.json()).toEqual({ erro: 'sala-inexistente' });
  });

  it('emite token sem permissão de publicar', async () => {
    const sala = '00000000-0000-4000-8000-000000000000';
    mockRoom.listRooms.mockResolvedValue([{ name: sala }]);
    const app = criarApp();

    const r = await app.inject({
      method: 'POST',
      url: `/rooms/${sala}/token`,
      payload: { identity: 'i1', apelido: 'Ana' },
    });

    expect(r.statusCode).toBe(200);
    const { token, wsUrl } = r.json();
    const grant = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString(),
    );
    expect(grant.video.canPublish).toBe(false);
    expect(grant.video.canSubscribe).toBe(true);
    expect(grant.video.room).toBe(sala);
    // livekit-client anexa o próprio segmento /rtc ao conectar; o token
    // devolve só a origem para não gerar wss://host/rtc/rtc/...
    expect(wsUrl).toBe('wss://test.local');
  });
});
