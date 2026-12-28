// Takes the outlines of the letters that travel between pages out of the site's own fonts: node scripts/letters.mjs
// Writes public/design/letters.js, which flight.js draws from. Run again if the name, the title or their typefaces change.
import * as fk from 'fontkitten';
import fs from 'node:fs';
const open = (f) => (fk.create ?? fk.default.create)(fs.readFileSync(`node_modules/${f}`));
const take = (font, text) => {
	const k = 1000 / font.unitsPerEm, n = (v) => +(v * k).toFixed(1), glyphs = {};
	for (const c of new Set(text.replace(/\s/g, ''))) {
		const g = font.glyphForCodePoint(c.codePointAt(0));
		glyphs[c] = g.path.commands.map(({ command, args }) => ({ moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' })[command] + args.map(n).join(' ')).join('');
	}
	return { ascent: +(font.ascent / font.unitsPerEm).toFixed(5), descent: +(-font.descent / font.unitsPerEm).toFixed(5), glyphs };
};
const fell = open('@fontsource/im-fell-french-canon/files/im-fell-french-canon-latin-400-normal.woff2');
const NEWS = '@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2';
// The library cannot vary a WOFF2 file, so the outlines are unpacked first and their points moved here, each followed by the four that stand for its metrics.
const spare = open(NEWS); Object.defineProperty(spare, 'CFF2', { value: true });
const Variation = spare._variationProcessor.constructor, news = open(NEWS), at = { wght: 300, opsz: 72 };
news.glyphForCodePoint(32);
const setting = new Variation(news, news.fvar.axis.map((a) => at[a.axisTag.trim()]));
for (const c of new Set('CurriculumVitae')) {
	const { id } = news.glyphForCodePoint(c.codePointAt(0)), { points, components } = news._transformedGlyphs[id];
	if (components) throw new Error(`${c} is made of parts`);
	setting.transformPoints(id, [...points, ...[0, 0, 0, 0].map(() => points[0].copy())]);
}
const out = { name: take(fell, 'Adam DeDobbelaere'), vitae: take(news, 'Curriculum Vitae') };
fs.writeFileSync('public/design/letters.js', `window.letters=${JSON.stringify(out)};\n`);
for (const [k, v] of Object.entries(out)) console.log(k, v.ascent, v.descent, Object.entries(v.glyphs).map(([c, d]) => c + d.length).join(' '));
console.log(fs.statSync('public/design/letters.js').size, 'bytes');
