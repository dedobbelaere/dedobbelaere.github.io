/** Spacing of the titles. `kern-pairs.json` holds, for each kind of title, the space after every letter given the one that follows, in em:
 *  the font's own kerning, evened so that the white between any two letters looks the same, and with a least distance, so that no two serifs meet.
 *  The values were worked out from the ink itself, as Edge draws it, and then looked at. The Fell, which the name is set in, has no kerning of its own. */
import table from './kern-pairs.json';
const PAIRS: Record<string, Record<string, number>> = table;

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Plain text in, HTML out: every letter carries its own space, and the font's kerning is off, so that nothing is counted twice and every browser sets the same.
 *  A title with a pair that is not in the table, such as that of a new book, is left to the font, which spaces it well enough. */
export const kern = (text: string, set: keyof typeof table): string => {
	const pairs = PAIRS[set], letters = [...text], last = letters.length - 1;
	if (letters.some((c, i) => i < last && pairs[c + letters[i + 1]] === undefined)) return escape(text);
	// Letters with the same space after them share a span.
	const runs: [string, number][] = [];
	letters.forEach((c, i) => { const v = i < last ? pairs[c + letters[i + 1]] : 0, r = runs[runs.length - 1]; if (r && r[1] === v) r[0] += c; else runs.push([c, v]); });
	return `<span style="font-kerning:none">${runs.map(([t, v]) => `<span style="letter-spacing:${v}em">${escape(t)}</span>`).join('')}</span>`;
};
