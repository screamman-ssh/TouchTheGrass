import { defineConfig } from 'wxt';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const fontsDir = fileURLToPath(new URL('../../packages/ui/src/fonts/', import.meta.url));

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-svelte'],
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: '__MSG_extName__',
    short_name: 'Touch The Grass',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    homepage_url: 'https://screamman-ssh.github.io/TouchTheGrass/',
    permissions: ['storage', 'alarms', 'activeTab'],
    action: { default_title: '__MSG_extName__' },
    web_accessible_resources: [{ resources: ['fonts/*'], matches: ['<all_urls>'] }],
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'touchthegrass@screamman-ssh.github.io',
              strict_min_version: '128.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : {}),
  }),
  hooks: {
    // Fonts live once in /fonts: extension pages and the overlay's Shadow DOM both load them from there.
    'build:publicAssets': (_wxt, assets) => {
      for (const f of readdirSync(fontsDir)) {
        if (f.endsWith('.ttf')) assets.push({ absoluteSrc: fontsDir + f, relativeDest: `fonts/${f}` });
      }
    },
  },
  zip: {
    artifactTemplate: 'touchthegrass-{{browser}}.zip',
    sourcesTemplate: 'touchthegrass-sources.zip',
  },
});
