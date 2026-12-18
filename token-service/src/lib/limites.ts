/** Limites por IP, por minuto (ver spec de segurança). */
const porMinuto = (max: number) => ({ rateLimit: { max, timeWindow: '1 minute' } });

export const LIMITES = {
  criarSala: porMinuto(10),
  token: porMinuto(30),
  consultarSala: porMinuto(60),
  vez: porMinuto(120),
};
