import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// usuario.github.io        -> BASE_PATH=/            (valor por defecto)
// usuario.github.io/repo/  -> BASE_PATH=repo  (con o sin barras)
const site = process.env.SITE_URL || undefined;
const base = `/${(process.env.BASE_PATH ?? '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');

/** Taller de recursos (póster, fondos, retratos y música). Nunca entra en el build público. */
const studio = {
  name: 'studio',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      if (process.env.STUDIO === '1') {
        injectRoute({ pattern: '/studio', entrypoint: './tools/studio/studio.astro' });
      }
    },
  },
};

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [react(), studio],
  devToolbar: { enabled: false },
  vite: {
    define: {
      // Los borradores se eliminan del bundle salvo que se pidan de forma explícita.
      __DRAFTS__: JSON.stringify(process.env.SHOW_DRAFTS === '1'),
    },
    build: { chunkSizeWarningLimit: 1100 },
  },
});
