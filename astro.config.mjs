// @ts-check
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
	site: 'https://dedobb.xyz',
	devToolbar: { enabled: false },
	integrations: [sitemap()],
	// Addresses the site used to have.
	redirects: { '/bookRecs': '/reads/', '/books': '/reads/' },
});
