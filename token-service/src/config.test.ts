import { describe, expect, it } from 'vitest';
import { lerConfig } from './config.js';

describe('lerConfig', () => {
  it('falha quando o segredo do LiveKit está ausente', () => {
    expect(() => lerConfig({ LIVEKIT_API_KEY: 'k' })).toThrow(
      /LIVEKIT_API_SECRET/,
    );
  });

  it('aplica os padrões de porta e URL do SFU', () => {
    const c = lerConfig({
      LIVEKIT_API_KEY: 'k',
      LIVEKIT_API_SECRET: 's',
      PUBLIC_HOST: 'share.exemplo.com',
    });
    expect(c.porta).toBe(3000);
    expect(c.livekitUrl).toBe('http://127.0.0.1:7880');
    expect(c.publicHost).toBe('share.exemplo.com');
    expect(c.urlConsumo).toBe('http://127.0.0.1:6789/metrics');
  });

  it('o padrão de métrica de consumo é a série que existe no LiveKit 1.8–1.13', () => {
    const c = lerConfig({
      LIVEKIT_API_KEY: 'k',
      LIVEKIT_API_SECRET: 's',
      PUBLIC_HOST: 'share.exemplo.com',
    });
    expect(c.metricaConsumo).toBe('livekit_packet_bytes{direction="outgoing"');
  });

  it('deixa a URL de métricas ser trocada por USAGE_URL', () => {
    const c = lerConfig({
      LIVEKIT_API_KEY: 'k',
      LIVEKIT_API_SECRET: 's',
      PUBLIC_HOST: 'share.exemplo.com',
      USAGE_URL: 'http://metrics.interno:9100/metrics',
    });
    expect(c.urlConsumo).toBe('http://metrics.interno:9100/metrics');
  });
});
