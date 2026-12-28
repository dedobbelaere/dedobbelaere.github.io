// Last check before anything is published. Usage: node scripts/check-build.mjs main|spinoza
import fs from 'node:fs';
import path from 'node:path';

const which = process.argv[2];
const dir = { main: 'dist', spinoza: 'dist-spinoza' }[which];
if (!dir) throw new Error('Usage: check-build.mjs main|spinoza');

const files = fs.readdirSync(dir, { recursive: true }).map((f) => f.replaceAll('\\', '/'));
const pages = files.filter((f) => f.endsWith('.html'));
const problems = [];
const bad = (test, message) => { if (test) problems.push(message); };

bad(!pages.includes('index.html'), 'There is no home page.');
if (which === 'main') {
	bad(files.includes('proposals'), 'The design previews (/proposals/) would be published.');
	bad(!files.includes('CNAME'), 'CNAME is missing, so dedobb.xyz would stop working.');
}
for (const p of pages) {
	const html = fs.readFileSync(path.join(dir, p), 'utf8');
	if (/http-equiv="refresh"/i.test(html)) continue; // an old address that sends people on
	const hidden = [...html.matchAll(/<meta\b[^>]*>/gi)].some(([m]) => /robots/i.test(m) && /noindex/i.test(m));
	if (which === 'main') bad(hidden, `${p} asks search engines not to list it.`);
	else bad(!hidden, `${p} does not ask search engines to leave it out.`);
	// Links and images within the site must exist.
	for (const [, url] of html.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)) {
		const f = decodeURI(url).slice(1).replace(/\/$/, '');
		bad(![f, `${f}.html`, `${f}/index.html`, 'index.html'].some((x, i) => (i < 3 || f === '') && x && files.includes(x)), `${p} links to ${url}, which does not exist.`);
	}
}
if (problems.length) {
	console.error(`The ${which} site is not ready to publish:\n- ${[...new Set(problems)].join('\n- ')}`);
	process.exit(1);
}
console.log(`The ${which} site passed its checks (${pages.length} pages).`);
