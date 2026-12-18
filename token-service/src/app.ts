import Fastify, { type FastifyInstance } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { registrarRotasDeSala } from './routes/salas.js';
import { registrarRotasDaVez } from './routes/vez.js';
import { registrarRotaDeConsumo } from './routes/consumo.js';

export function criarApp(): FastifyInstance {
  // O serviço só escuta em 127.0.0.1, atrás do nginx: o IP real vem do X-Forwarded-For.
  const app = Fastify({ logger: true, trustProxy: true, bodyLimit: 4096 });
  app.get('/health', async () => ({ ok: true }));
  // Limites por rota (config.rateLimit em cada uma). As rotas são registradas
  // depois do plugin, num contexto filho, para o hook do plugin enxergá-las.
  app.register(rateLimit, { global: false });
  app.register(async (rotas) => {
    registrarRotasDeSala(rotas);
    registrarRotasDaVez(rotas);
    registrarRotaDeConsumo(rotas);
  });
  return app;
}
