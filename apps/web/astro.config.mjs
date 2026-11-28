// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// GitHub Pages: https://screamman-ssh.github.io/TouchTheGrass/
export default defineConfig({
  site: 'https://screamman-ssh.github.io',
  base: '/TouchTheGrass/',
  trailingSlash: 'always',
  output: 'static',
  integrations: [svelte()],
});
