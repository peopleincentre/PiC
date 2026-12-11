// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.peopleincentre.org',
  base: '/',
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/404') &&
        !page.includes('/llms') &&
        !page.includes('/api/') &&
        !page.includes('/content/'),
    }),
  ],
});
