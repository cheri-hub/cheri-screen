import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { aplicar } from '../floor/aplicar.js';
import type { Evento } from '../floor/types.js';
import { LIMITES } from '../lib/limites.js';
import { autenticar } from '../lib/autenticacao.js';

type Params = { id: string };

export function registrarRotasDaVez(app: FastifyInstance): void {
  async function resolver(salaId: string, evento: Evento, reply: FastifyReply) {
    const decisao = await aplicar(salaId, evento);
    if (!decisao) return reply.code(404).send({ erro: 'sala-inexistente' });
    // Spec §6.4: responder ou liberar sem deter a vez é 403, não sucesso silencioso.
    if (decisao.resultado === 'ignorado' && decisao.motivo === 'nao-e-o-dono') {
      return reply.code(403).send({ erro: 'nao-e-o-dono' });
    }
    return { decisao };
  }

  /** Quem chama é o dono do token; o corpo nunca decide identidade. */
  async function comQuem(
    req: FastifyRequest<{ Params: Params }>,
    reply: FastifyReply,
    montar: (quem: { identity: string; nome: string }) => Evento | null,
  ) {
    const auth = await autenticar(req.headers.authorization, req.params.id);
    if (!auth.ok) return reply.code(auth.status).send({ erro: auth.erro });
    const evento = montar(auth);
    if (!evento) return reply.code(400).send({ erro: 'dados-incompletos' });
    return resolver(req.params.id, evento, reply);
  }

  app.post<{ Params: Params }>('/rooms/:id/floor/request', { config: LIMITES.vez }, (req, reply) =>
    comQuem(req, reply, ({ identity, nome }) => ({ tipo: 'pedir', identity, nome })),
  );

  app.post<{ Params: Params; Body: { aceita?: boolean } }>(
    '/rooms/:id/floor/answer',
    { config: LIMITES.vez },
    (req, reply) =>
      comQuem(req, reply, ({ identity }) => {
        const aceita = req.body?.aceita;
        return typeof aceita === 'boolean' ? { tipo: 'responder', identity, aceita } : null;
      }),
  );

  app.post<{ Params: Params }>('/rooms/:id/floor/release', { config: LIMITES.vez }, (req, reply) =>
    comQuem(req, reply, ({ identity }) => ({ tipo: 'liberar', identity })),
  );
}
