import { TokenVerifier } from 'livekit-server-sdk';
import { config } from '../config.js';

export type Autenticacao =
  | { ok: true; identity: string; nome: string }
  | { ok: false; status: 401 | 403; erro: 'nao-autenticado' | 'sala-errada' };

const NAO_AUTENTICADO: Autenticacao = { ok: false, status: 401, erro: 'nao-autenticado' };

/**
 * Valida o `Authorization: Bearer <jwt da sala>`: assinatura, expiração e sala.
 * Identidade e nome vêm do token verificado, nunca do corpo da requisição.
 */
export async function autenticar(
  authorization: string | undefined,
  salaId: string,
): Promise<Autenticacao> {
  const token = authorization?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return NAO_AUTENTICADO;
  try {
    const claims = await new TokenVerifier(config.apiKey, config.apiSecret).verify(token);
    if (!claims.sub) return NAO_AUTENTICADO;
    if (claims.video?.room !== salaId) {
      return { ok: false, status: 403, erro: 'sala-errada' };
    }
    return { ok: true, identity: claims.sub, nome: claims.name || claims.sub };
  } catch {
    return NAO_AUTENTICADO;
  }
}
