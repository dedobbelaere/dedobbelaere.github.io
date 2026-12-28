// @ts-check
// The Spinoza edition, https://spinoza.dedobb.xyz: the same content and books as the main site, built from the same files.
// Build it with `npm run build:spinoza`, after the main build (which fetches the books).
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

// Copied from the main site's public folder, so there is only one original of each.
const shared = ['covers/sm', 'favicon.ico', 'apple-touch-icon.png', 'DeDobbelaere_CV.pdf'];

export default defineConfig({
	site: 'https://spinoza.dedobb.xyz',
	srcDir: './spinoza/src',
	publicDir: './spinoza/public',
	outDir: './dist-spinoza',
	build: { format: 'file' }, // /cv is served from cv.html, without a redirect to /cv/
	devToolbar: { enabled: false },
	integrations: [
		{
			name: 'spinoza-edition',
			hooks: {
				'astro:build:done': async ({ dir }) => {
					for (const f of shared) await fs.cp(`public/${f}`, fileURLToPath(new URL(f, dir)), { recursive: true });
				},
			},
		},
	],
});
