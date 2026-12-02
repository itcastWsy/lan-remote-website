import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://itcastWsy.github.io',
  base: '/lan-remote-website',
  output: 'static',
  integrations: [sitemap()],
  server: {
    host: '127.0.0.1',
  },
});
