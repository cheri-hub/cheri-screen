import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // `npm run build` compila os testes para dist/: não rodar em dobro.
    exclude: [...configDefaults.exclude, 'dist/**'],
    env: {
      LIVEKIT_API_KEY: 'test-key',
      LIVEKIT_API_SECRET: 'test-secret',
      PUBLIC_HOST: 'test.local',
    },
  },
});
