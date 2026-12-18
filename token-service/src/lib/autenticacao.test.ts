import { AccessToken } from 'livekit-server-sdk';
import { describe, expect, it } from 'vitest';
import { autenticar } from './autenticacao.js';

async function token(opts: { sala?: string; secret?: string; ttl?: string | number; identity?: string } = {}) {
  const at = new AccessToken('test-key', opts.secret ?? 'test-secret', {
    identity: opts.identity ?? 'ana-id',
    name: 'Ana',
    ttl: opts.ttl ?? '1h',
  });
  at.addGrant({ roomJoin: true, room: opts.sala ?? 'sala-1' });
  return at.toJwt();
}

describe('autenticar', () => {
  it('aceita token válido da sala e devolve identity e nome do token', async () => {
    const r = await autenticar(`Bearer ${await token()}`, 'sala-1');
    expect(r).toEqual({ ok: true, identity: 'ana-id', nome: 'Ana' });
  });

  it.each([
    ['sem header', undefined],
    ['sem prefixo Bearer', 'abc'],
    ['lixo', 'Bearer lixo.lixo.lixo'],
  ])('%s → 401', async (_n, header) => {
    expect(await autenticar(header, 'sala-1')).toEqual({
      ok: false, status: 401, erro: 'nao-autenticado',
    });
  });

  it('token assinado com outra chave → 401', async () => {
    const r = await autenticar(`Bearer ${await token({ secret: 'outra' })}`, 'sala-1');
    expect(r).toMatchObject({ ok: false, status: 401 });
  });

  it('token expirado → 401', async () => {
    const r = await autenticar(`Bearer ${await token({ ttl: -60 })}`, 'sala-1');
    expect(r).toMatchObject({ ok: false, status: 401 });
  });

  it('alg:none → 401', async () => {
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const falso = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: 'ana-id', iss: 'test-key', video: { room: 'sala-1', roomJoin: true } })}.`;
    expect(await autenticar(`Bearer ${falso}`, 'sala-1')).toMatchObject({ ok: false, status: 401 });
  });

  it('token de outra sala → 403', async () => {
    const r = await autenticar(`Bearer ${await token({ sala: 'outra' })}`, 'sala-1');
    expect(r).toEqual({ ok: false, status: 403, erro: 'sala-errada' });
  });
});
