import { compile } from 'svelte/compiler';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    {
      name: 'svelte-ssr',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('.svelte')) return;
        return compile(code, { filename: id, generate: 'server' }).js.code;
      },
    },
  ],
  test: {
    include: ['packages/*/src/**/*.test.ts', 'apps/*/lib/**/*.test.ts'],
    environment: 'node',
  },
});
